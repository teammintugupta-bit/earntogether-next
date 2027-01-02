import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, pointsLedger } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const { id } = await params;
  const userId = Number(id);
  if (!userId) return NextResponse.json({ error: "Invalid user id" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const action = body?.action;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (action === "toggle-admin") {
    await db.update(users).set({ isAdmin: user.isAdmin ? 0 : 1 }).where(eq(users.id, userId));
    return NextResponse.json({ ok: true, isAdmin: !user.isAdmin });
  }

  if (action === "adjust-points") {
    const amount = Number(body?.amount);
    const reason = String(body?.reason ?? "").trim();
    if (!amount || !Number.isFinite(amount)) {
      return NextResponse.json({ error: "Enter a non-zero amount" }, { status: 400 });
    }
    if (!reason) {
      return NextResponse.json({ error: "Enter a reason for the adjustment" }, { status: 400 });
    }
    await db.insert(pointsLedger).values({
      userId,
      change: Math.round(amount),
      reason: `Admin adjustment: ${reason}`,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
