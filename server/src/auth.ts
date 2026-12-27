import { randomBytes } from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { sql } from './db.js';
import { isProduction } from './config.js';

export interface AuthedUser {
  id: string;
  email: string;
  display_name: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthedUser;
  }
}

const SESSION_COOKIE = 'session';
const SESSION_DAYS = 30;

export function setSessionCookie(res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function createSession(res: Response, userId: string) {
  const token = randomBytes(32).toString('hex');
  await sql`
    INSERT INTO sessions (token, user_id, expires_at)
    VALUES (${token}, ${userId}, now() + (${SESSION_DAYS} * interval '1 day'))
  `;
  setSessionCookie(res, token);
}

export async function destroySession(req: Request, res: Response) {
  const token = req.cookies?.[SESSION_COOKIE];
  if (token) {
    await sql`DELETE FROM sessions WHERE token = ${token}`;
  }
  res.clearCookie(SESSION_COOKIE, { path: '/' });
}

export async function getSessionUser(req: Request): Promise<AuthedUser | null> {
  const token = req.cookies?.[SESSION_COOKIE];
  if (!token) return null;
  const rows = await sql<AuthedUser[]>`
    SELECT u.id, u.email, u.display_name
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ${token} AND s.expires_at > now()
  `;
  return rows[0] ?? null;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  req.user = user;
  next();
}
