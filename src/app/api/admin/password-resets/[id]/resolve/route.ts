import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { db } from "@/db";
import { passwordResetRequests, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminId } from "@/lib/current-user";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const { id } = await params;
  const [request] = await db.select().from(passwordResetRequests).where(eq(passwordResetRequests.id, Number(id))).limit(1);
  if (!request) return NextResponse.json({ error: "Request not found" }, { status: 404 });
  if (request.status === "resolved") {
    return NextResponse.json({ error: "Already resolved" }, { status: 409 });
  }

  // A short, readable temporary password — the admin relays this to the
  // user directly (call/WhatsApp), and they should change it after logging in.
  const tempPassword = crypto.randomBytes(5).toString("base64url").slice(0, 8);
  const passwordHash = await bcrypt.hash(tempPassword, 10);

  await db.update(users).set({ passwordHash }).where(eq(users.id, request.userId));
  await db
    .update(passwordResetRequests)
    .set({ status: "resolved", resolvedAt: new Date() })
    .where(eq(passwordResetRequests.id, request.id));

  return NextResponse.json({ ok: true, tempPassword });
}
