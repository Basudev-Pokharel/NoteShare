import { Router, type Request } from 'express';
import { sql } from '../db.js';
import { requireAuth } from '../auth.js';

export const messagesRouter = Router();
messagesRouter.use(requireAuth);

function uid(req: Request): string {
  return req.user!.id;
}

// List my conversations with the other participant + last message
messagesRouter.get('/conversations', async (req, res) => {
  const id = uid(req);
  const rows = await sql`
    SELECT c.id AS conversation_id,
           CASE WHEN c.user_a = ${id} THEN c.user_b ELSE c.user_a END AS other_id,
           u.display_name AS other_name, u.email AS other_email,
           lm.body AS last_body, lm.created_at AS last_at,
           (SELECT count(*) FROM messages m
            WHERE m.conversation_id = c.id AND m.sender_id != ${id}) AS unread_count
    FROM conversations c
    JOIN users u ON u.id = CASE WHEN c.user_a = ${id} THEN c.user_b ELSE c.user_a END
    LEFT JOIN LATERAL (
      SELECT body, created_at FROM messages
      WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1
    ) lm ON true
    WHERE c.user_a = ${id} OR c.user_b = ${id}
    ORDER BY lm.created_at DESC NULLS LAST
  `;
  res.json(rows);
});

// Get or create a conversation with another user
messagesRouter.post('/conversations', async (req, res) => {
  const me = uid(req);
  const other = req.body?.userId;
  if (typeof other !== 'string' || other === me) {
    res.status(400).json({ error: 'Invalid user' });
    return;
  }
  const exists = await sql`SELECT id FROM users WHERE id = ${other}`;
  if (!exists[0]) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const [a, b] = me < other ? [me, other] : [other, me];
  // firstorUpdate the conversation table based on the users request to chat and user receiving message.
  const rows = await sql`
    INSERT INTO conversations (user_a, user_b) VALUES (${a}, ${b})
    ON CONFLICT (user_a, user_b) DO UPDATE SET user_a = EXCLUDED.user_a
    RETURNING id
  `;
  res.json({ conversationId: rows[0].id });
});

// Messages in a conversation (only participants)
messagesRouter.get('/conversations/:id/messages', async (req, res) => {
  const id = uid(req);
  const conv = await sql`
    SELECT id FROM conversations
    WHERE id = ${req.params.id} AND (user_a = ${id} OR user_b = ${id})
  `;
  if (!conv[0]) {
    res.status(403).json({ error: 'Not a participant' });
    return;
  }
  const rows = await sql`
    SELECT m.id, m.body, m.created_at, m.sender_id, u.display_name AS sender_name
    FROM messages m JOIN users u ON u.id = m.sender_id
    WHERE m.conversation_id = ${req.params.id}
    ORDER BY m.created_at ASC
    LIMIT 500
  `;
  res.json(rows);
});

messagesRouter.post('/conversations/:id/messages', async (req, res) => {
  const id = uid(req);
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
  if (!body || body.length > 5000) {
    res.status(400).json({ error: 'Message body required (max 5000 chars)' });
    return;
  }
  const conv = await sql`
    SELECT id FROM conversations
    WHERE id = ${req.params.id} AND (user_a = ${id} OR user_b = ${id})
  `;
  if (!conv[0]) {
    res.status(403).json({ error: 'Not a participant' });
    return;
  }
  const rows = await sql`
    INSERT INTO messages (conversation_id, sender_id, body)
    VALUES (${req.params.id}, ${id}, ${body})
    RETURNING id, body, created_at, sender_id
  `;
  res.status(201).json(rows[0]);
});