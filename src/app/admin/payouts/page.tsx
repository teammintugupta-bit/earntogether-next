"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import AdminTabs from "@/components/admin-tabs";

type Redemption = {
  id: number;
  userId: number;
  userName: string;
  userPhone: string | null;
  userEmail: string | null;
  points: number;
  inrAmount: string;
  status: "processed" | "pending" | "failed";
  upiId: string | null;
  paidAt: string | null;
  createdAt: string;
};

export default function AdminPayoutsPage() {
  const { status } = useSession();
  const [rows, setRows] = useState<Redemption[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [acting, setActing] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/payouts");
    if (res.status === 403) {
      setForbidden(true);
      return;
    }
    if (res.ok) setRows((await res.json()).redemptions);
  }, []);

  useEffect(() => {
    if (status === "authenticated") load();
  }, [status, load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function act(id: number, action: "mark-paid" | "mark-failed") {
    setActing(id);
    const res = await fetch(`/api/admin/payouts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const data = await res.json();
    setActing(null);
    if (res.ok) {
      setToast(action === "mark-paid" ? "Marked as paid" : "Marked as failed — points refunded");
      load();
    } else {
      setToast(data.error ?? "Could not update");
    }
  }

  if (status === "loading") return null;

  if (status !== "authenticated" || forbidden) {
    return (
      <div className="mx-auto max-w-[420px] px-5 py-14 text-center text-sm text-[#55614f]">
        You don&apos;t have access to this page.
      </div>
    );
  }

  const pending = (rows ?? []).filter((r) => r.status === "pending");
  const resolved = (rows ?? []).filter((r) => r.status !== "pending");

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <AdminTabs />
      <h2 className="mb-1 text-xl font-bold">Payouts — manual UPI processing</h2>
      <p className="mb-6 text-[13px] text-[#55614f]">
        Send the amount to each UPI ID yourself from your own UPI app, then mark it paid here.
      </p>

      <h3 className="mb-3 font-bold text-[#15281f]">
        Pending ({pending.length})
      </h3>
      <div className="mb-8 overflow-hidden rounded-2xl border border-[#e6d7ae] bg-white">
        {!rows ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Loading…</div>
        ) : pending.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Nothing pending right now.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e6d7ae] bg-[#fdf8ee] text-left text-xs font-bold uppercase tracking-wide text-[#55614f]">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">UPI ID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((r) => (
                <tr key={r.id} className="border-b border-[#e6d7ae] last:border-none">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold">{r.userName}</div>
                    <div className="text-xs text-[#55614f]">{r.userPhone ?? r.userEmail ?? "—"}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">{r.upiId ?? "—"}</td>
                  <td className="px-4 py-3.5 font-bold">₹{r.inrAmount}</td>
                  <td className="px-4 py-3.5 text-xs text-[#55614f]">
                    {new Date(r.createdAt).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex gap-1.5">
                      <button
                        disabled={acting === r.id}
                        onClick={() => act(r.id, "mark-paid")}
                        className="rounded-lg bg-[#7a5206] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                      >
                        Mark paid
                      </button>
                      <button
                        disabled={acting === r.id}
                        onClick={() => act(r.id, "mark-failed")}
                        className="rounded-lg border border-[#0e7a52] px-3 py-1.5 text-xs font-bold text-[#0e7a52] disabled:opacity-60"
                      >
                        Mark failed
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h3 className="mb-3 font-bold text-[#15281f]">Recent history</h3>
      <div className="overflow-hidden rounded-2xl border border-[#e6d7ae] bg-white">
        {!rows || resolved.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#55614f]">No resolved payouts yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e6d7ae] bg-[#fdf8ee] text-left text-xs font-bold uppercase tracking-wide text-[#55614f]">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">UPI ID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {resolved.map((r) => (
                <tr key={r.id} className="border-b border-[#e6d7ae] last:border-none">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold">{r.userName}</div>
                    <div className="text-xs text-[#55614f]">{r.userPhone ?? r.userEmail ?? "—"}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">{r.upiId ?? "—"}</td>
                  <td className="px-4 py-3.5 font-bold">₹{r.inrAmount}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        r.status === "processed" ? "bg-[#fbeec2] text-[#7a5206]" : "bg-[#e3f6ec] text-[#0e7a52]"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#15281f] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
