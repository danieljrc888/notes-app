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

export interface CardBox {
  id: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Decide where the dragged card should land from the pointer alone — never from
// which element sits under it. `boxes` are the *other* (visible, non-dragged)
// cards in list order, so the dragged card's own footprint is ignored and can't
// create a dead zone. Column membership comes from measured left/right (no
// assumed column width). The vertical threshold is direction-aware: dragging
// down, a card counts once the cursor passes its top edge; dragging up, once it
// passes the bottom edge — so entering a card from the travel direction swaps
// immediately, both ways. Returns null (hold) when there's nothing to move past.
export function dropTarget(
  boxes: CardBox[],
  pointer: { x: number; y: number },
  dir: number,
): { targetId: number; before: boolean } | null {
  if (boxes.length === 0) return null;
  let index = 0;
  for (const b of boxes) {
    let before: boolean;
    if (b.right < pointer.x) before = true; // wholly in an earlier column
    else if (b.left > pointer.x) before = false; // wholly in a later column
    else before = dir < 0 ? pointer.y > b.bottom : pointer.y > b.top; // same column
    if (before) index++;
  }
  if (index >= boxes.length) return { targetId: boxes[boxes.length - 1].id, before: false };
  return { targetId: boxes[index].id, before: true };
}
