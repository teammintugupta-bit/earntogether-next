import { db } from "@/db";
import { referralLinks, offers, conversions, pointsLedger } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export type ConvertResult =
  | { ok: true; pointsAwarded: number; offerName: string }
  | { ok: false; status: number; error: string };

// The core "a referred visitor completed a real signup/purchase" logic,
// shared by the signed partner webhook and the client-simulated demo path.
export async function creditConversion(code: string, ip: string): Promise<ConvertResult> {
  const [link] = await db.select().from(referralLinks).where(eq(referralLinks.code, code)).limit(1);
  if (!link) return { ok: false, status: 404, error: "Unknown referral code" };

  const [offer] = await db.select().from(offers).where(eq(offers.id, link.offerId)).limit(1);
  if (!offer) return { ok: false, status: 404, error: "Offer not found" };

  // Fraud guard: one "conversion" per visitor (IP) per link.
  const [already] = await db
    .select({ id: conversions.id })
    .from(conversions)
    .where(and(eq(conversions.linkId, link.id), eq(conversions.ip, ip)))
    .limit(1);
  if (already) return { ok: false, status: 409, error: "This signup has already been counted" };

  await db.insert(conversions).values({ linkId: link.id, pointsAwarded: offer.pointsPerConversion, ip });
  await db.insert(pointsLedger).values({
    userId: link.userId,
    change: offer.pointsPerConversion,
    reason: `Referral joined ${offer.name}`,
  });

  return { ok: true, pointsAwarded: offer.pointsPerConversion, offerName: offer.name };
}
