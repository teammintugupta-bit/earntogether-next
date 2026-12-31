import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { referralLinks, clicks, offers } from "@/db/schema";
import { eq } from "drizzle-orm";

// Public endpoint — anyone who opens a shared referral link hits this.
// It logs the click (timestamp, IP, user agent) and redirects to a
// landing page that simulates the partner's own signup page.
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;

  const [link] = await db.select().from(referralLinks).where(eq(referralLinks.code, code)).limit(1);
  if (!link) {
    return NextResponse.redirect(new URL("/?error=invalid-link", req.url));
  }

  const [offer] = await db.select().from(offers).where(eq(offers.id, link.offerId)).limit(1);

  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? "unknown";
  const userAgent = req.headers.get("user-agent") ?? "unknown";

  await db.insert(clicks).values({ linkId: link.id, ip, userAgent });

  const landingUrl = new URL("/go", req.url);
  landingUrl.searchParams.set("code", code);
  landingUrl.searchParams.set("offer", offer?.name ?? link.offerId);
  return NextResponse.redirect(landingUrl);
}
