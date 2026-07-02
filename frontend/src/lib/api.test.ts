import { describe, expect, it } from "vitest";
import { messageFromApiData } from "./api";

describe("messageFromApiData", () => {
  it("uses a detail string", () => {
    expect(messageFromApiData({ detail: "Not found." })).toBe("Not found.");
  });

  it("flattens field error arrays", () => {
    expect(messageFromApiData({ email: ["user with this email already exists."] })).toBe(
      "user with this email already exists.",
    );
  });

  it("joins multiple field errors", () => {
    expect(
      messageFromApiData({
        non_field_errors: ["Unable to log in with provided credentials."],
        password: ["This password is too short."],
      }),
    ).toBe("Unable to log in with provided credentials. This password is too short.");
  });

  it("passes plain strings through", () => {
    expect(messageFromApiData("Server exploded")).toBe("Server exploded");
  });

  it("falls back on empty or unknown shapes", () => {
    const fallback = "Something went wrong. Please try again.";
    expect(messageFromApiData(null)).toBe(fallback);
    expect(messageFromApiData({})).toBe(fallback);
    expect(messageFromApiData(42)).toBe(fallback);
  });
});
