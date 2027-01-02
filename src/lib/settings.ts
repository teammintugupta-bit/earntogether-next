import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq } from "drizzle-orm";

// Defaults used whenever a key hasn't been saved to the DB yet, so the
// site works correctly even before an admin opens the settings page.
export const SETTINGS_DEFAULTS = {
  signup_bonus: "20",
  referrer_bonus: "50",
  // Off by default: no real SMS provider is wired up yet (see src/lib/sms.ts),
  // so turning this on before configuring one would lock real users out of
  // signup. Flip it on from /admin/settings once SMS_PROVIDER_API_KEY works.
  require_signup_otp: "false",
} as const;

export const NUMERIC_SETTING_KEYS = ["signup_bonus", "referrer_bonus"] as const;
export const BOOLEAN_SETTING_KEYS = ["require_signup_otp"] as const;

export type SettingKey = keyof typeof SETTINGS_DEFAULTS;

export async function getSetting(key: SettingKey): Promise<string> {
  const [row] = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? SETTINGS_DEFAULTS[key];
}

export async function getSettingNumber(key: SettingKey): Promise<number> {
  const value = await getSetting(key);
  const n = Number(value);
  return Number.isFinite(n) ? n : Number(SETTINGS_DEFAULTS[key]);
}

export async function getSettingBoolean(key: SettingKey): Promise<boolean> {
  return (await getSetting(key)) === "true";
}

export async function getAllSettings(): Promise<Record<SettingKey, string>> {
  const rows = await db.select().from(settings);
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const result = {} as Record<SettingKey, string>;
  for (const key of Object.keys(SETTINGS_DEFAULTS) as SettingKey[]) {
    result[key] = map.get(key) ?? SETTINGS_DEFAULTS[key];
  }
  return result;
}

export async function setSetting(key: SettingKey, value: string): Promise<void> {
  await db
    .insert(settings)
    .values({ key, value })
    .onDuplicateKeyUpdate({ set: { value } });
}
