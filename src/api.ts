import type { Conversation, Message, Note, User } from './types';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    ...options,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error ?? `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // auth
  me: () => request<User | null>('/api/auth/me'),
  signup: (email: string, password: string, displayName: string) =>
    request<User>('/api/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, displayName }) }),
  login: (email: string, password: string) =>
    request<User>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  searchUsers: (q: string) =>
    request<{ id: string; display_name: string; email: string }[]>(`/api/auth/users/search?q=${encodeURIComponent(q)}`),

  // notes
  myNotes: () => request<Note[]>('/api/notes'),
  feed: () => request<Note[]>('/api/notes/feed'),
  userNotes: (userId: string) => request<Note[]>(`/api/notes/user/${userId}`),
  getNote: (id: string) => request<Note>(`/api/notes/${id}`),
  sharedNote: (token: string) => request<Note>(`/api/notes/shared/${token}`),
  createNote: (title: string, body: string, visibility: string) =>
    request<Note>('/api/notes', { method: 'POST', body: JSON.stringify({ title, body, visibility }) }),
  updateNote: (id: string, fields: { title?: string; body?: string; visibility?: string }) =>
    request<Note>(`/api/notes/${id}`, { method: 'PATCH', body: JSON.stringify(fields) }),
  deleteNote: (id: string) => request<{ ok: boolean }>(`/api/notes/${id}`, { method: 'DELETE' }),

  // messages
  conversations: () => request<Conversation[]>('/api/messages/conversations'),
  openConversation: (userId: string) =>
    request<{ conversationId: string }>('/api/messages/conversations', { method: 'POST', body: JSON.stringify({ userId }) }),
  messages: (conversationId: string) =>
    request<Message[]>(`/api/messages/conversations/${conversationId}/messages`),
  sendMessage: (conversationId: string, body: string) =>
    request<Message>(`/api/messages/conversations/${conversationId}/messages`, { method: 'POST', body: JSON.stringify({ body }) }),

  // calls
  iceServers: () => request<RTCConfiguration>('/api/calls/ice-servers'),
};
