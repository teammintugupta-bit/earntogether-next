import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, pointsLedger } from "@/db/schema";
import { eq, sum, gt, desc } from "drizzle-orm";

function maskName(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "Earner";
  if (first.length <= 2) return `${first}***`;
  return `${first.slice(0, 2)}${"*".repeat(Math.max(2, first.length - 2))}`;
}

export async function GET() {
  const rows = await db
    .select({ userId: pointsLedger.userId, total: sum(pointsLedger.change), name: users.name })
    .from(pointsLedger)
    .innerJoin(users, eq(pointsLedger.userId, users.id))
    .where(gt(pointsLedger.change, 0))
    .groupBy(pointsLedger.userId, users.name)
    .orderBy(desc(sum(pointsLedger.change)))
    .limit(20);

  const leaderboard = rows.map((r, i) => ({
    rank: i + 1,
    name: maskName(r.name),
    points: Number(r.total ?? 0),
  }));

  return NextResponse.json({ leaderboard });
}
