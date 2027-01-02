import { describe, it, expect } from "vitest";
import { computeSignature, verifySignature } from "../webhook-auth";

describe("webhook-auth", () => {
  const secret = "test-secret";
  const body = JSON.stringify({ code: "abc123", ip: "1.2.3.4" });

  it("computes a deterministic hex signature", () => {
    const sig1 = computeSignature(secret, body);
    const sig2 = computeSignature(secret, body);
    expect(sig1).toBe(sig2);
    expect(sig1).toMatch(/^[0-9a-f]{64}$/);
  });

  it("verifies a correctly signed body", () => {
    const sig = computeSignature(secret, body);
    expect(verifySignature(secret, body, sig)).toBe(true);
  });

  it("rejects a missing signature header", () => {
    expect(verifySignature(secret, body, null)).toBe(false);
  });

  it("rejects a tampered body", () => {
    const sig = computeSignature(secret, body);
    expect(verifySignature(secret, body + "x", sig)).toBe(false);
  });

  it("rejects a signature from the wrong secret", () => {
    const sig = computeSignature("wrong-secret", body);
    expect(verifySignature(secret, body, sig)).toBe(false);
  });

  it("rejects a malformed signature without throwing", () => {
    expect(verifySignature(secret, body, "not-hex-and-wrong-length")).toBe(false);
  });
});
