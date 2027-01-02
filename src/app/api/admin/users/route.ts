import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, pointsLedger } from "@/db/schema";
import { sql, like, or, desc } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function GET(req: NextRequest) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? "1"));
  const pageSize = 25;

  const where = q
    ? or(like(users.name, `%${q}%`), like(users.phone, `%${q}%`), like(users.email, `%${q}%`), like(users.referralCode, `%${q}%`))
    : undefined;

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      phone: users.phone,
      email: users.email,
      referralCode: users.referralCode,
      isAdmin: users.isAdmin,
      currentStreak: users.currentStreak,
      createdAt: users.createdAt,
      balance: sql<number>`coalesce((select sum(${pointsLedger.change}) from ${pointsLedger} where ${pointsLedger.userId} = ${users.id}), 0)`,
    })
    .from(users)
    .where(where)
    .orderBy(desc(users.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const [{ count: total }] = await db.select({ count: sql<number>`count(*)` }).from(users).where(where);

  return NextResponse.json({
    users: rows.map((r) => ({ ...r, balance: Number(r.balance), isAdmin: Boolean(r.isAdmin) })),
    page,
    pageSize,
    total: Number(total),
  });
}
