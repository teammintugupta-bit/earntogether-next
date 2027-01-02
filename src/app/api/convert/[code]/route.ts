import { NextRequest, NextResponse } from "next/server";
import { creditConversion } from "@/lib/convert";
import { verifySignature } from "@/lib/webhook-auth";

// Real partner webhook (ShopKart, SecureLife, etc.): called server-to-server
// once a referred visitor actually completes a signup/purchase on the
// partner's site. Requires an HMAC-SHA256 signature over the raw request
// body in the `x-signature` header, keyed by PARTNER_WEBHOOK_SECRET, so only
// a partner who holds the shared secret can credit a conversion.
// (The existing client-side demo flow uses /api/go/complete/[code] instead,
// which has no partner secret to check.)
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const secret = process.env.PARTNER_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-signature");
  if (!verifySignature(secret, rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let ip = "unknown";
  try {
    const body = rawBody ? JSON.parse(rawBody) : {};
    if (typeof body?.ip === "string" && body.ip) ip = body.ip;
  } catch {
    // no body or invalid JSON — fall back to the request's own IP below
  }
  if (ip === "unknown") {
    ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  }

  const result = await creditConversion(code, ip);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, pointsAwarded: result.pointsAwarded, offerName: result.offerName });
}
