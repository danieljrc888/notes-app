import { describe, expect, it } from "vitest";
import { categoryCounts, filterNotes, sidebarCategories } from "./filtering";
import type { Category, Note } from "./types";

const cats: Category[] = [
  { id: 1, name: "Random Thoughts", color: "rgb(239,156,102)", is_default: true },
  { id: 2, name: "School", color: "rgb(252,220,148)", is_default: false },
  { id: 3, name: "Personal", color: "rgb(120,171,168)", is_default: false },
  { id: 4, name: "Drama", color: "rgb(200,207,160)", is_default: false },
];

let nextId = 1;
function note(category: number): Note {
  const id = nextId++;
  const c = cats.find((x) => x.id === category)!;
  return {
    id,
    title: `Note ${id}`,
    body: "",
    category,
    category_name: c.name,
    category_color: c.color,
    position: id,
    created_at: "2026-07-02T10:00:00Z",
    updated_at: "2026-07-02T10:00:00Z",
  };
}

const notes = [note(2), note(3), note(2), note(1)]; // School, Personal, School, Random Thoughts

describe("filterNotes", () => {
  it("returns everything for 'All'", () => {
    expect(filterNotes(notes, "All")).toEqual(notes);
  });

  it("returns only the matching category, preserving order", () => {
    const school = filterNotes(notes, 2);
    expect(school.map((n) => n.id)).toEqual([notes[0].id, notes[2].id]);
  });

  it("returns empty for a category with no notes", () => {
    expect(filterNotes(notes, 4)).toEqual([]);
  });
});

describe("categoryCounts", () => {
  it("counts notes per category id", () => {
    expect(categoryCounts(notes)).toEqual({ 1: 1, 2: 2, 3: 1 });
  });
});

describe("sidebarCategories", () => {
  it("lists every category with its count, including empty ones", () => {
    const rows = sidebarCategories(cats, notes);
    expect(rows.map((r) => r.name)).toEqual(["Random Thoughts", "School", "Personal", "Drama"]);
    expect(rows.find((r) => r.name === "School")?.count).toBe(2);
    expect(rows.find((r) => r.name === "Drama")?.count).toBe(0);
  });

  it("gives zero counts when there are no notes", () => {
    expect(sidebarCategories(cats, []).every((r) => r.count === 0)).toBe(true);
  });
});
