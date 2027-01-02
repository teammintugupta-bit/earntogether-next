import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/db";
import { users, pointsLedger } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getSettingNumber } from "@/lib/settings";

// Google sign-in has no form step where a referral code can be entered, so
// a referral link to /signup passes it through as ?ref=, GoogleButton carries
// it into this callback URL, and we attribute it here right after the OAuth
// session is established — but only for an account that was just created via
// this exact flow (no referrer yet, created moments ago), so visiting an old
// referral link later never backdates an existing account's referral.
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref");
  const dest = req.nextUrl.searchParams.get("dest") || "/dashboard";
  const destUrl = new URL(dest, req.url);

  const session = await auth();
  const userId = Number((session?.user as { id?: string } | undefined)?.id);
  if (!ref || !userId) return NextResponse.redirect(destUrl);

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user || user.referredBy) return NextResponse.redirect(destUrl);

  const justCreated = Date.now() - user.createdAt.getTime() < 10 * 60 * 1000;
  if (!justCreated) return NextResponse.redirect(destUrl);

  const [referrer] = await db.select({ id: users.id }).from(users).where(eq(users.referralCode, ref)).limit(1);
  if (!referrer || referrer.id === userId) return NextResponse.redirect(destUrl);

  await db.update(users).set({ referredBy: referrer.id }).where(eq(users.id, userId));
  const referrerBonus = await getSettingNumber("referrer_bonus");
  await db.insert(pointsLedger).values({
    userId: referrer.id,
    change: referrerBonus,
    reason: `Invited ${user.name} to EarnTogether`,
  });

  return NextResponse.redirect(destUrl);
}
