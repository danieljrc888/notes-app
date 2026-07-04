import { describe, expect, it } from "vitest";
import { dropTarget, moveNote, type CardBox } from "./ordering";
import type { Note } from "./types";

function note(id: number): Note {
  return {
    id,
    title: `n${id}`,
    body: "",
    category: 1,
    category_name: "C",
    category_color: "rgb(0,0,0)",
    position: id,
    created_at: "",
    updated_at: "",
  };
}

const ids = (ns: Note[]) => ns.map((n) => n.id);

describe("moveNote", () => {
  it("moves a note before the target", () => {
    const list = [note(1), note(2), note(3), note(4)];
    expect(ids(moveNote(list, 4, 2, true))).toEqual([1, 4, 2, 3]);
  });

  it("moves a note after the target", () => {
    const list = [note(1), note(2), note(3), note(4)];
    expect(ids(moveNote(list, 1, 3, false))).toEqual([2, 3, 1, 4]);
  });

  it("reorders on the full array, leaving other notes' relative order intact", () => {
    const list = [note(1), note(2), note(3), note(4), note(5)];
    expect(ids(moveNote(list, 5, 1, true))).toEqual([5, 1, 2, 3, 4]);
  });

  it("is a no-op when dragged equals target", () => {
    const list = [note(1), note(2)];
    expect(moveNote(list, 1, 1, true)).toBe(list);
  });

  it("is a no-op when an id is not in the list", () => {
    const list = [note(1), note(2)];
    expect(moveNote(list, 9, 1, true)).toBe(list);
    expect(moveNote(list, 1, 9, true)).toBe(list);
  });
});

describe("dropTarget", () => {
  // One column of three other cards (the dragged card is excluded from boxes).
  const col: CardBox[] = [
    { id: 2, left: 0, right: 100, top: 0, bottom: 100 },
    { id: 3, left: 0, right: 100, top: 120, bottom: 220 },
    { id: 4, left: 0, right: 100, top: 240, bottom: 340 },
  ];

  it("holds when there is nothing to move past", () => {
    expect(dropTarget([], { x: 50, y: 50 }, 1)).toBeNull();
  });

  it("swaps the moment the cursor enters a card's top when dragging down", () => {
    // Just inside card 2's top edge, moving down.
    expect(dropTarget(col, { x: 50, y: 1 }, 1)).toEqual({ targetId: 3, before: true });
  });

  it("swaps the moment the cursor enters a card's bottom when dragging up", () => {
    // Just inside card 4's bottom edge, moving up.
    expect(dropTarget(col, { x: 50, y: 339 }, -1)).toEqual({ targetId: 4, before: true });
  });

  it("drops after the last card when the cursor is past everything", () => {
    expect(dropTarget(col, { x: 50, y: 500 }, 1)).toEqual({ targetId: 4, before: false });
  });

  it("orders across columns: an earlier column always counts as before", () => {
    const grid: CardBox[] = [
      { id: 2, left: 0, right: 100, top: 0, bottom: 100 }, // column 1
      { id: 3, left: 120, right: 220, top: 50, bottom: 150 }, // column 2
    ];
    // Cursor in column 2, above card 3 → lands before card 3.
    expect(dropTarget(grid, { x: 150, y: 10 }, 1)).toEqual({ targetId: 3, before: true });
  });
});
