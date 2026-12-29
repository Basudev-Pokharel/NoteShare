import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { sql } from '../db.js';
import { createSession, destroySession, getSessionUser, requireAuth } from '../auth.js';

export const authRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

authRouter.post('/signup', async (req, res) => {
  const { email, password, displayName } = req.body ?? {};
  if (typeof email !== 'string' || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8 || !/\d/.test(password)) {
    res.status(400).json({ error: 'Password must be at least 8 characters and include a number' });
    return;
  }
  const name = typeof displayName === 'string' && displayName.trim()
    ? displayName.trim().slice(0, 50)
    : email.split('@')[0];

  const hash = await bcrypt.hash(password, 10);
  try {
    const rows = await sql<{ id: string; email: string; display_name: string }[]>`
      INSERT INTO users (email, password_hash, display_name)
      VALUES (${email.toLowerCase()}, ${hash}, ${name})
      RETURNING id, email, display_name
    `;
    await createSession(res, rows[0].id);
    res.status(201).json(rows[0]);
  } catch (e: unknown) {
    if ((e as { code?: string }).code === '23505') {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    throw e;
  }
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const rows = await sql<{ id: string; email: string; display_name: string; password_hash: string }[]>`
    SELECT id, email, display_name, password_hash FROM users WHERE email = ${email.toLowerCase()}
  `;
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  await createSession(res, user.id);
  res.json({ id: user.id, email: user.email, display_name: user.display_name });
});

authRouter.post('/logout', async (req, res) => {
  await destroySession(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', async (req, res) => {
  const user = await getSessionUser(req);
  res.json(user ?? null);
});

authRouter.get('/users/search', requireAuth, async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const user = req.user!;
  if (q.length < 2) {
    res.json([]);
    return;
  }
  const rows = await sql`
    SELECT id, display_name, email FROM users
    WHERE id != ${user.id} AND (display_name ILIKE ${'%' + q + '%'} OR email ILIKE ${'%' + q + '%'})
    ORDER BY display_name
    LIMIT 10
  `;
  res.json(rows);
});
