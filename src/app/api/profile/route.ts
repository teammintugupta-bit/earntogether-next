import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, count } from "drizzle-orm";
import { requireUserId } from "@/lib/current-user";

const upiSchema = z.object({
  upiId: z
    .string()
    .trim()
    .regex(/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/, "Enter a valid UPI ID, e.g. yourname@okaxis"),
});

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [{ total: invitesTotal } = { total: 0 }] = await db
    .select({ total: count() })
    .from(users)
    .where(eq(users.referredBy, userId));

  return NextResponse.json({
    name: user.name,
    phone: user.phone,
    referralCode: user.referralCode,
    upiId: user.upiId,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    invitesCount: Number(invitesTotal ?? 0),
  });
}

export async function PATCH(req: NextRequest) {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = upiSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid UPI ID" }, { status: 400 });
  }

  await db.update(users).set({ upiId: parsed.data.upiId }).where(eq(users.id, userId));
  return NextResponse.json({ ok: true });
}
