import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const rows = await db.select().from(offers);
  return NextResponse.json({ offers: rows });
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function POST(req: NextRequest) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const category = String(body?.category ?? "").trim();
  const pointsPerConversion = Number(body?.pointsPerConversion);
  const payoutLabel = body?.payoutLabel ? String(body.payoutLabel).trim() : null;
  const description = body?.description ? String(body.description).trim() : null;
  const color = body?.color ? String(body.color).trim() : null;
  const externalUrl = body?.externalUrl ? String(body.externalUrl).trim() : null;
  const logoUrl = body?.logoUrl ? String(body.logoUrl).trim() : null;

  if (externalUrl) {
    try {
      const u = new URL(externalUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("bad protocol");
    } catch {
      return NextResponse.json({ error: "External URL must be a valid http(s) link" }, { status: 400 });
    }
  }

  if (logoUrl) {
    const isDataImage = /^data:image\/(png|jpe?g|webp|svg\+xml|gif);base64,/.test(logoUrl);
    const isHttpImage = /^https?:\/\//.test(logoUrl);
    if (!isDataImage && !isHttpImage) {
      return NextResponse.json({ error: "Logo must be an uploaded image or an http(s) link" }, { status: 400 });
    }
    if (logoUrl.length > 400_000) {
      return NextResponse.json({ error: "Logo image is too large — use a smaller image (under ~300KB)" }, { status: 400 });
    }
  }

  if (!name || name.length < 2) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  if (!category) return NextResponse.json({ error: "Category is required" }, { status: 400 });
  if (!Number.isFinite(pointsPerConversion) || pointsPerConversion < 0) {
    return NextResponse.json({ error: "Points per conversion must be a non-negative number" }, { status: 400 });
  }

  try {
    const baseId = slugify(name) || "offer";
    let id = baseId;
    let suffix = 1;
    while ((await db.select({ id: offers.id }).from(offers).where(eq(offers.id, id)).limit(1)).length > 0) {
      id = `${baseId}-${++suffix}`;
    }

    const initials = name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("");

    await db.insert(offers).values({
      id,
      name,
      category,
      description,
      color,
      initials,
      pointsPerConversion: Math.round(pointsPerConversion),
      payoutLabel,
      active: 1,
      externalUrl,
      logoUrl,
    });

    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("Failed to create offer", err);
    return NextResponse.json({ error: "Could not save offer — check the server logs" }, { status: 500 });
  }
}
