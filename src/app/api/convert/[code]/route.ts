import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { referralLinks, offers, conversions, pointsLedger } from "@/db/schema";
import { eq, and } from "drizzle-orm";

// In production this would be called server-to-server by the partner
// (ShopKart, SecureLife, etc.) via a signed webhook once a referred
// visitor actually completes a signup/purchase on their site. For this
// demo, the /go landing page calls it directly when the visitor submits
// the simulated signup form.
export async function POST(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const [link] = await db.select().from(referralLinks).where(eq(referralLinks.code, code)).limit(1);
  if (!link) {
    return NextResponse.json({ error: "Unknown referral code" }, { status: 404 });
  }

  const [offer] = await db.select().from(offers).where(eq(offers.id, link.offerId)).limit(1);
  if (!offer) {
    return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  }

  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? "unknown";

  // Fraud guard: one "conversion" per visitor (IP) per link. A real partner
  // webhook would carry its own idempotency key; this is the demo stand-in
  // that stops someone from calling this endpoint in a loop to farm points.
  const [already] = await db
    .select({ id: conversions.id })
    .from(conversions)
    .where(and(eq(conversions.linkId, link.id), eq(conversions.ip, ip)))
    .limit(1);
  if (already) {
    return NextResponse.json({ error: "This signup has already been counted" }, { status: 409 });
  }

  await db.insert(conversions).values({ linkId: link.id, pointsAwarded: offer.pointsPerConversion, ip });
  await db.insert(pointsLedger).values({
    userId: link.userId,
    change: offer.pointsPerConversion,
    reason: `Referral joined ${offer.name}`,
  });

  return NextResponse.json({ ok: true, pointsAwarded: offer.pointsPerConversion, offerName: offer.name });
}
