import { NextResponse } from "next/server";
import { db } from "@/db";
import { redemptions, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const rows = await db
    .select({
      id: redemptions.id,
      userId: redemptions.userId,
      userName: users.name,
      userPhone: users.phone,
      userEmail: users.email,
      points: redemptions.points,
      inrAmount: redemptions.inrAmount,
      status: redemptions.status,
      upiId: redemptions.upiId,
      paidAt: redemptions.paidAt,
      createdAt: redemptions.createdAt,
    })
    .from(redemptions)
    .innerJoin(users, eq(redemptions.userId, users.id))
    .orderBy(desc(redemptions.createdAt))
    .limit(200);

  return NextResponse.json({ redemptions: rows });
}
