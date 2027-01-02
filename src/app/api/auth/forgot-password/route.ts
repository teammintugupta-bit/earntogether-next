import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { users, passwordResetRequests } from "@/db/schema";
import { eq, and } from "drizzle-orm";

// No SMS/email is wired up yet, so this can't verify the requester owns the
// phone number — it just queues a request for an admin to resolve manually
// (see /admin/access). Always returns a generic message so this endpoint
// can't be used to probe which phone numbers have accounts.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const phone = String(body?.phone ?? "").trim();

  if (phone) {
    const [user] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    if (user) {
      const [existingPending] = await db
        .select({ id: passwordResetRequests.id })
        .from(passwordResetRequests)
        .where(and(eq(passwordResetRequests.userId, user.id), eq(passwordResetRequests.status, "pending")))
        .limit(1);
      if (!existingPending) {
        await db.insert(passwordResetRequests).values({ userId: user.id, phone });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
