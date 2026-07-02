import type { CategoryName } from "./categories";

export interface Note {
  id: number;
  title: string;
  body: string;
  category: CategoryName;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: number;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface NoteInput {
  title?: string;
  body?: string;
  category?: CategoryName;
}
