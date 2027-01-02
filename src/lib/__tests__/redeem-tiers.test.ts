import { describe, it, expect } from "vitest";
import { inrForPoints } from "../redeem-tiers";

describe("inrForPoints", () => {
  it("returns the INR amount for a known tier", () => {
    expect(inrForPoints(500)).toBe(50);
    expect(inrForPoints(1000)).toBe(100);
    expect(inrForPoints(2500)).toBe(260);
  });

  it("returns undefined for an unknown point amount", () => {
    expect(inrForPoints(999)).toBeUndefined();
    expect(inrForPoints(0)).toBeUndefined();
  });
});
