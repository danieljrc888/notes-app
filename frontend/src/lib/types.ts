export interface Category {
  id: number;
  name: string;
  color: string;
  is_default: boolean;
}

export interface Note {
  id: number;
  title: string;
  body: string;
  category: number;
  category_name: string;
  category_color: string;
  position: number;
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
  category?: number;
}

export interface CategoryInput {
  name: string;
  color: string;
}
