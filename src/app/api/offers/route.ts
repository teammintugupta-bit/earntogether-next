import { NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  const rows = await db.select().from(offers).where(eq(offers.active, 1));
  return NextResponse.json({ offers: rows });
}
