# EarnTogether — Refer & Earn

A full-stack refer-and-earn platform: people pick a partner offer, get a personal
tracked link, share it, and earn redeemable points every time someone signs up
through that link.

Built on:

| Area | Tech |
|---|---|
| Framework | Next.js 16, React 19, TypeScript |
| Styling / animation | Tailwind CSS 4, GSAP |
| Database | MySQL-compatible TiDB Cloud, via Drizzle ORM |
| Auth | NextAuth v5 (phone + password, hashed with bcrypt) |
| Hosting | Vercel + GitHub |
| Mobile | Installable PWA (manifest + service worker) |

Everything is tracked server-side and stored in the database — no browser
storage, no mock data in the UI. Clicks, conversions, points and redemptions
are all real rows in SQL tables.

## How it works

1. A user creates a profile (`/signup`) and logs in (`/login`).
2. On `/offers` they generate a unique link for any partner offer
   (`POST /api/links`), which creates a row in `referral_links` with a unique
   `code`.
3. Anyone who opens `https://yourapp.com/r/<code>` hits the public route
   `src/app/r/[code]/route.ts`, which logs a row in `clicks` (IP, user agent,
   timestamp) and redirects to a landing page.
4. In production, the partner (e.g. ShopKart) would call
   `POST /api/convert/<code>` from their own backend once the referred person
   actually signs up/purchases — this is a webhook endpoint. For this build,
   `/go` simulates that partner page so you can see the whole loop working;
   submitting its form calls that same endpoint.
5. Each conversion inserts a row in `conversions` and credits points to the
   referrer in the append-only `points_ledger` table.
6. `/wallet` reads the ledger (`SUM(change)`) for the balance and lets the
   user redeem points into INR tiers, which insert a `redemptions` row and a
   negative ledger entry.
7. The homepage reads live counts straight from the database (total users,
   total conversions, total points awarded) — nothing is hardcoded.

## Database schema

See `src/db/schema.ts` (Drizzle) — tables: `users`, `offers`,
`referral_links`, `clicks`, `conversions`, `points_ledger`, `redemptions`.

## Running locally

Requires Node 20+, npm, and a MySQL-compatible database (MariaDB/MySQL for
local dev, or TiDB Cloud directly if you prefer).

```bash
npm install

cp .env.example .env.local
# edit .env.local with your DB connection string and a random AUTH_SECRET
# (openssl rand -base64 32)

# Create the tables:
npx drizzle-kit push

# Seed the six demo partner offers:
npx tsx src/db/seed.ts

# Dev server:
npm run dev
# -> http://localhost:3000

# Or production build:
npm run build
npm start
```

This was built and tested end-to-end locally against MariaDB (same MySQL
wire protocol TiDB Cloud uses) — signup, login, link creation, click
tracking, conversion, wallet balance and redemption were all verified to
read/write real rows.

## Using real TiDB Cloud

1. Create a free Serverless cluster at https://tidbcloud.com.
2. Open the cluster → **Connect** → copy the host/port/user/password.
3. Set in `.env.local` (or your host's env vars):
   ```
   DATABASE_URL="mysql://<user>.<cluster-id>:<password>@gateway01.<region>.prod.aws.tidbcloud.com:4000/earntogether"
   DATABASE_SSL="true"
   ```
   (TiDB Cloud requires TLS — `DATABASE_SSL=true` turns that on in
   `src/db/index.ts`.)
4. Run `npx drizzle-kit push` and `npx tsx src/db/seed.ts` once against that
   cluster to create tables and seed offers.

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import the repo in Vercel.
3. Add the environment variables from `.env.example` (your real
   `DATABASE_URL`, `DATABASE_SSL=true`, `AUTH_SECRET`, and `NEXTAUTH_URL` set
   to your production URL) in Vercel's Project Settings → Environment
   Variables.
4. Deploy. Vercel builds with `npm run build` automatically.

## Making it a real business — what's still needed

This build makes the mechanics real (tracking, ledger, auth, persistence).
To go live as an actual product you still need:

- **Real partner integrations.** Each "offer" needs an actual affiliate
  agreement and a signed webhook from that partner calling
  `/api/convert/<code>` — right now that endpoint is open for the demo
  `/go` page to call directly; lock it down (e.g. a shared secret or HMAC
  signature check) once partners are real.
- **Real payouts.** `/api/redeem` currently just records a redemption; wire
  it to an actual UPI/bank payout provider (Razorpay Payouts, Cashfree, etc.).
- **Compliance.** In India, referral/cashback programs must stay clearly
  tied to real sales or signups and avoid any structure that pays people for
  recruiting more recruiters (which would cross into pyramid-scheme
  territory). Get this reviewed before taking real money.
- **Rate limiting / fraud checks** on clicks and conversions (e.g. same IP
  spamming signups).
- **Password reset / phone OTP verification** — currently plain
  password auth only.

## Project structure

```
src/
  app/
    page.tsx              Home (live DB stats)
    signup/ login/        Auth pages
    offers/                Browse offers, generate/copy links
    dashboard/              Per-user link stats
    wallet/                Points balance + redemption
    go/                    Simulated partner landing page
    r/[code]/route.ts      Public click-tracking redirect
    api/
      signup/route.ts       Create user (bcrypt hash)
      auth/[...nextauth]/   NextAuth v5 handlers
      offers/route.ts       List offers
      links/route.ts         Create/list referral links + stats
      wallet/route.ts        Balance + ledger history
      redeem/route.ts        Redeem points -> INR tier
      convert/[code]/route.ts  Partner conversion webhook (demo: public)
  db/
    schema.ts              Drizzle schema (7 tables)
    index.ts               DB connection (mysql2 pool)
    seed.ts                Seeds the 6 demo offers
  components/
    navbar.tsx, hero-stats.tsx, live-hero-stats.tsx, providers.tsx
public/
  manifest.json, sw.js, icons/   PWA installability
```
