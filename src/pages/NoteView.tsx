import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Copy, MessageCircle, Pencil } from 'lucide-react';
import { Button } from '../components/ui/button';
import { api } from '../api';
import type { Note } from '../types';
import { VisibilityBadge } from './Home';
import { useAuth } from '../auth';
import Header from '../components/Header/Header';

export default function NoteView() {
  const { id } = useParams<{ id: string }>();
  const [note, setNote] = useState<Note | null>(null);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    api.getNote(id).then(setNote).catch((e) => setError(e.message));
  }, [id]);

  const messageAuthor = async () => {
    if (!note?.owner_id) return;
    try {
      const { conversationId } = await api.openConversation(note.owner_id);
      navigate(`/chat/${conversationId}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not start conversation');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <p className="text-zinc-600 mb-4">{error}</p>
            <Link to="/" className="text-sm text-zinc-900 underline">Back to notes</Link>
          </div>
        </div>
      </div>
    );
  }
  if (!note) return <div className="min-h-screen bg-zinc-50 flex items-center justify-center text-zinc-500">Loading…</div>;

  const isOwner = note.owner_id === user?.id;

  return (
    <div className="min-h-screen bg-zinc-50">
      <title>{note.title}</title>
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 transition-colors mb-4">
          <ArrowLeft size={15} /> Back
        </Link>
        <article className="bg-white rounded-xl border border-zinc-200 p-6">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <VisibilityBadge visibility={note.visibility} />
            {note.owner_name && <span className="text-sm text-zinc-500">by {note.owner_name}</span>}
          </div>
          <h1 className="text-2xl font-semibold text-zinc-900 mb-4 wrap-break-word">{note.title || 'Untitled'}</h1>
          <div className="text-zinc-800 whitespace-pre-wrap leading-relaxed wrap-break-word">{note.body}</div>
        </article>
        <div className="flex flex-wrap gap-2 mt-4">
          {isOwner && note.visibility === 'link' && note.share_token && (
            <Button
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/shared/${note.share_token}`);
                toast.success('Share link copied');
              }}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              <Copy size={12} /> Copy share link
            </Button>
          )}
          {isOwner && (
            <Link to={`/notes/${note.id}/edit`} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 transition-colors">
              <Pencil size={12} /> Edit
            </Link>
          )}
          {!isOwner && note.visibility === 'public' && note.owner_id && (
            <Button
              onClick={messageAuthor}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 transition-colors"
            >
              <MessageCircle size={15} /> Message {note.owner_name}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
