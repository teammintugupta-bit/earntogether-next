import {
  mysqlTable,
  serial,
  varchar,
  int,
  text,
  timestamp,
  mysqlEnum,
  decimal,
  index,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

// ---------- Users ----------
export const users = mysqlTable(
  "users",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    // Phone + password is required for credentials signup; Google-signed-up
    // users have neither, so both are nullable (still unique when present).
    phone: varchar("phone", { length: 20 }).unique(),
    passwordHash: varchar("password_hash", { length: 255 }),
    email: varchar("email", { length: 190 }).unique(),
    referralCode: varchar("referral_code", { length: 16 }).notNull().unique(),
    referredBy: int("referred_by"),
    upiId: varchar("upi_id", { length: 80 }),
    isAdmin: int("is_admin").default(0).notNull(), // 0/1 — stored as int for broad MySQL/TiDB compatibility
    currentStreak: int("current_streak").default(0).notNull(),
    longestStreak: int("longest_streak").default(0).notNull(),
    lastCheckinAt: timestamp("last_checkin_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    referredByIdx: index("referred_by_idx").on(table.referredBy),
  })
);

export const usersRelations = relations(users, ({ many }) => ({
  links: many(referralLinks),
  ledgerEntries: many(pointsLedger),
  redemptions: many(redemptions),
}));

// ---------- Daily check-ins ----------
export const checkins = mysqlTable(
  "checkins",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    day: varchar("day", { length: 10 }).notNull(), // YYYY-MM-DD
    pointsAwarded: int("points_awarded").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userDayIdx: index("checkin_user_day_idx").on(table.userId, table.day),
  })
);

export const checkinsRelations = relations(checkins, ({ one }) => ({
  user: one(users, { fields: [checkins.userId], references: [users.id] }),
}));

// ---------- Offers (partner programs people can refer) ----------
export const offers = mysqlTable("offers", {
  id: varchar("id", { length: 40 }).primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  description: text("description"),
  color: varchar("color", { length: 20 }),
  initials: varchar("initials", { length: 4 }),
  pointsPerConversion: int("points_per_conversion").notNull(),
  payoutLabel: varchar("payout_label", { length: 60 }),
  active: int("active").default(1).notNull(), // 0/1 — inactive offers are hidden from users but keep their history
  // Set for a real outside partner (e.g. an exchange's own referral link):
  // /r/[code] sends the visitor straight there instead of the simulated
  // /go demo page, and the visitor self-confirms completion on return.
  externalUrl: varchar("external_url", { length: 500 }),
  // The offer's own uploaded logo: either a data: URI (uploaded file,
  // stored inline — there's no blob storage wired up) or an https:// image
  // link the admin pasted in. Falls back to the color+initials badge when
  // unset. This is the admin's own upload/choice for an offer they manage,
  // not something Claude sources on its own.
  logoUrl: text("logo_url"),
});

export const offersRelations = relations(offers, ({ many }) => ({
  links: many(referralLinks),
}));

// ---------- Referral links: one per (user, offer) ----------
export const referralLinks = mysqlTable(
  "referral_links",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    offerId: varchar("offer_id", { length: 40 }).notNull(),
    code: varchar("code", { length: 32 }).notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("user_idx").on(table.userId),
    offerIdx: index("offer_idx").on(table.offerId),
  })
);

export const referralLinksRelations = relations(referralLinks, ({ one, many }) => ({
  user: one(users, { fields: [referralLinks.userId], references: [users.id] }),
  offer: one(offers, { fields: [referralLinks.offerId], references: [offers.id] }),
  clicks: many(clicks),
  conversions: many(conversions),
}));

// ---------- Clicks: every time someone opens a referral link ----------
export const clicks = mysqlTable(
  "clicks",
  {
    id: int("id").autoincrement().primaryKey(),
    linkId: int("link_id").notNull(),
    ip: varchar("ip", { length: 64 }),
    userAgent: varchar("user_agent", { length: 255 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    linkIdx: index("link_idx").on(table.linkId),
  })
);

export const clicksRelations = relations(clicks, ({ one }) => ({
  link: one(referralLinks, { fields: [clicks.linkId], references: [referralLinks.id] }),
}));

// ---------- Conversions: a click that turned into a real signup ----------
export const conversions = mysqlTable(
  "conversions",
  {
    id: int("id").autoincrement().primaryKey(),
    linkId: int("link_id").notNull(),
    pointsAwarded: int("points_awarded").notNull(),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    linkIdx: index("conv_link_idx").on(table.linkId),
  })
);

export const conversionsRelations = relations(conversions, ({ one }) => ({
  link: one(referralLinks, { fields: [conversions.linkId], references: [referralLinks.id] }),
}));

// ---------- Points ledger: append-only log of every points change ----------
export const pointsLedger = mysqlTable(
  "points_ledger",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    change: int("change").notNull(), // positive = earned, negative = redeemed
    reason: varchar("reason", { length: 160 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("ledger_user_idx").on(table.userId),
  })
);

export const pointsLedgerRelations = relations(pointsLedger, ({ one }) => ({
  user: one(users, { fields: [pointsLedger.userId], references: [users.id] }),
}));

// ---------- Redemptions ----------
export const redemptions = mysqlTable(
  "redemptions",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    points: int("points").notNull(),
    inrAmount: decimal("inr_amount", { precision: 10, scale: 2 }).notNull(),
    status: mysqlEnum("status", ["processed", "pending", "failed"]).default("processed").notNull(),
    upiId: varchar("upi_id", { length: 80 }),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    userIdx: index("redeem_user_idx").on(table.userId),
  })
);

export const redemptionsRelations = relations(redemptions, ({ one }) => ({
  user: one(users, { fields: [redemptions.userId], references: [users.id] }),
}));

// ---------- Settings: simple key/value store for admin-tunable values ----------
export const settings = mysqlTable("settings", {
  key: varchar("key", { length: 60 }).primaryKey(),
  value: varchar("value", { length: 255 }).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

// ---------- Password reset requests: self-serve request, admin-resolved ----------
// No SMS/email sending is wired up yet, so a user "requests" a reset here and
// an admin generates + relays a temporary password from /admin/access.
export const passwordResetRequests = mysqlTable(
  "password_reset_requests",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id").notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    status: mysqlEnum("status", ["pending", "resolved"]).default("pending").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at"),
  },
  (table) => ({
    userIdx: index("reset_user_idx").on(table.userId),
  })
);

// ---------- Phone OTPs: infrastructure for signup verification ----------
// Off by default (see settings.require_signup_otp). The `sendSms` function in
// src/lib/sms.ts is a stub until a real SMS provider is configured, so turning
// this on without one would lock real users out of signup.
export const phoneOtps = mysqlTable(
  "phone_otps",
  {
    id: int("id").autoincrement().primaryKey(),
    phone: varchar("phone", { length: 20 }).notNull(),
    code: varchar("code", { length: 6 }).notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    verified: int("verified").default(0).notNull(),
    attempts: int("attempts").default(0).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    phoneIdx: index("otp_phone_idx").on(table.phone),
  })
);

// ---------- Login attempts: DB-backed so lockouts survive across serverless instances ----------
export const loginAttempts = mysqlTable(
  "login_attempts",
  {
    id: int("id").autoincrement().primaryKey(),
    phone: varchar("phone", { length: 20 }).notNull(),
    success: int("success").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    phoneIdx: index("login_attempt_phone_idx").on(table.phone),
  })
);
