import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuthForm from "./AuthForm";
import { ApiError } from "@/lib/api";

vi.mock("@/lib/api", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/lib/api")>();
  return { ...mod, api: { login: vi.fn(), signup: vi.fn() } };
});

const { api } = await import("@/lib/api");
const mocked = vi.mocked(api);

beforeEach(() => {
  vi.clearAllMocks();
});

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>, button: string) {
  await user.type(screen.getByPlaceholderText("Email address"), "a@b.com");
  await user.type(screen.getByPlaceholderText("Password"), "sturdy-pass-1");
  await user.click(screen.getByRole("button", { name: button }));
}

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

  it("logs in and passes the token to onAuthed", async () => {
    const user = userEvent.setup();
    const onAuthed = vi.fn();
    mocked.login.mockResolvedValue({ token: "tok-1", user: { id: 1, email: "a@b.com" } });
    render(<AuthForm onAuthed={onAuthed} />);
    await fillAndSubmit(user, "Login");
    expect(mocked.login).toHaveBeenCalledWith("a@b.com", "sturdy-pass-1");
    expect(onAuthed).toHaveBeenCalledWith("tok-1");
  });

  it("signs up through the signup endpoint in signup mode", async () => {
    const user = userEvent.setup();
    const onAuthed = vi.fn();
    mocked.signup.mockResolvedValue({ token: "tok-2", user: { id: 2, email: "a@b.com" } });
    render(<AuthForm onAuthed={onAuthed} />);
    await user.click(screen.getByText("Oops! I've never been here before"));
    await fillAndSubmit(user, "Sign Up");
    expect(mocked.signup).toHaveBeenCalledWith("a@b.com", "sturdy-pass-1");
    expect(onAuthed).toHaveBeenCalledWith("tok-2");
  });

  it("shows the API error message on bad credentials", async () => {
    const user = userEvent.setup();
    const onAuthed = vi.fn();
    mocked.login.mockRejectedValue(
      new ApiError(400, { non_field_errors: ["Unable to log in with provided credentials."] }),
    );
    render(<AuthForm onAuthed={onAuthed} />);
    await fillAndSubmit(user, "Login");
    expect(
      await screen.findByText("Unable to log in with provided credentials."),
    ).toBeInTheDocument();
    expect(onAuthed).not.toHaveBeenCalled();
  });

  it("shows a fallback message when the server is unreachable", async () => {
    const user = userEvent.setup();
    mocked.login.mockRejectedValue(new TypeError("fetch failed"));
    render(<AuthForm onAuthed={vi.fn()} />);
    await fillAndSubmit(user, "Login");
    expect(
      await screen.findByText("Could not reach the server. Try again."),
    ).toBeInTheDocument();
  });
});
