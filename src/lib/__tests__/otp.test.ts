import { describe, it, expect } from "vitest";
import { generateOtp, isOtpExpired } from "../otp";

describe("generateOtp", () => {
  it("generates a 6-digit numeric code", () => {
    for (let i = 0; i < 20; i++) {
      const code = generateOtp();
      expect(code).toMatch(/^\d{6}$/);
    }
  });
});

describe("isOtpExpired", () => {
  it("is not expired before the expiry time", () => {
    const expiresAt = new Date("2027-01-01T00:05:00Z");
    const now = new Date("2027-01-01T00:04:59Z");
    expect(isOtpExpired(expiresAt, now)).toBe(false);
  });

  it("is expired after the expiry time", () => {
    const expiresAt = new Date("2027-01-01T00:05:00Z");
    const now = new Date("2027-01-01T00:05:01Z");
    expect(isOtpExpired(expiresAt, now)).toBe(true);
  });

  it("is not expired exactly at the expiry instant", () => {
    const expiresAt = new Date("2027-01-01T00:05:00Z");
    expect(isOtpExpired(expiresAt, expiresAt)).toBe(false);
  });
});
