import { describe, expect, it } from "vitest";
import { categoryCounts, filterNotes, sidebarCategories } from "./filtering";
import type { CategoryName } from "./categories";
import type { Note } from "./types";

let nextId = 1;
function note(category: CategoryName): Note {
  const id = nextId++;
  return {
    id,
    title: `Note ${id}`,
    body: "",
    category,
    created_at: "2026-07-02T10:00:00Z",
    updated_at: "2026-07-02T10:00:00Z",
  };
}

const notes = [note("School"), note("Personal"), note("School"), note("Random Thoughts")];

describe("filterNotes", () => {
  it("returns everything for 'All'", () => {
    expect(filterNotes(notes, "All")).toEqual(notes);
  });

  it("returns only the matching category, preserving order", () => {
    const school = filterNotes(notes, "School");
    expect(school.map((n) => n.id)).toEqual([notes[0].id, notes[2].id]);
  });

  it("returns empty for a category with no notes", () => {
    expect(filterNotes(notes, "Drama")).toEqual([]);
  });
});

describe("categoryCounts", () => {
  it("counts every category from ALL notes", () => {
    expect(categoryCounts(notes)).toEqual({
      "Random Thoughts": 1,
      School: 2,
      Personal: 1,
      Drama: 0,
    });
  });
});

describe("sidebarCategories", () => {
  it("hides empty categories and keeps canonical order", () => {
    const rows = sidebarCategories(notes);
    expect(rows.map((r) => r.name)).toEqual(["Random Thoughts", "School", "Personal"]);
    expect(rows.find((r) => r.name === "School")?.count).toBe(2);
  });

  it("is empty when there are no notes", () => {
    expect(sidebarCategories([])).toEqual([]);
  });
});
