import { NextResponse } from "next/server";
import { db } from "@/db";
import { offers } from "@/db/schema";

export async function GET() {
  const rows = await db.select().from(offers);
  return NextResponse.json({ offers: rows });
}
