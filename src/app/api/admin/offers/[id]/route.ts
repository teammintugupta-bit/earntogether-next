import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const { id } = await params;
  const body = await req.json().catch(() => null);

  const [offer] = await db.select().from(offers).where(eq(offers.id, id)).limit(1);
  if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

  const updates: { pointsPerConversion?: number; active?: number; logoUrl?: string | null } = {};

  if (body?.pointsPerConversion !== undefined) {
    const pointsPerConversion = Number(body.pointsPerConversion);
    if (!Number.isFinite(pointsPerConversion) || pointsPerConversion < 0) {
      return NextResponse.json({ error: "Points per conversion must be a non-negative number" }, { status: 400 });
    }
    updates.pointsPerConversion = Math.round(pointsPerConversion);
  }

  if (body?.active !== undefined) {
    updates.active = body.active ? 1 : 0;
  }

  if (body?.logoUrl !== undefined) {
    const logoUrl = body.logoUrl ? String(body.logoUrl).trim() : null;
    if (logoUrl) {
      const isDataImage = /^data:image\/(png|jpe?g|webp|svg\+xml|gif);base64,/.test(logoUrl);
      const isHttpImage = /^https?:\/\//.test(logoUrl);
      if (!isDataImage && !isHttpImage) {
        return NextResponse.json({ error: "Logo must be an uploaded image or an http(s) link" }, { status: 400 });
      }
      if (logoUrl.length > 400_000) {
        return NextResponse.json(
          { error: "Logo image is too large — use a smaller image (under ~300KB)" },
          { status: 400 }
        );
      }
    }
    updates.logoUrl = logoUrl;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    await db.update(offers).set(updates).where(eq(offers.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to update offer", err);
    return NextResponse.json({ error: "Could not save changes — check the server logs" }, { status: 500 });
  }
}

// Soft-delete: inactive offers are hidden from users (no new referral links
// for them) but keep their history — past conversions/links stay intact.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const { id } = await params;
  const [offer] = await db.select().from(offers).where(eq(offers.id, id)).limit(1);
  if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });

  try {
    await db.update(offers).set({ active: 0 }).where(eq(offers.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to deactivate offer", err);
    return NextResponse.json({ error: "Could not save changes — check the server logs" }, { status: 500 });
  }
}
