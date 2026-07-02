import { CATEGORIES, type CategoryName } from "./categories";
import type { Note } from "./types";

export type Filter = CategoryName | "All";

export function filterNotes(notes: Note[], filter: Filter): Note[] {
  return filter === "All" ? notes : notes.filter((n) => n.category === filter);
}

// Counts are always computed from ALL notes, never the filtered set.
export function categoryCounts(notes: Note[]): Record<CategoryName, number> {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.name, 0])) as Record<
    CategoryName,
    number
  >;
  for (const note of notes) {
    if (note.category in counts) counts[note.category]++;
  }
  return counts;
}

export function sidebarCategories(notes: Note[]) {
  const counts = categoryCounts(notes);
  return CATEGORIES.filter((c) => counts[c.name] > 0).map((c) => ({
    name: c.name,
    color: c.color,
    count: counts[c.name],
  }));
}
