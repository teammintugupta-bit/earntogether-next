import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { z } from "zod";
import { db } from "@/db";
import { users, pointsLedger, phoneOtps } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getSettingNumber, getSettingBoolean } from "@/lib/settings";
import { isOtpExpired } from "@/lib/otp";

const schema = z.object({
  name: z.string().trim().min(2, "Name is too short"),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9]{10,14}$/, "Enter a valid phone number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  ref: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
  const { name, phone, password, ref } = parsed.data;

  const [existing] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (existing) {
    return NextResponse.json({ error: "An account with this phone number already exists" }, { status: 409 });
  }

  if (await getSettingBoolean("require_signup_otp")) {
    const [otp] = await db
      .select()
      .from(phoneOtps)
      .where(and(eq(phoneOtps.phone, phone), eq(phoneOtps.verified, 1)))
      .orderBy(desc(phoneOtps.createdAt))
      .limit(1);
    if (!otp || isOtpExpired(otp.expiresAt)) {
      return NextResponse.json({ error: "Verify your phone number first" }, { status: 400 });
    }
    // Consume it so the same verified code can't be replayed for another signup.
    await db.update(phoneOtps).set({ verified: 0 }).where(eq(phoneOtps.id, otp.id));
  }

  let referrer: { id: number } | null = null;
  if (ref) {
    const [found] = await db.select({ id: users.id }).from(users).where(eq(users.referralCode, ref)).limit(1);
    if (found) referrer = found;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const referralCode = nanoid(8).toLowerCase();

  const [inserted] = await db.insert(users).values({
    name,
    phone,
    passwordHash,
    referralCode,
    referredBy: referrer?.id ?? null,
  });

  const newUserId = inserted.insertId;

  // Welcome bonus for the new user
  const signupBonus = await getSettingNumber("signup_bonus");
  await db.insert(pointsLedger).values({
    userId: newUserId,
    change: signupBonus,
    reason: "Welcome bonus",
  });

  // Reward the person who invited them, if any
  if (referrer) {
    const referrerBonus = await getSettingNumber("referrer_bonus");
    await db.insert(pointsLedger).values({
      userId: referrer.id,
      change: referrerBonus,
      reason: `Invited ${name} to EarnTogether`,
    });
  }

  return NextResponse.json({ ok: true });
}
