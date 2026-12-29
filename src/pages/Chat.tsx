import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Send, Video } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { api } from '../api';
import type { Conversation, Message } from '../types';
import { useAuth } from '../auth';
import { useCall } from '../call';
import { getSocket } from '../socket';
import Header from '../components/Header/Header';

export default function Chat() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { call, startCall } = useCall();
  const navigate = useNavigate();
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = () => api.conversations().then(setConversations).catch(() => { });

  useEffect(() => {
    loadConversations();
  }, []);

  // Join the socket room and load history when a conversation opens
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    const socket = getSocket();
    setMessages([]);
    api.messages(conversationId)
      .then(setMessages)
      .catch((e) => setError(e.message));
    socket.emit('conversation:join', conversationId, (res: { ok: boolean }) => {
      if (!res.ok) setError('Could not join conversation');
    });
    return () => {
      socket.emit('conversation:leave', conversationId);
    };
  }, [conversationId]);

  // Live messages + conversation list updates over socket.io
  useEffect(() => {
    const socket = getSocket();
    // We only join one conversation room at a time, so anything arriving here belongs to it
    const onMessage = (msg: Message) => {
      setMessages((ms) => (ms.some((m) => m.id === msg.id) ? ms : [...ms, msg]));
    };
    const onUpdated = () => loadConversations();
    socket.on('message:new', onMessage);
    socket.on('conversation:updated', onUpdated);
    return () => {
      socket.off('message:new', onMessage);
      socket.off('conversation:updated', onUpdated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const active = conversations.find((c) => c.conversation_id === conversationId);
  const inCallWithPeer = call && active && call.peerId === active.other_id;

  const send = (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !conversationId) return;
    setDraft('');
    getSocket().emit('message:send', { conversationId, body }, (res: { ok: boolean; error?: string }) => {
      if (!res.ok) {
        setDraft(body);
        toast.error(res.error ?? 'Message failed to send');
      }
    });
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <title>Messages</title>
      <Header />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded-lg border border-zinc-200 bg-white text-sm text-zinc-600 shadow-sm hover:bg-zinc-50 hover:text-zinc-900 hover:border-zinc-300 transition-colors"
        >
          <ArrowLeft size={14} /> Back to notes
        </Link>
        <h1 className="text-xl font-semibold text-zinc-900 mb-4">Messages</h1>
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          <aside className={`bg-white rounded-xl border border-zinc-200 overflow-hidden self-start ${conversationId ? 'hidden md:block' : ''}`}>
            {conversations.length === 0 ? (
              <p className="p-4 text-sm text-zinc-500">No conversations yet. Message someone from a public note.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {conversations.map((c) => (
                  <li key={c.conversation_id}>
                    <button
                      onClick={() => navigate(`/chat/${c.conversation_id}`)}
                      className={`w-full text-left px-4 py-3 hover:bg-zinc-50 transition-colors ${conversationId === c.conversation_id ? 'bg-zinc-100' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-zinc-900">{c.other_name}</span>
                        {c.unread_count > 0 && (
                          <span className="text-xs bg-zinc-900 text-white rounded-full px-2 py-0.5">{c.unread_count}</span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500 truncate mt-0.5">{c.last_body ?? 'No messages yet'}</p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>

          <section className="bg-white rounded-xl border border-zinc-200 flex flex-col min-h-[480px] overflow-hidden">
            {!conversationId ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2 p-6 text-center">
                <div className="w-12 h-12 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center mb-1">
                  <Send size={20} className="-rotate-45" />
                </div>
                <p className="text-sm font-medium text-zinc-700">No conversation selected</p>
                <p className="text-xs text-zinc-500 max-w-xs">Select a conversation on the left, or open a public note and click “Message”.</p>
              </div>
            ) : (
              <>
                <div className="border-b border-zinc-200 px-4 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => navigate('/chat')}
                      title="Back to conversations"
                      className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg text-zinc-500 hover:bg-zinc-100 transition-colors shrink-0"
                    >
                      <ArrowLeft size={16} />
                    </button>
                    <div className="w-9 h-9 rounded-full bg-zinc-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                      {(active?.other_name ?? '?').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 truncate">{active?.other_name ?? 'Conversation'}</p>
                      {inCallWithPeer ? (
                        <p className="text-xs text-emerald-600 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          In call
                        </p>
                      ) : (
                        <p className="text-xs text-zinc-400">Messages</p>
                      )}
                    </div>
                  </div>
                  {active && !inCallWithPeer && (
                    <button
                      onClick={() => startCall(conversationId, active.other_id, active.other_name)}
                      title="Start video call"
                      className="flex items-center justify-center w-9 h-9 rounded-full border border-zinc-300 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-400 transition-colors shrink-0"
                    >
                      <Video size={16} />
                    </button>
                  )}
                </div>
                <div className="flex-1 min-h-0 max-h-[80vh] overflow-y-scroll p-4 space-y-3">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center gap-1 text-center py-10">
                      <p className="text-sm font-medium text-zinc-700">No messages yet</p>
                      <p className="text-xs text-zinc-500">Send the first message to {active?.other_name ?? 'start the conversation'}.</p>
                    </div>
                  )}
                  {messages.map((m) => {
                    const mine = m.sender_id === user?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm transition-colors ${mine ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-900'
                            }`}
                        >
                          {!mine && m.sender_name && <p className="text-xs text-zinc-500 mb-0.5">{m.sender_name}</p>}
                          <p className="whitespace-pre-wrap">{m.body}</p>
                          <p className="text-[10px] mt-1 text-zinc-400">
                            {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>
                {error && <p className="px-4 text-sm text-red-600">{error}</p>}
                <form onSubmit={send} className="border-t border-zinc-200 p-3 flex gap-2">
                  <Input
                    className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    placeholder="Type a message…"
                    aria-label="Message"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <Button
                    type="submit"
                    title="Send"
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700 transition-colors"
                  >
                    <Send size={14} /> <span className="hidden sm:inline">Send</span>
                  </Button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
