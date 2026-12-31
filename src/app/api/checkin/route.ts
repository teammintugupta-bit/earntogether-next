import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, checkins, pointsLedger } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUserId } from "@/lib/current-user";

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

const BASE_POINTS = 10;
const STREAK_BONUS_PER_DAY = 2;
const MAX_STREAK_BONUS_DAYS = 7;

export async function GET() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const today = dayKey(new Date());
  const checkedInToday = user.lastCheckinAt ? dayKey(new Date(user.lastCheckinAt)) === today : false;

  return NextResponse.json({
    checkedInToday,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
  });
}

export async function POST() {
  const userId = await requireUserId();
  if (!userId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const now = new Date();
  const today = dayKey(now);
  const lastDay = user.lastCheckinAt ? dayKey(new Date(user.lastCheckinAt)) : null;

  if (lastDay === today) {
    return NextResponse.json({ error: "Already checked in today" }, { status: 409 });
  }

  const yesterday = dayKey(new Date(now.getTime() - 24 * 60 * 60 * 1000));
  const continuingStreak = lastDay === yesterday;
  const newStreak = continuingStreak ? user.currentStreak + 1 : 1;
  const longestStreak = Math.max(user.longestStreak, newStreak);

  const bonusDays = Math.min(newStreak, MAX_STREAK_BONUS_DAYS);
  const pointsAwarded = BASE_POINTS + bonusDays * STREAK_BONUS_PER_DAY;

  await db.insert(checkins).values({ userId, day: today, pointsAwarded });
  await db.insert(pointsLedger).values({
    userId,
    change: pointsAwarded,
    reason: `Daily check-in (streak: ${newStreak})`,
  });
  await db
    .update(users)
    .set({ currentStreak: newStreak, longestStreak, lastCheckinAt: now })
    .where(eq(users.id, userId));

  return NextResponse.json({ ok: true, pointsAwarded, currentStreak: newStreak, longestStreak });
}
