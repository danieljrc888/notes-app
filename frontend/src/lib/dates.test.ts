import { describe, expect, it } from "vitest";
import { friendlyDate, friendlyTime } from "./dates";

const now = new Date(2026, 6, 2, 12, 0); // July 2, 2026, noon local time

describe("friendlyDate", () => {
  it("returns 'today' for the same calendar day", () => {
    expect(friendlyDate(new Date(2026, 6, 2, 0, 1).toISOString(), now)).toBe("today");
    expect(friendlyDate(new Date(2026, 6, 2, 23, 59).toISOString(), now)).toBe("today");
  });

  it("returns 'yesterday' for the previous calendar day", () => {
    expect(friendlyDate(new Date(2026, 6, 1, 23, 59).toISOString(), now)).toBe("yesterday");
  });

  it("returns 'Month D' with no year for older dates", () => {
    expect(friendlyDate(new Date(2026, 5, 12).toISOString(), now)).toBe("June 12");
    expect(friendlyDate(new Date(2026, 6, 16).toISOString(), new Date(2026, 7, 1))).toBe("July 16");
  });

  it("handles dates from a previous year", () => {
    expect(friendlyDate(new Date(2025, 11, 31).toISOString(), now)).toBe("December 31");
  });
});

describe("friendlyTime", () => {
  it("formats as h:mma with lowercase am/pm", () => {
    expect(friendlyTime(new Date(2026, 6, 2, 20, 39).toISOString())).toBe("8:39pm");
    expect(friendlyTime(new Date(2026, 6, 2, 9, 7).toISOString())).toBe("9:07am");
  });

  it("handles midnight and noon", () => {
    expect(friendlyTime(new Date(2026, 6, 2, 0, 5).toISOString())).toBe("12:05am");
    expect(friendlyTime(new Date(2026, 6, 2, 12, 0).toISOString())).toBe("12:00pm");
  });
});
