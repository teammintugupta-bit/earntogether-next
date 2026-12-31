import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { pointsLedger, redemptions } from "@/db/schema";
import { requireUserId, getPointsBalance } from "@/lib/current-user";

const REDEEM_OPTIONS: Record<number, number> = {
  500: 50,
  1000: 100,
  2500: 260,
};

export async function POST(req: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const points = Number(body?.points);
  const inrAmount = REDEEM_OPTIONS[points];
  if (!inrAmount) {
    return NextResponse.json({ error: "Invalid redemption tier" }, { status: 400 });
  }

  const balance = await getPointsBalance(userId);
  if (balance < points) {
    return NextResponse.json({ error: "Not enough points" }, { status: 400 });
  }

  await db.insert(pointsLedger).values({ userId, change: -points, reason: `Redeemed for ₹${inrAmount}` });
  await db.insert(redemptions).values({ userId, points, inrAmount: String(inrAmount), status: "processed" });

  return NextResponse.json({ ok: true, inrAmount });
}
