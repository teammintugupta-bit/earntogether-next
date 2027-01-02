import { NextRequest, NextResponse } from "next/server";
import { creditConversion } from "@/lib/convert";

// Client-simulated "partner signup completed" path used by the demo /go
// landing page — no partner secret to check here, since there's no real
// partner on the other end yet. Real partners go through the signed
// /api/convert/[code] webhook instead.
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? "unknown";

  const result = await creditConversion(code, ip);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ ok: true, pointsAwarded: result.pointsAwarded, offerName: result.offerName });
}
