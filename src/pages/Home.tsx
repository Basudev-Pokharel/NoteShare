import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Globe, Link2, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { Button } from '../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { api } from '../api';
import type { Note, Visibility } from '../types';
import Header from '../components/Header/Header';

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
                  <div className="flex flex-wrap items-center gap-2 mb-1">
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
