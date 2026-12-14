import { Router, type Request } from 'express';
import { randomBytes } from 'node:crypto';
import { sql } from '../db.js';
import { requireAuth } from '../auth.js';

export const notesRouter = Router();

const VISIBILITIES = new Set(['private', 'public', 'link']);

function userId(req: Request): string {
  return req.user!.id;
}

// My notes
notesRouter.get('/', requireAuth, async (req, res) => {
  const uid = userId(req);
  const rows = await sql`
    SELECT id, title, body, visibility, share_token, created_at, updated_at
    FROM notes WHERE owner_id = ${uid} ORDER BY updated_at DESC
  `;
  res.json(rows);
});

// Public feed (notes marked public, newest first)
notesRouter.get('/feed', requireAuth, async (req, res) => {
  const uid = userId(req);
  const rows = await sql`
    SELECT n.id, n.title, n.body, n.visibility, n.created_at, n.updated_at,
           u.id AS owner_id, u.display_name AS owner_name
    FROM notes n JOIN users u ON u.id = n.owner_id
    WHERE n.visibility = 'public' AND n.owner_id != ${uid}
    ORDER BY n.created_at DESC
    LIMIT 100
  `;
  res.json(rows);
});

// Public notes by a specific user (for their profile / messaging context)
notesRouter.get('/user/:userId', requireAuth, async (req, res) => {
  const rows = await sql`
    SELECT n.id, n.title, n.body, n.visibility, n.created_at, n.updated_at,
           u.id AS owner_id, u.display_name AS owner_name
    FROM notes n JOIN users u ON u.id = n.owner_id
    WHERE n.owner_id = ${req.params.userId} AND n.visibility = 'public'
    ORDER BY n.created_at DESC
  `;
  res.json(rows);
});

notesRouter.post('/', requireAuth, async (req, res) => {
  const uid = userId(req);
  const { title = '', body = '', visibility = 'private' } = req.body ?? {};
  if (typeof title !== 'string' || typeof body !== 'string') {
    res.status(400).json({ error: 'Invalid note' });
    return;
  }
  if (!VISIBILITIES.has(visibility)) {
    res.status(400).json({ error: 'Invalid visibility' });
    return;
  }
  const shareToken = visibility === 'link' ? randomBytes(16).toString('hex') : null;
  const rows = await sql`
    INSERT INTO notes (owner_id, title, body, visibility, share_token)
    VALUES (${uid}, ${title.slice(0, 200)}, ${body}, ${visibility}, ${shareToken})
    RETURNING id, title, body, visibility, share_token, created_at, updated_at
  `;
  res.status(201).json(rows[0]);
});

// Single note — owner sees everything; 'public' readable by any logged-in user
notesRouter.get('/:id', requireAuth, async (req, res) => {
  const uid = userId(req);
  const rows = await sql`
    SELECT n.id, n.title, n.body, n.visibility, n.share_token, n.created_at, n.updated_at,
           u.id AS owner_id, u.display_name AS owner_name
    FROM notes n JOIN users u ON u.id = n.owner_id
    WHERE n.id = ${req.params.id}
  `;
  const note = rows[0];
  if (!note) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }
  const isOwner = note.owner_id === uid;
  if (!isOwner && note.visibility !== 'public') {
    res.status(403).json({ error: 'Note is private' });
    return;
  }
  // Never leak the share token to non-owners
  if (!isOwner) note.share_token = null;
  res.json(note);
});

notesRouter.patch('/:id', requireAuth, async (req, res) => {
  const uid = userId(req);
  const { title, body, visibility } = req.body ?? {};
  if (visibility !== undefined && !VISIBILITIES.has(visibility)) {
    res.status(400).json({ error: 'Invalid visibility' });
    return;
  }
  const existing = await sql`SELECT id, visibility FROM notes WHERE id = ${req.params.id} AND owner_id = ${uid}`;
  if (!existing[0]) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }
  const nextVisibility = visibility ?? existing[0].visibility;
  // Generate a token when switching to link, clear it when leaving link mode
  let shareToken: string | null = null;
  if (nextVisibility === 'link') {
    const current = await sql`SELECT share_token FROM notes WHERE id = ${req.params.id}`;
    shareToken = current[0]?.share_token ?? randomBytes(16).toString('hex');
  }
  const rows = await sql`
    UPDATE notes SET
      title = COALESCE(${title ?? null}, title),
      body = COALESCE(${body ?? null}, body),
      visibility = ${nextVisibility},
      share_token = ${shareToken},
      updated_at = now()
    WHERE id = ${req.params.id} AND owner_id = ${uid}
    RETURNING id, title, body, visibility, share_token, created_at, updated_at
  `;
  res.json(rows[0]);
});

notesRouter.delete('/:id', requireAuth, async (req, res) => {
  const uid = userId(req);
  const rows = await sql`DELETE FROM notes WHERE id = ${req.params.id} AND owner_id = ${uid} RETURNING id`;
  if (!rows[0]) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }
  res.json({ ok: true });
});

// Access a note via its share link token (no auth required — link is the secret)
notesRouter.get('/shared/:token', async (req, res) => {
  const rows = await sql`
    SELECT n.id, n.title, n.body, n.visibility, n.created_at, n.updated_at,
           u.id AS owner_id, u.display_name AS owner_name
    FROM notes n JOIN users u ON u.id = n.owner_id
    WHERE n.share_token = ${req.params.token} AND n.visibility = 'link'
  `;
  if (!rows[0]) {
    res.status(404).json({ error: 'Note not found' });
    return;
  }
  res.json(rows[0]);
});
