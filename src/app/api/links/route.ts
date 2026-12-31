import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { referralLinks, offers, clicks, conversions, pointsLedger } from "@/db/schema";
import { eq, inArray, count, sum } from "drizzle-orm";
import { requireUserId } from "@/lib/current-user";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const links = await db
    .select({
      id: referralLinks.id,
      code: referralLinks.code,
      offerId: referralLinks.offerId,
      offerName: offers.name,
      createdAt: referralLinks.createdAt,
    })
    .from(referralLinks)
    .innerJoin(offers, eq(referralLinks.offerId, offers.id))
    .where(eq(referralLinks.userId, userId));

  const linkIds = links.map((l) => l.id);

  const clickCounts = linkIds.length
    ? await db
        .select({ linkId: clicks.linkId, total: count() })
        .from(clicks)
        .where(inArray(clicks.linkId, linkIds))
        .groupBy(clicks.linkId)
    : [];

  const conversionStats = linkIds.length
    ? await db
        .select({ linkId: conversions.linkId, total: count(), points: sum(conversions.pointsAwarded) })
        .from(conversions)
        .where(inArray(conversions.linkId, linkIds))
        .groupBy(conversions.linkId)
    : [];

  const clickMap = new Map(clickCounts.map((c) => [c.linkId, Number(c.total)]));
  const convMap = new Map(conversionStats.map((c) => [c.linkId, { total: Number(c.total), points: Number(c.points ?? 0) }]));

  const result = links.map((l) => ({
    ...l,
    clicks: clickMap.get(l.id) ?? 0,
    conversions: convMap.get(l.id)?.total ?? 0,
    pointsEarned: convMap.get(l.id)?.points ?? 0,
  }));

  return NextResponse.json({ links: result });
}

export async function POST(req: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const offerId = body?.offerId as string | undefined;
  if (!offerId) return NextResponse.json({ error: "offerId is required" }, { status: 400 });

  const rows = await db.select().from(referralLinks).where(eq(referralLinks.userId, userId));
  const existingForOffer = rows.find((r) => r.offerId === offerId);
  if (existingForOffer) {
    return NextResponse.json({ code: existingForOffer.code });
  }

  const code = nanoid(10).toLowerCase();
  await db.insert(referralLinks).values({ userId, offerId, code });
  await db.insert(pointsLedger).values({ userId, change: 0, reason: `Created link for ${offerId}` });

  return NextResponse.json({ code });
}
