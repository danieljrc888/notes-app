import { describe, expect, it } from "vitest";
import { moveNote } from "./ordering";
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
