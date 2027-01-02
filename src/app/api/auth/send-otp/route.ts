import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { phoneOtps } from "@/db/schema";
import { eq, and, gt } from "drizzle-orm";
import { generateOtp, OTP_TTL_MS } from "@/lib/otp";
import { sendSms } from "@/lib/sms";

const RESEND_COOLDOWN_MS = 30_000;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const phone = String(body?.phone ?? "").trim();
  if (!phone) return NextResponse.json({ error: "Phone number is required" }, { status: 400 });

  const [recent] = await db
    .select({ createdAt: phoneOtps.createdAt })
    .from(phoneOtps)
    .where(and(eq(phoneOtps.phone, phone), gt(phoneOtps.createdAt, new Date(Date.now() - RESEND_COOLDOWN_MS))))
    .limit(1);
  if (recent) {
    return NextResponse.json({ error: "Wait a bit before requesting another code" }, { status: 429 });
  }

  const code = generateOtp();
  await db.insert(phoneOtps).values({ phone, code, expiresAt: new Date(Date.now() + OTP_TTL_MS) });
  const result = await sendSms(phone, `Your EarnTogether verification code is ${code}. It expires in 5 minutes.`);

  // Only ever surfaced when there's no real SMS provider configured, so the
  // flow stays testable end-to-end without one. A real provider (simulated:
  // false) never has its code echoed back here.
  return NextResponse.json({ ok: true, devCode: result.simulated ? code : undefined });
}
