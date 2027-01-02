import { NextResponse } from "next/server";
import { db } from "@/db";
import { pointsLedger, redemptions, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireUserId, getPointsBalance } from "@/lib/current-user";

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balance = await getPointsBalance(userId);
  const history = await db
    .select()
    .from(pointsLedger)
    .where(eq(pointsLedger.userId, userId))
    .orderBy(desc(pointsLedger.createdAt))
    .limit(25);
  const redemptionHistory = await db
    .select()
    .from(redemptions)
    .where(eq(redemptions.userId, userId))
    .orderBy(desc(redemptions.createdAt))
    .limit(25);

  return NextResponse.json({
    balance,
    history,
    redemptions: redemptionHistory,
    upiId: user?.upiId ?? null,
    isAdmin: user?.isAdmin ?? false,
  });
}
