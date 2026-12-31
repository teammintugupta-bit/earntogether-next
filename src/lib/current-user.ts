import { auth } from "@/auth";
import { db } from "@/db";
import { pointsLedger, users } from "@/db/schema";
import { eq, sum } from "drizzle-orm";

export async function requireUserId(): Promise<number | null> {
  const session = await auth();
  const id = (session?.user as { id?: string } | undefined)?.id;
  return id ? Number(id) : null;
}

export async function requireAdminId(): Promise<number | null> {
  const userId = await requireUserId();
  if (!userId) return null;
  const [user] = await db.select({ isAdmin: users.isAdmin }).from(users).where(eq(users.id, userId)).limit(1);
  return user?.isAdmin ? userId : null;
}

export async function getPointsBalance(userId: number): Promise<number> {
  const [row] = await db
    .select({ total: sum(pointsLedger.change) })
    .from(pointsLedger)
    .where(eq(pointsLedger.userId, userId));
  return Number(row?.total ?? 0);
}
