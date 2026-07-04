import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Sidebar from "./Sidebar";
import type { Category, Note } from "@/lib/types";

const categories: Category[] = [
  { id: 1, name: "Random Thoughts", color: "rgb(239,156,102)", is_default: true },
  { id: 2, name: "School", color: "rgb(252,220,148)", is_default: false },
];
const notes: Note[] = [];

function setup(onDelete = vi.fn()) {
  render(
    <Sidebar
      categories={categories}
      notes={notes}
      filter="All"
      onFilterChange={vi.fn()}
      onCreate={vi.fn()}
      onUpdate={vi.fn()}
      onDelete={onDelete}
    />,
  );
  return onDelete;
}

describe("Sidebar category deletion", () => {
  it("asks for confirmation before deleting a category", async () => {
    const user = userEvent.setup();
    const onDelete = setup();

    await user.click(screen.getByRole("button", { name: "Delete School" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledWith(2);
  });

  it("keeps the category when the confirmation is cancelled", async () => {
    const user = userEvent.setup();
    const onDelete = setup();

    await user.click(screen.getByRole("button", { name: "Delete School" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("does not offer to delete the default category", () => {
    setup();
    expect(
      screen.queryByRole("button", { name: "Delete Random Thoughts" }),
    ).not.toBeInTheDocument();
  });
});
