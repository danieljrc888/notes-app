import { act, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NoteEditor from "./NoteEditor";
import { ApiError } from "@/lib/api";
import type { Category, Note } from "@/lib/types";

const AUTOSAVE_DELAY = 700;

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
      listCategories: vi.fn(),
      getNote: vi.fn(),
      createNote: vi.fn(),
      updateNote: vi.fn(),
      deleteNote: vi.fn(),
      createCategory: vi.fn(),
    },
  };
});

const { api } = await import("@/lib/api");
const mocked = vi.mocked(api);

const categories: Category[] = [
  { id: 1, name: "Random Thoughts", color: "rgb(239,156,102)", is_default: true },
  { id: 2, name: "School", color: "rgb(252,220,148)", is_default: false },
  { id: 4, name: "Drama", color: "rgb(200,207,160)", is_default: false },
];

const note: Note = {
  id: 7,
  title: "Grocery List",
  body: "- Milk",
  category: 2,
  category_name: "School",
  category_color: "rgb(252,220,148)",
  position: 0,
  created_at: "2026-07-01T10:00:00Z",
  updated_at: "2026-07-01T12:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocked.listCategories.mockResolvedValue(categories);
  // Echo the input back so the persisted snapshot matches the editor and the save loop settles.
  mocked.createNote.mockImplementation(async (input) => ({ ...note, id: 7, ...input }));
  mocked.updateNote.mockImplementation(async (_id, input) => ({ ...note, ...input }));
  mocked.deleteNote.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("NoteEditor autosave", () => {
  it("creates the note once typing settles, without navigating away", async () => {
    vi.useFakeTimers();
    render(<NoteEditor />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0); // resolve the categories fetch
    });
    fireEvent.change(screen.getByPlaceholderText("Note Title"), { target: { value: "Plans" } });
    expect(mocked.createNote).not.toHaveBeenCalled(); // still inside the debounce window

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
    });

    expect(mocked.createNote).toHaveBeenCalledWith({ title: "Plans", body: "", category: 1 });
    expect(push).not.toHaveBeenCalled();
  });

  it("does not create a note when only the category is changed", async () => {
    vi.useFakeTimers();
    render(<NoteEditor />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    fireEvent.click(screen.getByRole("button", { name: /Random Thoughts/ }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Drama/ }));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
    });

    expect(mocked.createNote).not.toHaveBeenCalled();
  });
});

describe("NoteEditor close (flush + leave)", () => {
  it("leaves without creating when title and body stay blank", async () => {
    const user = userEvent.setup();
    render(<NoteEditor />);
    await user.click(await screen.findByRole("button", { name: "Close" }));
    expect(mocked.createNote).not.toHaveBeenCalled();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/notes"));
  });

  it("flushes a body-only note (default category) on close", async () => {
    const user = userEvent.setup();
    render(<NoteEditor />);
    await screen.findByPlaceholderText("Pour your heart out...");
    await user.type(screen.getByPlaceholderText("Pour your heart out..."), "just a thought");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(mocked.createNote).toHaveBeenCalledWith({
        title: "",
        body: "just a thought",
        category: 1,
      }),
    );
    expect(push).toHaveBeenCalledWith("/notes");
  });

  it("flushes the chosen category on close", async () => {
    const user = userEvent.setup();
    render(<NoteEditor />);
    await user.type(await screen.findByPlaceholderText("Note Title"), "Plans");
    await user.click(screen.getByRole("button", { name: /Random Thoughts/ }));
    await user.click(screen.getByRole("menuitem", { name: /Drama/ }));
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(mocked.createNote).toHaveBeenCalledWith({
        title: "Plans",
        body: "",
        category: 4,
      }),
    );
  });

  it("stays in the editor and shows the error when a save fails", async () => {
    const user = userEvent.setup();
    mocked.createNote.mockRejectedValue(
      new ApiError(400, { title: ["Ensure this field has no more than 255 characters."] }),
    );
    render(<NoteEditor />);
    await user.type(await screen.findByPlaceholderText("Note Title"), "Doomed");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(
      await screen.findByText("Ensure this field has no more than 255 characters."),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Note Title")).toHaveValue("Doomed");
  });
});

