import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import type { Note } from '../types';

// Public page for link-shared notes — works without login
export default function SharedNote() {
  const { token } = useParams<{ token: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    api.sharedNote(token).then(setNote).catch((e) => setError(e.message));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-600 mb-4">{error}</p>
          <Link to="/" className="text-sm text-zinc-900 underline">Go to NoteShare</Link>
        </div>
      </div>
    );
  }
  if (!note) return <div className="min-h-screen bg-zinc-50 flex items-center justify-center text-zinc-500">Loading…</div>;

  return (
    <div className="min-h-screen bg-zinc-50">
      <title>{note.title ?? 'Untitled'}</title>
      <nav className="bg-white border-b border-zinc-200">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <Link to="/" className="font-semibold text-zinc-900">NoteShare</Link>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-4 py-6">
        <article className="bg-white rounded-xl border border-zinc-200 p-6">
          <p className="text-xs text-amber-700 bg-amber-50 inline-block px-2 py-0.5 rounded-full mb-3">Shared via link</p>
          <h1 className="text-2xl font-semibold text-zinc-900 mb-2">{note.title || 'Untitled'}</h1>
          <p className="text-sm text-zinc-500 mb-4">by {note.owner_name ?? 'Anonymous'}</p>
          <div className="text-zinc-800 whitespace-pre-wrap leading-relaxed">{note.body}</div>
        </article>
        <p className="mt-4 text-sm text-zinc-500">
          <Link to="/login" className="underline">Sign in</Link> to NoteShare to create and share your own notes.
        </p>
      </main>
    </div>
  );
}
