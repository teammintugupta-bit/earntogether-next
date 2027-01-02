import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => null);

  const pointsPerConversion = Number(body?.pointsPerConversion);
  if (!Number.isFinite(pointsPerConversion) || pointsPerConversion < 0) {
    return NextResponse.json({ error: "Points per conversion must be a non-negative number" }, { status: 400 });
  }

  const [offer] = await db.select().from(offers).where(eq(offers.id, id)).limit(1);
  if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

  await db.update(offers).set({ pointsPerConversion: Math.round(pointsPerConversion) }).where(eq(offers.id, id));
  return NextResponse.json({ ok: true });
}
