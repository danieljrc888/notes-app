import type { Category, Note } from "./types";

export type Filter = number | "All";

export function filterNotes(notes: Note[], filter: Filter): Note[] {
  return filter === "All" ? notes : notes.filter((n) => n.category === filter);
}

// Counts are always computed from ALL notes, never the filtered set.
export function categoryCounts(notes: Note[]): Record<number, number> {
  const counts: Record<number, number> = {};
  for (const note of notes) counts[note.category] = (counts[note.category] ?? 0) + 1;
  return counts;
}

export interface SidebarCategory extends Category {
  count: number;
}

// One row per user category (managed here), each with its live note count.
export function sidebarCategories(categories: Category[], notes: Note[]): SidebarCategory[] {
  const counts = categoryCounts(notes);
  return categories.map((c) => ({ ...c, count: counts[c.id] ?? 0 }));
}
