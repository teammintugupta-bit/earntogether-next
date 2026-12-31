import { connection } from "next/server";
import { db } from "@/db";
import { users, conversions, pointsLedger } from "@/db/schema";
import { count, sum, gt } from "drizzle-orm";
import HeroStats from "@/components/hero-stats";

async function getPlatformStats() {
  // Mysql2/Drizzle call Date.now() internally for connection tracing, which
  // Next.js 16's Cache Components treats as disallowed sync IO during
  // prerendering. connection() tells Next to skip prerendering this part and
  // just run it per-request instead (this data is live from the DB anyway).
  await connection();
  const [[userCount], [conversionCount], [pointsAwarded]] = await Promise.all([
    db.select({ total: count() }).from(users),
    db.select({ total: count() }).from(conversions),
    db.select({ total: sum(pointsLedger.change) }).from(pointsLedger).where(gt(pointsLedger.change, 0)),
  ]);
  return {
    users: Number(userCount?.total ?? 0),
    conversions: Number(conversionCount?.total ?? 0),
    pointsAwarded: Number(pointsAwarded?.total ?? 0),
  };
}

export default async function LiveHeroStats() {
  const stats = await getPlatformStats();
  return <HeroStats stats={stats} />;
}

export async function LiveStatsBanner() {
  const stats = await getPlatformStats();
  return (
    <div className="mt-10 rounded-2xl bg-[#e2e8d2] px-5 py-4 text-sm text-[#1f4035]">
      Platform totals above are read live from the database — {stats.users} people signed up,{" "}
      {stats.conversions} tracked referrals, {stats.pointsAwarded} points awarded so far. Partner offers in this
      build are illustrative; wire in a real affiliate partner&apos;s webhook to the <code>/api/convert/[code]</code>{" "}
      route to go live.
    </div>
  );
}
