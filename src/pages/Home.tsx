import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { Note, Visibility } from '../types';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../auth';

const VISIBILITY_META: Record<Visibility, { label: string; className: string }> = {
  private: { label: 'Private', className: 'bg-zinc-200 text-zinc-700' },
  public: { label: 'Public', className: 'bg-emerald-100 text-emerald-800' },
  link: { label: 'Link only', className: 'bg-amber-100 text-amber-800' },
};

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const meta = VISIBILITY_META[visibility];
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${meta.className}`}>
      {meta.label}
    </span>
  );
}

export default function Home() {
  const [tab, setTab] = useState<'mine' | 'feed'>('mine');
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    (tab === 'mine' ? api.myNotes() : api.feed())
      .then(setNotes)
      .catch(() => setNotes([]))
      .finally(() => setLoading(false));
  }, [tab]);

  const copyShareLink = (note: Note) => {
    const url = `${window.location.origin}/shared/${note.share_token}`;
    navigator.clipboard.writeText(url);
      toast.custom((t) => (
      <div
        className={`flex items-center gap-3 rounded-lg bg-gray-900 px-2 py-1 text-white shadow-lg ${t.visible ? 'animate-enter' : 'animate-leave'
          }`}
      >
        <span className="flex-1 text-sm">Link copied successfully!</span>
        <button
          onClick={() => toast.dismiss(t.id)}
          className="w-fit border border-transparent rounded-none rounded-r-lg p-1 flex items-center justify-center text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
        >               
          Close
        </button> 
      </div>
    ), {position:"top-right",
      removeDelay:-5,
    });
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this note?')) return;
    await api.deleteNote(id);
    setNotes((ns) => ns.filter((n) => n.id !== id));
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      {tab==='mine' ? <title>Your feed</title> : <title>Explore feed</title>}
      <nav className="bg-white border-b border-zinc-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-semibold text-zinc-900">NoteShare</Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/chat" className="text-zinc-600 hover:text-zinc-900">Messages</Link>
            <span className="text-zinc-500">{user?.display_name}</span>
            <button onClick={async () => { await logout(); navigate('/login'); }} className="text-zinc-500 hover:text-zinc-900">
              Log out
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('mine')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'mine' ? 'bg-zinc-900 text-white' : 'bg-white border border-zinc-300 text-zinc-700'}`}
            >
              My Notes
            </button>
            <button
              onClick={() => setTab('feed')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium ${tab === 'feed' ? 'bg-zinc-900 text-white' : 'bg-white border border-zinc-300 text-zinc-700'}`}
            >
              Public Feed
            </button>
          </div>
          <Link
            to="/notes/new"
            className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 cursor-pointer"
          >
            + New note
          </Link>
        </div>

        {loading ? (
          <p className="text-zinc-500 text-sm">Loading…</p>
        ) : notes.length === 0 ? (
          <p className="text-zinc-500 text-sm">
            {tab === 'mine' ? 'No notes yet — create your first one.' : 'No public notes yet.'}
          </p>
        ) : (
          <ul className="space-y-3">
            {notes.map((note) => (
              <li key={note.id} className="bg-white rounded-xl border border-zinc-200 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Link to={`/notes/${note.id}`} className="font-medium text-zinc-900 hover:underline truncate">
                        {note.title || 'Untitled'}
                      </Link>
                      <VisibilityBadge visibility={note.visibility} />
                    </div>
                    <p className="text-sm text-zinc-600 line-clamp-2 whitespace-pre-wrap">{note.body}</p>
                    <Link to={`/notes/${note.id}`} className="text-sm underline text-zinc-500 hover:text-zinc-700 truncate">
                      see more
                    </Link>
                    <p className="text-xs text-zinc-400 mt-2">
                      {tab === 'feed' && note.owner_name ? `by ${note.owner_name} · ` : ''}
                      {new Date(note.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {tab === 'mine' && (
                    <div className="flex gap-2 shrink-0">
                      {note.visibility === 'link' && note.share_token && (
                        <button
                          onClick={() => copyShareLink(note)}
                          className="text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                        >
                          Copy link
                        </button>
                      )}
                      <Link
                        to={`/notes/${note.id}/edit`}
                        className="text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => remove(note.id)}
                        className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
