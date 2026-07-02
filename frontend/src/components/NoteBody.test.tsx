import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import NoteBody from "./NoteBody";

describe("NoteBody", () => {
  it("turns consecutive '- ' lines into a single list", () => {
    const { container } = render(<NoteBody text={"- Milk\n- Eggs\n- Bread"} />);
    const lists = container.querySelectorAll("ul");
    expect(lists).toHaveLength(1);
    const items = [...lists[0].querySelectorAll("li")].map((li) => li.textContent);
    expect(items).toEqual(["Milk", "Eggs", "Bread"]);
  });

  it("renders mixed content: plain lines break bullet runs", () => {
    const { container } = render(<NoteBody text={"- One\nPlain paragraph\n- Two"} />);
    expect(container.querySelectorAll("ul")).toHaveLength(2);
    expect(screen.getByText("Plain paragraph").tagName).toBe("DIV");
  });

  it("splits bullet groups separated by blank lines", () => {
    const { container } = render(<NoteBody text={"- a\n\n- b"} />);
    const lists = container.querySelectorAll("ul");
    expect(lists).toHaveLength(2);
  });

  it("renders plain text with no list at all", () => {
    const { container } = render(<NoteBody text={"Just a note.\nAnother line."} />);
    expect(container.querySelectorAll("ul")).toHaveLength(0);
    expect(screen.getByText("Just a note.")).toBeInTheDocument();
    expect(screen.getByText("Another line.")).toBeInTheDocument();
  });

  it("renders nothing meaningful for empty text", () => {
    const { container } = render(<NoteBody text="" />);
    expect(container.querySelectorAll("ul, li")).toHaveLength(0);
  });
});
