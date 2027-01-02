"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import AdminTabs from "@/components/admin-tabs";

type Stats = {
  totalUsers: number;
  newUsers7d: number;
  newUsers30d: number;
  totalClicks: number;
  totalConversions: number;
  conversionRate: number;
  pointsIssued: number;
  pendingPayouts: { count: number; inr: number };
  processedInr: number;
  topOffers: { offerId: string; offerName: string; conversionsCount: number; pointsAwarded: number }[];
};

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5 shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
      <div className="text-xs font-bold tracking-wide text-[#55614f] uppercase">{label}</div>
      <div className="mt-1.5 font-mono text-2xl font-bold text-[#15281f]" style={{ fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-[#55614f]">{sub}</div>}
    </div>
  );
}

export default function AdminOverviewPage() {
  const { status } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/admin/stats")
      .then((r) => {
        if (r.status === 403) {
          setForbidden(true);
          return null;
        }
        return r.json();
      })
      .then((d) => d && setStats(d))
      .catch(() => {});
  }, [status]);

  if (status === "loading") return null;

  if (status !== "authenticated" || forbidden) {
    return (
      <div className="mx-auto max-w-[420px] px-5 py-14 text-center text-sm text-[#55614f]">
        You don&apos;t have access to this page.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <AdminTabs />
      <h2 className="mb-1 text-xl font-bold">Overview</h2>
      <p className="mb-6 text-[13px] text-[#55614f]">Platform totals at a glance.</p>

      {!stats ? (
        <div className="py-8 text-center text-[#55614f]">Loading…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <StatCard label="Total users" value={stats.totalUsers.toLocaleString("en-IN")} sub={`+${stats.newUsers7d} in 7d · +${stats.newUsers30d} in 30d`} />
            <StatCard label="Points issued" value={stats.pointsIssued.toLocaleString("en-IN")} />
            <StatCard label="Clicks" value={stats.totalClicks.toLocaleString("en-IN")} />
            <StatCard label="Conversions" value={stats.totalConversions.toLocaleString("en-IN")} sub={`${stats.conversionRate.toFixed(1)}% conversion rate`} />
            <StatCard label="Pending payouts" value={`₹${stats.pendingPayouts.inr.toLocaleString("en-IN")}`} sub={`${stats.pendingPayouts.count} request(s)`} />
            <StatCard label="Paid out so far" value={`₹${stats.processedInr.toLocaleString("en-IN")}`} />
          </div>

          <h3 className="mt-8 mb-3 font-bold text-[#15281f]">Top offers by conversions</h3>
          <div className="overflow-hidden rounded-sm border border-[#15281f]/15 bg-[#fffbf1]">
            {stats.topOffers.length === 0 ? (
              <div className="px-4 py-8 text-center text-[#55614f]">No conversions yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#15281f]/15 bg-[#f7f0dd] text-left text-xs font-bold tracking-wide text-[#55614f] uppercase">
                    <th className="px-4 py-3">Offer</th>
                    <th className="px-4 py-3">Conversions</th>
                    <th className="px-4 py-3">Points awarded</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.topOffers.map((o) => (
                    <tr key={o.offerId} className="border-b border-[#15281f]/10 last:border-none">
                      <td className="px-4 py-3 font-semibold">{o.offerName}</td>
                      <td className="px-4 py-3 font-mono" style={{ fontVariantNumeric: "tabular-nums" }}>
                        {o.conversionsCount}
                      </td>
                      <td className="px-4 py-3 font-mono" style={{ fontVariantNumeric: "tabular-nums" }}>
                        {o.pointsAwarded}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
