import { NextRequest, NextResponse } from "next/server";
import { requireAdminId } from "@/lib/current-user";
import { getAllSettings, setSetting, SETTINGS_DEFAULTS, type SettingKey } from "@/lib/settings";

export async function GET() {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const values = await getAllSettings();
  return NextResponse.json({ values });
}

export async function PATCH(req: NextRequest) {
  const adminId = await requireAdminId();
  if (!adminId) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const updates = body?.values;
  if (!updates || typeof updates !== "object") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  for (const key of Object.keys(SETTINGS_DEFAULTS) as SettingKey[]) {
    if (key in updates) {
      const raw = updates[key];
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) {
        return NextResponse.json({ error: `${key.replace(/_/g, " ")} must be a non-negative number` }, { status: 400 });
      }
      await setSetting(key, String(Math.round(n)));
    }
  }

  return NextResponse.json({ ok: true });
}
