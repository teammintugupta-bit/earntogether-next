import { describe, it, expect } from "vitest";
import { maxEventsInWindow } from "../fraud-utils";

describe("maxEventsInWindow", () => {
  it("returns 0 for an empty list", () => {
    expect(maxEventsInWindow([], 60_000)).toBe(0);
  });

  it("returns 1 for a single event", () => {
    expect(maxEventsInWindow([new Date("2027-01-01T00:00:00Z")], 60_000)).toBe(1);
  });

  it("counts events that fall within the window together", () => {
    const base = new Date("2027-01-01T00:00:00Z").getTime();
    const timestamps = [0, 10_000, 20_000, 30_000].map((ms) => new Date(base + ms));
    // All four are within a 30s span, so with a 30s window they all cluster.
    expect(maxEventsInWindow(timestamps, 30_000)).toBe(4);
  });

  it("does not count events outside the window as part of the same burst", () => {
    const base = new Date("2027-01-01T00:00:00Z").getTime();
    const timestamps = [0, 5_000, 120_000, 125_000].map((ms) => new Date(base + ms));
    // Two separate bursts of 2, far apart — window is 30s.
    expect(maxEventsInWindow(timestamps, 30_000)).toBe(2);
  });

  it("is order-independent (sorts internally)", () => {
    const base = new Date("2027-01-01T00:00:00Z").getTime();
    const shuffled = [30_000, 0, 20_000, 10_000].map((ms) => new Date(base + ms));
    expect(maxEventsInWindow(shuffled, 30_000)).toBe(4);
  });
});
