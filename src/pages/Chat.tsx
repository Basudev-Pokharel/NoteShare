import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import type { Conversation, Message } from '../types';
import { useAuth } from '../auth';

export default function Chat() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = () => api.conversations().then(setConversations).catch(() => {});

  useEffect(() => {
    loadConversations();
    const t = setInterval(loadConversations, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    let active = true;
    const load = () =>
      api.messages(conversationId).then((m) => { if (active) setMessages(m); }).catch((e) => setError(e.message));
    load();
    const t = setInterval(load, 3000);
    return () => { active = false; clearInterval(t); };
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const active = conversations.find((c) => c.conversation_id === conversationId);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || !conversationId) return;
    setDraft('');
    try {
      const msg = await api.sendMessage(conversationId, body);
      setMessages((ms) => [...ms, msg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Send failed');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50">
      <title>Messages</title>
      <nav className="bg-white border-b border-zinc-200">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-semibold text-zinc-900">NoteShare</Link>
          <Link to="/" className="text-sm text-zinc-500 hover:text-zinc-900">← Notes</Link>
        </div>
      </nav>
      <main className="max-w-4xl mx-auto px-4 py-6">
        <h1 className="text-xl font-semibold text-zinc-900 mb-4">Messages</h1>
        <div className="grid gap-4 md:grid-cols-[280px_1fr]">
          <aside className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
            {conversations.length === 0 ? (
              <p className="p-4 text-sm text-zinc-500">No conversations yet. Message someone from a public note.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {conversations.map((c) => (
                  <li key={c.conversation_id}>
                    <button
                      onClick={() => navigate(`/chat/${c.conversation_id}`)}
                      className={`w-full text-left px-4 py-3 hover:bg-zinc-50 ${conversationId === c.conversation_id ? 'bg-zinc-100' : ''}`}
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

          <section className="bg-white rounded-xl border border-zinc-200 flex flex-col min-h-[480px]">
            {!conversationId ? (
              <p className="p-6 text-sm text-zinc-500">Select a conversation, or open a public note and click “Message”.</p>
            ) : (
              <>
                <div className="border-b border-zinc-200 px-4 py-3">
                  <p className="text-sm font-medium text-zinc-900">{active?.other_name ?? 'Conversation'}</p>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((m) => {
                    const mine = m.sender_id === user?.id;
                    return (
                      <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                            mine ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-900'
                          }`}
                        >
                          {!mine && m.sender_name && <p className="text-xs text-zinc-500 mb-0.5">{m.sender_name}</p>}
                          <p className="whitespace-pre-wrap">{m.body}</p>
                          <p className={`text-[10px] mt-1 ${mine ? 'text-zinc-400' : 'text-zinc-400'}`}>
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
                  <input
                    className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
                    placeholder="Type a message…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-700">
                    Send
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
