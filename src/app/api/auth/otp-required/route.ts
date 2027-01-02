import { NextResponse } from "next/server";
import { getSettingBoolean } from "@/lib/settings";

export async function GET() {
  const required = await getSettingBoolean("require_signup_otp");
  return NextResponse.json({ required });
}