describe("NoteEditor (existing note)", () => {
  it("loads the note and flushes edits on close", async () => {
    const user = userEvent.setup();
    mocked.getNote.mockResolvedValue(note);
    render(<NoteEditor noteId="7" />);

    const title = await screen.findByDisplayValue("Grocery List");
    expect(screen.getByText(/Last Edited:/)).toBeInTheDocument();

    await user.clear(title);
    await user.type(title, "Grocery List v2");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(mocked.updateNote).toHaveBeenCalledWith(7, {
        title: "Grocery List v2",
        body: "- Milk",
        category: 2,
      }),
    );
    expect(push).toHaveBeenCalledWith("/notes");
  });

  it("settles the autosave loop when the server normalizes the saved value", async () => {
    vi.useFakeTimers();
    mocked.getNote.mockResolvedValue(note);
    // Simulate DRF trimming whitespace: the echoed value differs from what we sent.
    // The loop must compare against what it sent (not the echo) and stop after one save.
    mocked.updateNote.mockImplementation(async (_id, input) => ({
      ...note,
      ...input,
      title: (input.title ?? "").replace(/\s+$/, ""),
      body: (input.body ?? "").replace(/\s+$/, ""),
    }));
    render(<NoteEditor noteId="7" />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0); // resolve categories + note fetch
    });

    // A trailing newline is the classic trigger for the runaway resave.
    fireEvent.change(screen.getByPlaceholderText("Pour your heart out..."), {
      target: { value: "- Milk\n" },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
    });

    expect(mocked.updateNote).toHaveBeenCalledTimes(1);
    expect(mocked.updateNote).toHaveBeenCalledWith(7, {
      title: "Grocery List",
      body: "- Milk\n",
      category: 2,
    });
  });

  it("clears the Saving indicator after autosave even under StrictMode double-mount", async () => {
    // Reproduces the client-navigation bug: React StrictMode mounts→unmounts→remounts
    // the editor, which is how it lands here from the notes list. The post-save state
    // updates must still run, so the label settles from "Saving…" back to "Last Edited".
    vi.useFakeTimers();
    mocked.getNote.mockResolvedValue(note);
    render(
      <StrictMode>
        <NoteEditor noteId="7" />
      </StrictMode>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0); // resolve categories + note fetch (twice under StrictMode)
    });

    fireEvent.change(screen.getByPlaceholderText("Pour your heart out..."), {
      target: { value: "- Milk\n- Eggs" },
    });
    expect(screen.getByText("Saving…")).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(AUTOSAVE_DELAY);
    });

    expect(mocked.updateNote).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Saving…")).not.toBeInTheDocument();
    expect(screen.getByText(/Last Edited:/)).toBeInTheDocument();
  });

  it("deletes the note only after confirming", async () => {
    const user = userEvent.setup();
    mocked.getNote.mockResolvedValue(note);
    render(<NoteEditor noteId="7" />);

    await screen.findByDisplayValue("Grocery List");
    await user.click(screen.getByRole("button", { name: "Delete note" }));

    // The trash button opens a confirmation — it must not delete on its own.
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(mocked.deleteNote).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mocked.deleteNote).toHaveBeenCalledWith(7));
    expect(mocked.updateNote).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/notes");
  });

  it("keeps the note when the delete confirmation is cancelled", async () => {
    const user = userEvent.setup();
    mocked.getNote.mockResolvedValue(note);
    render(<NoteEditor noteId="7" />);

    await screen.findByDisplayValue("Grocery List");
    await user.click(screen.getByRole("button", { name: "Delete note" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(mocked.deleteNote).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
