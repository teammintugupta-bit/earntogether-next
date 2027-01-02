"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import AdminTabs from "@/components/admin-tabs";

type SharedIp = {
  ip: string;
  distinctUsers: number;
  pointsTotal: number;
  lastSeen: string;
  users: { id: number; name: string; phone: string | null; email: string | null }[];
};

type RapidRedeemer = {
  id: number;
  name: string;
  phone: string | null;
  requestsIn24h: number;
  totalRequests: number;
  inrTotal: number;
};

export default function AdminFraudPage() {
  const { status } = useSession();
  const [sharedIpNetworks, setSharedIpNetworks] = useState<SharedIp[] | null>(null);
  const [rapidRedeemers, setRapidRedeemers] = useState<RapidRedeemer[] | null>(null);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/admin/fraud")
      .then((r) => {
        if (r.status === 403) {
          setForbidden(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (!d) return;
        setSharedIpNetworks(d.sharedIpNetworks);
        setRapidRedeemers(d.rapidRedeemers);
      })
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
      <h2 className="mb-1 text-xl font-bold">Fraud review</h2>
      <p className="mb-6 text-[13px] text-[#55614f]">
        These are signals worth a look, not proof — a shared wifi or a genuine rush of redemptions can look the same. Use judgment.
      </p>

      <h3 className="mb-3 font-bold text-[#15281f]">Shared-IP networks</h3>
      <p className="mb-3 text-xs text-[#55614f]">
        The same IP address converting through more than one person&apos;s referral link — a common sign of one person farming points
        across several accounts.
      </p>
      <div className="mb-8 overflow-hidden rounded-sm border border-[#15281f]/15 bg-[#fffbf1]">
        {!sharedIpNetworks ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Loading…</div>
        ) : sharedIpNetworks.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Nothing flagged — no IP has converted through multiple users.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#15281f]/15 bg-[#f7f0dd] text-left text-xs font-bold tracking-wide text-[#55614f] uppercase">
                <th className="px-4 py-3">IP</th>
                <th className="px-4 py-3">Users involved</th>
                <th className="px-4 py-3">Points via this IP</th>
                <th className="px-4 py-3">Last seen</th>
              </tr>
            </thead>
            <tbody>
              {sharedIpNetworks.map((n) => (
                <tr key={n.ip} className="border-b border-[#15281f]/10 align-top last:border-none">
                  <td className="px-4 py-3.5 font-mono text-xs">{n.ip}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col gap-0.5">
                      {n.users.map((u) => (
                        <span key={u.id}>
                          {u.name} <span className="text-xs text-[#55614f]">({u.phone ?? u.email ?? "—"})</span>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {n.pointsTotal}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#55614f]">{new Date(n.lastSeen).toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h3 className="mb-3 font-bold text-[#15281f]">Rapid redemption requests</h3>
      <p className="mb-3 text-xs text-[#55614f]">Users who filed 3 or more redemption requests within any 24-hour window.</p>
      <div className="overflow-hidden rounded-sm border border-[#15281f]/15 bg-[#fffbf1]">
        {!rapidRedeemers ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Loading…</div>
        ) : rapidRedeemers.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Nothing flagged.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#15281f]/15 bg-[#f7f0dd] text-left text-xs font-bold tracking-wide text-[#55614f] uppercase">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Requests in 24h</th>
                <th className="px-4 py-3">Total requests</th>
                <th className="px-4 py-3">₹ requested</th>
              </tr>
            </thead>
            <tbody>
              {rapidRedeemers.map((u) => (
                <tr key={u.id} className="border-b border-[#15281f]/10 last:border-none">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-xs text-[#55614f]">{u.phone ?? "—"}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {u.requestsIn24h}
                  </td>
                  <td className="px-4 py-3.5 font-mono" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {u.totalRequests}
                  </td>
                  <td className="px-4 py-3.5 font-mono" style={{ fontVariantNumeric: "tabular-nums" }}>
                    ₹{u.inrTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
