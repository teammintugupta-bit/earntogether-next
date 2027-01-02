import { describe, it, expect } from "vitest";
import { shouldLockOut, LOGIN_LOCKOUT_MAX_FAILURES } from "../rate-limit";

describe("shouldLockOut", () => {
  it("does not lock out with no failures", () => {
    expect(shouldLockOut([])).toBe(false);
  });

  it("does not lock out below the default threshold", () => {
    const failures = Array.from({ length: LOGIN_LOCKOUT_MAX_FAILURES - 1 }, () => new Date());
    expect(shouldLockOut(failures)).toBe(false);
  });

  it("locks out at the default threshold", () => {
    const failures = Array.from({ length: LOGIN_LOCKOUT_MAX_FAILURES }, () => new Date());
    expect(shouldLockOut(failures)).toBe(true);
  });

  it("locks out above the default threshold", () => {
    const failures = Array.from({ length: LOGIN_LOCKOUT_MAX_FAILURES + 3 }, () => new Date());
    expect(shouldLockOut(failures)).toBe(true);
  });

  it("respects a custom max-failures override", () => {
    expect(shouldLockOut([new Date(), new Date()], 2)).toBe(true);
    expect(shouldLockOut([new Date()], 2)).toBe(false);
  });
});
