import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import type { Visibility } from '../types';

const OPTIONS: { value: Visibility; label: string; hint: string }[] = [
  { value: 'private', label: 'Private', hint: 'Only you can see this' },
  { value: 'public', label: 'Public', hint: 'Anyone signed in can see this in the feed' },
  { value: 'link', label: 'Link only', hint: 'Anyone with the share link can view it' },
];

export default function NoteEditor() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('private');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.getNote(id).then((note) => {
      setTitle(note.title);
      setBody(note.body);
      setVisibility(note.visibility);
    }).catch((e) => setError(e.message));
  }, [id]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (isEdit) await api.updateNote(id!, { title, body, visibility });
      else await api.createNote(title, body, visibility);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <title>{isEdit ? 'Edit note' : 'New note'}</title>
      <nav className="bg-white border-b border-zinc-200">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <button onClick={() => navigate('/')} className="text-sm text-zinc-500 hover:text-zinc-900">
            ← Back to notes
          </button>
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-xl font-semibold text-zinc-900 mb-4">{isEdit ? 'Edit note' : 'New note'}</h1>
        <form onSubmit={submit} className="bg-white rounded-xl border border-zinc-200 p-5 space-y-4">
          <input
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-zinc-400"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm min-h-64 focus:outline-none focus:ring-2 focus:ring-zinc-400"
            placeholder="Write your note…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div>
            <p className="text-sm font-medium text-zinc-700 mb-2">Who can see this?</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`rounded-lg border p-3 cursor-pointer text-sm ${
                    visibility === opt.value
                      ? 'border-zinc-900 bg-zinc-50'
                      : 'border-zinc-300 hover:border-zinc-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="visibility"
                    className="sr-only"
                    checked={visibility === opt.value}
                    onChange={() => setVisibility(opt.value)}
                  />
                  <span className="font-medium text-zinc-900">{opt.label}</span>
                  <span className="block text-xs text-zinc-500 mt-0.5">{opt.hint}</span>
                </label>
              ))}
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => navigate('/')} className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-900">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 disabled:opacity-50">
              {busy ? 'Saving…' : 'Save note'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
