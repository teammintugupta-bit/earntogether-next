import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { phoneOtps } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { isOtpExpired, OTP_MAX_ATTEMPTS } from "@/lib/otp";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const phone = String(body?.phone ?? "").trim();
  const code = String(body?.code ?? "").trim();
  if (!phone || !code) return NextResponse.json({ error: "Phone and code are required" }, { status: 400 });

  const [otp] = await db
    .select()
    .from(phoneOtps)
    .where(and(eq(phoneOtps.phone, phone), eq(phoneOtps.verified, 0)))
    .orderBy(desc(phoneOtps.createdAt))
    .limit(1);

  if (!otp) return NextResponse.json({ error: "Request a new code first" }, { status: 400 });
  if (isOtpExpired(otp.expiresAt)) return NextResponse.json({ error: "Code expired — request a new one" }, { status: 400 });
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return NextResponse.json({ error: "Too many attempts — request a new code" }, { status: 429 });
  }

  if (otp.code !== code) {
    await db.update(phoneOtps).set({ attempts: otp.attempts + 1 }).where(eq(phoneOtps.id, otp.id));
    return NextResponse.json({ error: "Incorrect code" }, { status: 400 });
  }

  await db.update(phoneOtps).set({ verified: 1 }).where(eq(phoneOtps.id, otp.id));
  return NextResponse.json({ ok: true });
}
