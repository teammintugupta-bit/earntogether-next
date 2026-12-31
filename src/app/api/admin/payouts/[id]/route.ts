import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { redemptions, pointsLedger } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

const schema = z.object({ action: z.enum(["mark-paid", "mark-failed"]) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const { id } = await params;
  const redemptionId = Number(id);
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  const [redemption] = await db.select().from(redemptions).where(eq(redemptions.id, redemptionId)).limit(1);
  if (!redemption) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (redemption.status !== "pending") {
    return NextResponse.json({ error: "This redemption has already been resolved" }, { status: 409 });
  }

  if (parsed.data.action === "mark-paid") {
    await db
      .update(redemptions)
      .set({ status: "processed", paidAt: new Date() })
      .where(eq(redemptions.id, redemptionId));
  } else {
    // Refund the points back to the user since the payout failed/was rejected.
    await db.update(redemptions).set({ status: "failed" }).where(eq(redemptions.id, redemptionId));
    await db.insert(pointsLedger).values({
      userId: redemption.userId,
      change: redemption.points,
      reason: `Refund for failed redemption #${redemption.id}`,
    });
  }

  return NextResponse.json({ ok: true });
}
