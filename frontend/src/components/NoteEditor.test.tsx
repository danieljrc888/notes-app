import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NoteEditor from "./NoteEditor";
import { ApiError } from "@/lib/api";
import type { Note } from "@/lib/types";

const push = vi.fn();
const router = { push, replace: vi.fn() };
vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/lib/auth", () => ({
  getToken: () => "test-token",
}));

vi.mock("@/lib/api", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...mod,
    api: {
      getNote: vi.fn(),
      createNote: vi.fn(),
      updateNote: vi.fn(),
      deleteNote: vi.fn(),
    },
  };
});

const { api } = await import("@/lib/api");
const mocked = vi.mocked(api);

const note: Note = {
  id: 7,
  title: "Grocery List",
  body: "- Milk",
  category: "School",
  created_at: "2026-07-01T10:00:00Z",
  updated_at: "2026-07-01T12:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("NoteEditor (new note)", () => {
  it("closes without creating when title and body are blank", async () => {
    const user = userEvent.setup();
    render(<NoteEditor />);
    await user.click(screen.getByRole("button", { name: "Save and close" }));
    expect(mocked.createNote).not.toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/notes"));
  });

  it("creates with 'Untitled' fallback when only the body is filled", async () => {
    const user = userEvent.setup();
    mocked.createNote.mockResolvedValue(note);
    render(<NoteEditor />);
    await user.type(screen.getByPlaceholderText("Pour your heart out..."), "just a thought");
    await user.click(screen.getByRole("button", { name: "Save and close" }));
    await waitFor(() =>
      expect(mocked.createNote).toHaveBeenCalledWith({
        title: "Untitled",
        body: "just a thought",
        category: "Random Thoughts",
      }),
    );
    expect(push).toHaveBeenCalledWith("/notes");
  });

  it("creates with the chosen category from the dropdown", async () => {
    const user = userEvent.setup();
    mocked.createNote.mockResolvedValue(note);
    render(<NoteEditor />);
    await user.type(screen.getByPlaceholderText("Note Title"), "Plans");
    await user.click(screen.getByRole("button", { name: /Random Thoughts/ }));
    await user.click(screen.getByRole("menuitem", { name: /Drama/ }));
    await user.click(screen.getByRole("button", { name: "Save and close" }));
    await waitFor(() =>
      expect(mocked.createNote).toHaveBeenCalledWith({
        title: "Plans",
        body: "",
        category: "Drama",
      }),
    );
  });

  it("stays in the editor and shows the error when saving fails", async () => {
    const user = userEvent.setup();
    mocked.createNote.mockRejectedValue(
      new ApiError(400, { title: ["Ensure this field has no more than 255 characters."] }),
    );
    render(<NoteEditor />);
    await user.type(screen.getByPlaceholderText("Note Title"), "Doomed");
    await user.click(screen.getByRole("button", { name: "Save and close" }));
    expect(
      await screen.findByText("Ensure this field has no more than 255 characters."),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Note Title")).toHaveValue("Doomed");
  });
});

describe("NoteEditor (existing note)", () => {
  it("loads the note and saves edits on close", async () => {
    const user = userEvent.setup();
    mocked.getNote.mockResolvedValue(note);
    mocked.updateNote.mockResolvedValue(note);
    render(<NoteEditor noteId="7" />);

    const title = await screen.findByDisplayValue("Grocery List");
    expect(screen.getByText(/Last Edited:/)).toBeInTheDocument();

    await user.clear(title);
    await user.type(title, "Grocery List v2");
    await user.click(screen.getByRole("button", { name: "Save and close" }));
    await waitFor(() =>
      expect(mocked.updateNote).toHaveBeenCalledWith("7", {
        title: "Grocery List v2",
        body: "- Milk",
        category: "School",
      }),
    );
    expect(push).toHaveBeenCalledWith("/notes");
  });

  it("deletes the note via the trash button", async () => {
    const user = userEvent.setup();
    mocked.getNote.mockResolvedValue(note);
    mocked.deleteNote.mockResolvedValue(undefined);
    render(<NoteEditor noteId="7" />);

    await screen.findByDisplayValue("Grocery List");
    await user.click(screen.getByRole("button", { name: "Delete note" }));
    await waitFor(() => expect(mocked.deleteNote).toHaveBeenCalledWith("7"));
    expect(mocked.updateNote).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/notes");
  });
});
