import { NextResponse } from "next/server";
import { db } from "@/db";
import { conversions, referralLinks, users, redemptions } from "@/db/schema";
import { eq, desc, isNotNull } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  // Signal 1: the same IP converting through more than one different
  // user's referral link. Legitimate visitors share an IP occasionally
  // (same wifi), but an IP hitting several *different* referrers' links
  // is the classic sign of one person farming points across accounts.
  const rows = await db
    .select({
      ip: conversions.ip,
      userId: referralLinks.userId,
      userName: users.name,
      userPhone: users.phone,
      userEmail: users.email,
      pointsAwarded: conversions.pointsAwarded,
      createdAt: conversions.createdAt,
    })
    .from(conversions)
    .innerJoin(referralLinks, eq(conversions.linkId, referralLinks.id))
    .innerJoin(users, eq(referralLinks.userId, users.id))
    .where(isNotNull(conversions.ip))
    .orderBy(desc(conversions.createdAt))
    .limit(3000);

  const byIp = new Map<
    string,
    { users: Map<number, { name: string; phone: string | null; email: string | null }>; pointsTotal: number; lastSeen: Date }
  >();
  for (const r of rows) {
    if (!r.ip) continue;
    const entry = byIp.get(r.ip) ?? { users: new Map(), pointsTotal: 0, lastSeen: r.createdAt };
    entry.users.set(r.userId, { name: r.userName, phone: r.userPhone, email: r.userEmail });
    entry.pointsTotal += r.pointsAwarded;
    if (r.createdAt > entry.lastSeen) entry.lastSeen = r.createdAt;
    byIp.set(r.ip, entry);
  }

  const sharedIpNetworks = [...byIp.entries()]
    .filter(([, v]) => v.users.size >= 2)
    .map(([ip, v]) => ({
      ip,
      distinctUsers: v.users.size,
      pointsTotal: v.pointsTotal,
      lastSeen: v.lastSeen,
      users: [...v.users.entries()].map(([id, u]) => ({ id, ...u })),
    }))
    .sort((a, b) => b.distinctUsers - a.distinctUsers)
    .slice(0, 50);

  // Signal 2: a user filing several redemption requests in a short window
  // — could be genuine (they just hit several tiers) but worth a glance.
  const redemptionRows = await db
    .select({
      userId: redemptions.userId,
      userName: users.name,
      userPhone: users.phone,
      createdAt: redemptions.createdAt,
      inrAmount: redemptions.inrAmount,
    })
    .from(redemptions)
    .innerJoin(users, eq(redemptions.userId, users.id))
    .orderBy(desc(redemptions.createdAt))
    .limit(1000);

  const byUser = new Map<number, { name: string; phone: string | null; times: Date[]; inrTotal: number }>();
  for (const r of redemptionRows) {
    const entry = byUser.get(r.userId) ?? { name: r.userName, phone: r.userPhone, times: [], inrTotal: 0 };
    entry.times.push(r.createdAt);
    entry.inrTotal += Number(r.inrAmount);
    byUser.set(r.userId, entry);
  }

  const rapidRedeemers = [...byUser.entries()]
    .map(([id, v]) => {
      const sorted = [...v.times].sort((a, b) => a.getTime() - b.getTime());
      const windowMs = 24 * 60 * 60 * 1000;
      let maxInWindow = 1;
      for (let i = 0; i < sorted.length; i++) {
        let count = 1;
        for (let j = i + 1; j < sorted.length; j++) {
          if (sorted[j].getTime() - sorted[i].getTime() <= windowMs) count++;
        }
        if (count > maxInWindow) maxInWindow = count;
      }
      return { id, name: v.name, phone: v.phone, requestsIn24h: maxInWindow, totalRequests: v.times.length, inrTotal: v.inrTotal };
    })
    .filter((u) => u.requestsIn24h >= 3)
    .sort((a, b) => b.requestsIn24h - a.requestsIn24h)
    .slice(0, 50);

  return NextResponse.json({ sharedIpNetworks, rapidRedeemers });
}
