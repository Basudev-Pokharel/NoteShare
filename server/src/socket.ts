import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { parse as parseCookie } from 'cookie';
import { sql } from './db.js';
import { corsOptions } from './config.js';
import type { AuthedUser } from './auth.js';

const SESSION_COOKIE = 'session';

async function userFromCookie(cookieHeader: string | undefined): Promise<AuthedUser | null> {
  if (!cookieHeader) return null;
  const token = parseCookie(cookieHeader)[SESSION_COOKIE];
  if (!token) return null;
  const rows = await sql<AuthedUser[]>`
      SELECT u.id, u.email, u.display_name
      FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ${token} AND s.expires_at > now()
    `;
  return rows[0] ?? null;
}

async function isParticipant(conversationId: string, userId: string): Promise<boolean> {
  const rows = await sql`
    SELECT id FROM conversations
    WHERE id = ${conversationId} AND (user_a = ${userId} OR user_b = ${userId})
  `;
  return rows.length > 0;
}

async function conversationUsers(conversationId: string): Promise<string[]> {
  const rows = await sql<{ user_a: string; user_b: string }[]>`
    SELECT user_a, user_b FROM conversations WHERE id = ${conversationId}
  `;
  return rows[0] ? [rows[0].user_a, rows[0].user_b] : [];
}

export function initSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: corsOptions,
  });

  io.use(async (socket, next) => {
    try {
      const user = await userFromCookie(socket.handshake.headers.cookie);
      if (!user) return next(new Error('unauthorized'));
      socket.data.user = user;
      next();
    } catch (e) {
      next(e instanceof Error ? e : new Error('auth failed'));
    }
  });

  // Runs when frontend client connects
  io.on('connection', (socket) => {
    const me = socket.data.user as AuthedUser;
    // Adds a client to a room
    socket.join(`user:${me.id}`);

    // listens for an event from client
    socket.on('conversation:join', async (conversationId: string, ack?: (r: { ok: boolean }) => void) => {
      if (typeof conversationId !== 'string' || !(await isParticipant(conversationId, me.id))) {
        ack?.({ ok: false });
        return;
      }
      socket.join(`conv:${conversationId}`);
      ack?.({ ok: true });
    });

    socket.on('conversation:leave', (conversationId: string) => {
      socket.leave(`conv:${conversationId}`);
    });

    socket.on('message:send', async (payload: { conversationId?: string; body?: string }, ack?: (r: { ok: boolean; error?: string }) => void) => {
      const { conversationId, body } = payload ?? {};
      if (typeof conversationId !== 'string' || typeof body !== 'string' || !body.trim() || body.length > 5000) {
        ack?.({ ok: false, error: 'Invalid message' });
        return;
      }
      if (!(await isParticipant(conversationId, me.id))) {
        ack?.({ ok: false, error: 'Not a participant' });
        return;
      }
      const rows = await sql`
        INSERT INTO messages (conversation_id, sender_id, body)
        VALUES (${conversationId}, ${me.id}, ${body.trim()})
        RETURNING id, body, created_at, sender_id
      `;
      const message = { ...rows[0], sender_name: me.display_name };
      io.to(`conv:${conversationId}`).emit('message:new', message);
      for (const uid of await conversationUsers(conversationId)) {
        io.to(`user:${uid}`).emit('conversation:updated', { conversationId });
      }
      ack?.({ ok: true });
    });

    // ---- Call signaling (relayed peer-to-peer; WebRTC media never touches the server) ----

    socket.on('call:invite', (payload: { toUserId?: string; conversationId?: string }) => {
      const { toUserId, conversationId } = payload ?? {};
      if (typeof toUserId !== 'string' || toUserId === me.id) return;
      io.to(`user:${toUserId}`).emit('call:incoming', {
        fromUserId: me.id,
        fromName: me.display_name,
        conversationId: typeof conversationId === 'string' ? conversationId : null,
      });
    });

    socket.on('call:accept', (payload: { toUserId?: string; conversationId?: string }) => {
      if (typeof payload?.toUserId !== 'string') return;
      io.to(`user:${payload.toUserId}`).emit('call:accepted', {
        fromUserId: me.id,
        conversationId: payload.conversationId ?? null,
      });
    });

    socket.on('call:reject', (payload: { toUserId?: string; conversationId?: string }) => {
      if (typeof payload?.toUserId !== 'string') return;
      io.to(`user:${payload.toUserId}`).emit('call:rejected', {
        fromUserId: me.id,
        conversationId: payload.conversationId ?? null,
      });
    });

    // WebRTC signaling data: SDP offers/answers and ICE candidates
    socket.on('call:signal', (payload: { toUserId?: string; data?: unknown }) => {
      if (typeof payload?.toUserId !== 'string' || payload.toUserId === me.id) return;
      io.to(`user:${payload.toUserId}`).emit('call:signal', {
        fromUserId: me.id,
        data: payload.data,
      });
    });

    socket.on('call:end', (payload: { toUserId?: string; conversationId?: string }) => {
      if (typeof payload?.toUserId !== 'string') return;
      io.to(`user:${payload.toUserId}`).emit('call:ended', {
        fromUserId: me.id,
        conversationId: payload.conversationId ?? null,
      });
    });
  });

  return io;
}
