import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, pointsLedger, redemptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUserId, getPointsBalance } from "@/lib/current-user";

const REDEEM_OPTIONS: Record<number, number> = {
  500: 50,
  1000: 100,
  2500: 260,
};

export async function POST(req: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!user.upiId) {
    return NextResponse.json(
      { error: "Add a UPI ID in your wallet before redeeming", code: "NO_UPI" },
      { status: 400 }
    );
  }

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
  // Marked "pending" — an admin manually sends the UPI transfer and then
  // marks it paid from /admin/payouts. The UPI ID is snapshotted here so
  // the record stays accurate even if the user changes it later.
  await db.insert(redemptions).values({
    userId,
    points,
    inrAmount: String(inrAmount),
    status: "pending",
    upiId: user.upiId,
  });

  return NextResponse.json({ ok: true, inrAmount, upiId: user.upiId });
}
