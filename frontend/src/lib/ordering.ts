import type { Note } from "./types";

// Move `draggedId` to just before (or after) `targetId` in the full notes array.
// Operates on the whole list by id, so it stays correct even when the grid is
// filtered to a subset — hidden notes keep their relative order.
export function moveNote(
  notes: Note[],
  draggedId: number,
  targetId: number,
  before: boolean,
): Note[] {
  if (draggedId === targetId) return notes;
  const from = notes.findIndex((n) => n.id === draggedId);
  if (from === -1 || !notes.some((n) => n.id === targetId)) return notes;

  const next = notes.slice();
  const [moved] = next.splice(from, 1);
  let insertAt = next.findIndex((n) => n.id === targetId);
  if (!before) insertAt += 1;
  next.splice(insertAt, 0, moved);
  return next;
}
