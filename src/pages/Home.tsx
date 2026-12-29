import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Globe, Link2, Lock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { api } from '../api';
import type { Note, Visibility } from '../types';
import Header from '../components/Header/Header';
import Loading from '../components/Loading/Loading';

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
  const [deleting, setDeleting] = useState<Note | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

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

  const confirmDelete = async () => {
    if (!deleting) return;
    await api.deleteNote(deleting.id);
    setNotes((ns) => ns.filter((n) => n.id !== deleting.id));
    setDeleting(null);
  };

  const q = query.trim().toLowerCase();
  const filteredNotes = q
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q) ||
          (n.owner_name ?? '').toLowerCase().includes(q)
      )
    : notes;

  const noteList = (
    <>
      {loading ? (
       <Loading className="min-h-0 py-8" />
      ) : notes.length === 0 ? (
        <p className="text-zinc-500 text-sm">
          {tab === 'mine' ? 'No notes yet — create your first one.' : 'No public notes yet.'}
        </p>
      ) : filteredNotes.length === 0 ? (
        <p className="text-zinc-500 text-sm">No notes match “{query}”.</p>
      ) : (
        <ul className="space-y-3">
          {filteredNotes.map((note) => (
            <li
              key={note.id}
              className="bg-white rounded-xl border border-zinc-200 p-4 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 hover:bg-green-50"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Link to={`/notes/${note.id}`} className="font-medium text-zinc-900 underline hover:text-green-700 truncate">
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
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {note.visibility === 'link' && note.share_token && (
                      <Button
                        onClick={() => copyShareLink(note)}
                        title="Copy share link"
                        className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-400 transition-colors"
                      >
                        <Copy size={12} /> Link
                      </Button>
                    )}
                    <Link
                      to={`/notes/${note.id}/edit`}
                      title="Edit note"
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-400 transition-colors"
                    >
                      <Pencil size={12} /> Edit
                    </Link>
                    <Button
                      onClick={() => setDeleting(note)}
                      title="Delete note"
                      className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={12} /> Delete
                    </Button>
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
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'mine' | 'feed')} className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <TabsList aria-label="Notes view">
                <TabsTrigger value="mine">My Notes</TabsTrigger>
                <TabsTrigger value="feed">Public Feed</TabsTrigger>
              </TabsList>
              <div
                className={`flex items-center h-10 overflow-hidden rounded-lg border border-zinc-300 bg-white transition-all duration-300 ease-out ${
                  searchOpen ? 'w-56' : 'w-10'
                }`}
              >
                <button
                  onClick={() => setSearchOpen(true)}
                  title="Search notes"
                  aria-label="Search notes"
                  className="w-10 h-10 flex items-center justify-center text-zinc-500 hover:text-zinc-900 shrink-0 transition-colors"
                >
                  <Search size={16} />
                </button>
                <div
                  className={`flex items-center flex-1 min-w-0 transition-opacity duration-300 ${
                    searchOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setQuery('');
                        setSearchOpen(false);
                      }
                    }}
                    placeholder="Search notes…"
                    aria-label="Search notes"
                    tabIndex={searchOpen ? 0 : -1}
                    className="w-full bg-transparent px-1 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                  />
                  <button
                    onClick={() => {
                      setQuery('');
                      setSearchOpen(false);
                    }}
                    title="Close search"
                    aria-label="Close search"
                    tabIndex={searchOpen ? 0 : -1}
                    className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-700 shrink-0 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
              <Link
                to="/notes/new"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 transition-colors"
              >
                <Plus size={15} /> New note
              </Link>
            </div>
            <TabsContent value="mine" className="mt-4">{tab === 'mine' && noteList}</TabsContent>
            <TabsContent value="feed" className="mt-4">{tab === 'feed' && noteList}</TabsContent>
          </Tabs>
        </div>
      </main>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }}>
        <AlertDialogContent className="w-80 max-w-[calc(100vw-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete note?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.title || 'Untitled'}” will be permanently deleted. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 text-white hover:bg-red-500">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
