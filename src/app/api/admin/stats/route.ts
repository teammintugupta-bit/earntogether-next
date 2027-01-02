import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, clicks, conversions, redemptions, pointsLedger, referralLinks, offers } from "@/db/schema";
import { sql, gt, eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [[{ count: totalUsers }]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(users),
  ]);
  const [[{ count: newUsers7d }]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(users).where(gt(users.createdAt, sevenDaysAgo)),
  ]);
  const [[{ count: newUsers30d }]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(users).where(gt(users.createdAt, thirtyDaysAgo)),
  ]);
  const [[{ count: totalClicks }]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(clicks),
  ]);
  const [[{ count: totalConversions }]] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(conversions),
  ]);
  const [[{ total: pointsIssued }]] = await Promise.all([
    db
      .select({ total: sql<number>`coalesce(sum(${pointsLedger.change}), 0)` })
      .from(pointsLedger)
      .where(gt(pointsLedger.change, 0)),
  ]);
  const [[{ count: pendingCount, total: pendingInr }]] = await Promise.all([
    db
      .select({
        count: sql<number>`count(*)`,
        total: sql<number>`coalesce(sum(${redemptions.inrAmount}), 0)`,
      })
      .from(redemptions)
      .where(eq(redemptions.status, "pending")),
  ]);
  const [[{ total: processedInr }]] = await Promise.all([
    db
      .select({ total: sql<number>`coalesce(sum(${redemptions.inrAmount}), 0)` })
      .from(redemptions)
      .where(eq(redemptions.status, "processed")),
  ]);

  const topOffersRows = await db
    .select({
      offerId: offers.id,
      offerName: offers.name,
      conversionsCount: sql<number>`count(${conversions.id})`,
      pointsAwarded: sql<number>`coalesce(sum(${conversions.pointsAwarded}), 0)`,
    })
    .from(conversions)
    .innerJoin(referralLinks, eq(conversions.linkId, referralLinks.id))
    .innerJoin(offers, eq(referralLinks.offerId, offers.id))
    .groupBy(offers.id, offers.name)
    .orderBy(sql`count(${conversions.id}) desc`)
    .limit(5);

  return NextResponse.json({
    totalUsers: Number(totalUsers),
    newUsers7d: Number(newUsers7d),
    newUsers30d: Number(newUsers30d),
    totalClicks: Number(totalClicks),
    totalConversions: Number(totalConversions),
    conversionRate: totalClicks > 0 ? (Number(totalConversions) / Number(totalClicks)) * 100 : 0,
    pointsIssued: Number(pointsIssued),
    pendingPayouts: { count: Number(pendingCount), inr: Number(pendingInr) },
    processedInr: Number(processedInr),
    topOffers: topOffersRows.map((r) => ({
      offerId: r.offerId,
      offerName: r.offerName,
      conversionsCount: Number(r.conversionsCount),
      pointsAwarded: Number(r.pointsAwarded),
    })),
  });
}
