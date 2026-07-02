import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthForm from "./AuthForm";

describe("AuthForm", () => {
  it("starts in login mode with login copy", () => {
    render(<AuthForm onAuthed={vi.fn()} />);
    expect(screen.getByRole("heading")).toHaveTextContent("Yay, You're Back!");
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
    expect(screen.getByText("Oops! I've never been here before")).toBeInTheDocument();
  });

  it("toggles to signup copy and back", async () => {
    const user = userEvent.setup();
    render(<AuthForm onAuthed={vi.fn()} />);

    await user.click(screen.getByText("Oops! I've never been here before"));
    expect(screen.getByRole("heading")).toHaveTextContent("Yay, New Friend!");
    expect(screen.getByRole("button", { name: "Sign Up" })).toBeInTheDocument();

    await user.click(screen.getByText("We're already friends!"));
    expect(screen.getByRole("heading")).toHaveTextContent("Yay, You're Back!");
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
  });

  it("toggles password visibility with the eye icon", async () => {
    const user = userEvent.setup();
    render(<AuthForm onAuthed={vi.fn()} />);
    const pw = screen.getByPlaceholderText("Password");
    expect(pw).toHaveAttribute("type", "password");
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(pw).toHaveAttribute("type", "text");
  });
});
