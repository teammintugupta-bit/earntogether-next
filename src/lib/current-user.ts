import { auth } from "@/auth";
import { db } from "@/db";
import { pointsLedger } from "@/db/schema";
import { eq, sum } from "drizzle-orm";

export async function requireUserId(): Promise<number | null> {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  return id ? Number(id) : null;
}

export async function getPointsBalance(userId: number): Promise<number> {
  const [row] = await db
    .select({ total: sum(pointsLedger.change) })
    .from(pointsLedger)
    .where(eq(pointsLedger.userId, userId));
  return Number(row?.total ?? 0);
}
