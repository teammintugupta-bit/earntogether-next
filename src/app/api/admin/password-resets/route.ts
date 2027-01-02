import { NextResponse } from "next/server";
import { db } from "@/db";
import { passwordResetRequests, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const rows = await db
    .select({
      id: passwordResetRequests.id,
      userId: passwordResetRequests.userId,
      userName: users.name,
      phone: passwordResetRequests.phone,
      status: passwordResetRequests.status,
      createdAt: passwordResetRequests.createdAt,
    })
    .from(passwordResetRequests)
    .innerJoin(users, eq(passwordResetRequests.userId, users.id))
    .where(eq(passwordResetRequests.status, "pending"))
    .orderBy(desc(passwordResetRequests.createdAt))
    .limit(100);

  return NextResponse.json({ requests: rows });
}
