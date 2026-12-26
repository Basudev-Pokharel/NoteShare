import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Copy, Globe, Link2, Lock, LogOut, MessagesSquare, NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { api } from '../api';
import type { Note, Visibility } from '../types';
import { useAuth } from '../auth';

const VISIBILITY_META: Record<Visibility, { label: string; icon: typeof Lock; className: string }> = {
  private: { label: 'Private', icon: Lock, className: 'bg-zinc-200 text-zinc-700' },
  public: { label: 'Public', icon: Globe, className: 'bg-emerald-100 text-emerald-800' },
  link: { label: 'Link only', icon: Link2, className: 'bg-amber-100 text-amber-800' },
};

export function VisibilityBadge({ visibility }: { visibility: Visibility }) {
  const meta = VISIBILITY_META[visibility];
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${meta.className}`}>
      <Icon size={11} /> {meta.label}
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
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this note?')) return;
    await api.deleteNote(id);
    setNotes((ns) => ns.filter((n) => n.id !== id));
  };

  const noteList = (
    <>
      {loading ? (
        <p className="text-zinc-500 text-sm">Loading…</p>
      ) : notes.length === 0 ? (
        <p className="text-zinc-500 text-sm">
          {tab === 'mine' ? 'No notes yet — create your first one.' : 'No public notes yet.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li
              key={note.id}
              className="bg-white rounded-xl border border-zinc-200 p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Link to={`/notes/${note.id}`} className="font-medium text-zinc-900 hover:underline truncate">
                      {note.title || 'Untitled'}
                    </Link>
                    <VisibilityBadge visibility={note.visibility} />
                  </div>
                  <p className="text-sm text-zinc-600 line-clamp-2 whitespace-pre-wrap">{note.body}</p>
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
                        title="Copy share link"
                        className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-400 transition-colors"
                      >
                        <Copy size={12} /> Link
                      </button>
                    )}
                    <Link
                      to={`/notes/${note.id}/edit`}
                      title="Edit note"
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-400 transition-colors"
                    >
                      <Pencil size={12} /> Edit
                    </Link>
                    <button
                      onClick={() => remove(note.id)}
                      title="Delete note"
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-zinc-50">
      <nav className="bg-white border-b border-zinc-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-semibold text-zinc-900">
            <NotebookPen size={18} /> NoteShare
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/chat" className="flex items-center gap-1.5 text-zinc-600 hover:text-zinc-900 transition-colors">
              <MessagesSquare size={15} /> Messages
            </Link>
            <span className="text-zinc-500">{user?.display_name}</span>
            <button
              onClick={async () => { await logout(); navigate('/login'); }}
              className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 transition-colors"
            >
              <LogOut size={15} /> Log out
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'mine' | 'feed')}>
            <TabsList aria-label="Notes view" className="flex gap-1 bg-zinc-200/60 rounded-lg p-1">
              <TabsTab
                value="mine"
                className="px-4 py-1.5 rounded-md text-sm font-medium text-zinc-600 transition-colors data-[selected]:bg-white data-[selected]:text-zinc-900 data-[selected]:shadow-sm"
              >
                My Notes
              </TabsTab>
              <TabsTab
                value="feed"
                className="px-4 py-1.5 rounded-md text-sm font-medium text-zinc-600 transition-colors data-[selected]:bg-white data-[selected]:text-zinc-900 data-[selected]:shadow-sm"
              >
                Public Feed
              </TabsTab>
            </TabsList>
            <TabsPanel value="mine" className="mt-4">{tab === 'mine' && noteList}</TabsPanel>
            <TabsPanel value="feed" className="mt-4">{tab === 'feed' && noteList}</TabsPanel>
          </Tabs>
          <Link
            to="/notes/new"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 transition-colors"
          >
            <Plus size={15} /> New note
          </Link>
        </div>
      </main>
    </div>
  );
}
