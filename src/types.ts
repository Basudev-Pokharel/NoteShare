export interface User {
  id: string;
  email: string;
  display_name: string;
}

export type Visibility = 'private' | 'public' | 'link';

export interface Note {
  id: string;
  title: string;
  body: string;
  visibility: Visibility;
  share_token?: string | null;
  owner_id?: string;
  owner_name?: string;
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  conversation_id: string;
  other_id: string;
  other_name: string;
  other_email: string;
  last_body: string | null;
  last_at: string | null;
  unread_count: number;
}

export interface Message {
  id: string;
  body: string;
  created_at: string;
  sender_id: string;
  sender_name?: string;
}
