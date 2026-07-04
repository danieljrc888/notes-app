import { clearToken, getToken } from "./auth";
import type {
  AuthResponse,
  Category,
  CategoryInput,
  Note,
  NoteInput,
  User,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public status: number,
    public data: unknown,
  ) {
    super(messageFromApiData(data));
    this.name = "ApiError";
  }
}

// Maps DRF error shapes ({field: [msgs]}, {non_field_errors: [...]}, {detail}) to readable text.
export function messageFromApiData(data: unknown): string {
  if (typeof data === "string" && data) return data;
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string") return record.detail;
    const messages: string[] = [];
    for (const value of Object.values(record)) {
      if (typeof value === "string") messages.push(value);
      else if (Array.isArray(value)) {
        for (const item of value) if (typeof item === "string") messages.push(item);
      }
    }
    if (messages.length) return messages.join(" ");
  }
  return "Something went wrong. Please try again.";
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  const token = getToken();
  if (token) headers["Authorization"] = `Token ${token}`;

  const res = await fetch(`${BASE_URL}/api${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401) {
    clearToken();
    if (typeof window !== "undefined") window.location.replace("/");
    throw new ApiError(401, { detail: "Session expired. Please log in again." });
  }
  if (res.status === 204) return undefined as T;

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}

export const api = {
  signup: (email: string, password: string) =>
    request<AuthResponse>("/auth/signup/", { method: "POST", body: { email, password } }),
  login: (email: string, password: string) =>
    request<AuthResponse>("/auth/login/", { method: "POST", body: { email, password } }),
  logout: () => request<void>("/auth/logout/", { method: "POST" }),
  me: () => request<User>("/auth/me/"),
  listNotes: () => request<Note[]>("/notes/"),
  getNote: (id: number | string) => request<Note>(`/notes/${id}/`),
  createNote: (input: NoteInput) => request<Note>("/notes/", { method: "POST", body: input }),
  updateNote: (id: number | string, input: NoteInput) =>
    request<Note>(`/notes/${id}/`, { method: "PATCH", body: input }),
  deleteNote: (id: number | string) => request<void>(`/notes/${id}/`, { method: "DELETE" }),
  reorderNotes: (order: number[]) =>
    request<void>("/notes/reorder/", { method: "POST", body: { order } }),
  listCategories: () => request<Category[]>("/categories/"),
  createCategory: (input: CategoryInput) =>
    request<Category>("/categories/", { method: "POST", body: input }),
  updateCategory: (id: number | string, input: Partial<CategoryInput>) =>
    request<Category>(`/categories/${id}/`, { method: "PATCH", body: input }),
  deleteCategory: (id: number | string) =>
    request<void>(`/categories/${id}/`, { method: "DELETE" }),
};
