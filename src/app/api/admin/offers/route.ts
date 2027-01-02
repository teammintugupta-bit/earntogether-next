import { NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { requireAdminId } from "@/lib/current-user";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const rows = await db.select().from(offers);
  return NextResponse.json({ offers: rows });
}
