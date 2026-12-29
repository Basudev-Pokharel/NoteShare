import axios, { AxiosError } from 'axios';
import type { Conversation, Message, Note, User } from './types';

const client = axios.create({
  baseURL: '/',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.response.use(
  (res) => res,
  (error: AxiosError<{ error?: string }>) => {
    const message =
      error.response?.data?.error ??
      (error.response ? `Request failed (${error.response.status})` : error.message);
    return Promise.reject(new Error(message));
  }
);

async function request<T>(config: Parameters<typeof client.request>[0]): Promise<T> {
  const res = await client.request<T>(config);
  return res.data;
}

export const api = {
  // auth
  me: () => request<User | null>({ url: '/api/auth/me' }),
  signup: (email: string, password: string, displayName: string) =>
    request<User>({ url: '/api/auth/signup', method: 'POST', data: { email, password, displayName } }),
  login: (email: string, password: string) =>
    request<User>({ url: '/api/auth/login', method: 'POST', data: { email, password } }),
  logout: () => request<{ ok: boolean }>({ url: '/api/auth/logout', method: 'POST' }),
  searchUsers: (q: string) =>
    request<{ id: string; display_name: string; email: string }[]>({
      url: '/api/auth/users/search',
      params: { q },
    }),

  // notes
  myNotes: () => request<Note[]>({ url: '/api/notes' }),
  feed: () => request<Note[]>({ url: '/api/notes/feed' }),
  userNotes: (userId: string) => request<Note[]>({ url: `/api/notes/user/${userId}` }),
  getNote: (id: string) => request<Note>({ url: `/api/notes/${id}` }),
  sharedNote: (token: string) => request<Note>({ url: `/api/notes/shared/${token}` }),
  createNote: (title: string, body: string, visibility: string) =>
    request<Note>({ url: '/api/notes', method: 'POST', data: { title, body, visibility } }),
  updateNote: (id: string, fields: { title?: string; body?: string; visibility?: string }) =>
    request<Note>({ url: `/api/notes/${id}`, method: 'PATCH', data: fields }),
  deleteNote: (id: string) => request<{ ok: boolean }>({ url: `/api/notes/${id}`, method: 'DELETE' }),

  // messages
  conversations: () => request<Conversation[]>({ url: '/api/messages/conversations' }),
  openConversation: (userId: string) =>
    request<{ conversationId: string }>({
      url: '/api/messages/conversations',
      method: 'POST',
      data: { userId },
    }),
  messages: (conversationId: string) =>
    request<Message[]>({ url: `/api/messages/conversations/${conversationId}/messages` }),
  sendMessage: (conversationId: string, body: string) =>
    request<Message>({
      url: `/api/messages/conversations/${conversationId}/messages`,
      method: 'POST',
      data: { body },
    }),

  // calls
  iceServers: () => request<RTCConfiguration>({ url: '/api/calls/ice-servers' }),
};
