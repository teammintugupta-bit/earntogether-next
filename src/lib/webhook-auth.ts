import crypto from "crypto";

/**
 * HMAC-SHA256 signature for partner webhook calls. A real partner signs the
 * exact raw request body with a secret only they and we know, and sends it
 * as the `x-signature` header; we recompute it here and compare.
 */
export function computeSignature(secret: string, rawBody: string): string {
  return crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

export function verifySignature(secret: string, rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader) return false;
  const expected = computeSignature(secret, rawBody);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(signatureHeader, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
