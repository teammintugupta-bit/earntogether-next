"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import AdminTabs from "@/components/admin-tabs";

type Row = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  referralCode: string;
  isAdmin: boolean;
  currentStreak: number;
  createdAt: string;
  balance: number;
};

export default function AdminUsersPage() {
  const { status } = useSession();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [acting, setActing] = useState<number | null>(null);
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/users?q=${encodeURIComponent(q)}&page=${page}`);
    if (res.status === 403) {
      setForbidden(true);
      return;
    }
    if (res.ok) {
      const d = await res.json();
      setRows(d.users);
      setTotal(d.total);
    }
  }, [q, page]);

  useEffect(() => {
    if (status === "authenticated") load();
  }, [status, load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function toggleAdmin(id: number) {
    setActing(id);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle-admin" }),
    });
    setActing(null);
    if (res.ok) {
      setToast("Updated");
      load();
    }
  }

  async function submitAdjustment(id: number) {
    const amount = Number(adjustAmount);
    if (!amount) {
      setToast("Enter a non-zero amount");
      return;
    }
    setActing(id);
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "adjust-points", amount, reason: adjustReason }),
    });
    const data = await res.json();
    setActing(null);
    if (res.ok) {
      setToast(`${amount > 0 ? "Added" : "Removed"} ${Math.abs(amount)} points`);
      setAdjustingId(null);
      setAdjustAmount("");
      setAdjustReason("");
      load();
    } else {
      setToast(data.error ?? "Could not adjust points");
    }
  }

  if (status === "loading") return null;

  if (status !== "authenticated" || forbidden) {
    return (
      <div className="mx-auto max-w-[420px] px-5 py-14 text-center text-sm text-[#6b5a3f]">
        You don&apos;t have access to this page.
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / 25));

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <AdminTabs />
      <h2 className="mb-1 text-xl font-bold">Users</h2>
      <p className="mb-5 text-[13px] text-[#6b5a3f]">{total.toLocaleString("en-IN")} total.</p>

      <input
        value={q}
        onChange={(e) => {
          setPage(1);
          setQ(e.target.value);
        }}
        placeholder="Search by name, phone, email, or referral code"
        className="mb-5 w-full rounded-[10px] border border-[#e3d6b4] bg-white px-3.5 py-2.5 text-sm"
      />

      <div className="overflow-hidden rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea]">
        {!rows ? (
          <div className="px-4 py-8 text-center text-[#6b5a3f]">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#6b5a3f]">No users match.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2319]/15 bg-[#f1e8d4] text-left text-xs font-bold tracking-wide text-[#6b5a3f] uppercase">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b border-[#2a2319]/10 align-top last:border-none">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold">{u.name}</div>
                    <div className="text-xs text-[#6b5a3f]">{u.phone ?? u.email ?? "—"}</div>
                    <div className="font-mono text-xs text-[#6b5a3f]">{u.referralCode}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {u.balance}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#6b5a3f]">
                    {new Date(u.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        u.isAdmin ? "bg-[#e2e8d2] text-[#1f4035]" : "bg-[#e3d6b4]/60 text-[#6b5a3f]"
                      }`}
                    >
                      {u.isAdmin ? "Admin" : "Member"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col gap-1.5">
                      <button
                        disabled={acting === u.id}
                        onClick={() => toggleAdmin(u.id)}
                        className="rounded-lg border border-[#2a2319]/15 px-2.5 py-1 text-left text-xs font-semibold text-[#2a2319] hover:border-[#a23b2e] disabled:opacity-60"
                      >
                        {u.isAdmin ? "Remove admin" : "Make admin"}
                      </button>
                      {adjustingId === u.id ? (
                        <div className="flex flex-col gap-1.5 rounded-lg border border-[#2a2319]/15 bg-white p-2">
                          <input
                            value={adjustAmount}
                            onChange={(e) => setAdjustAmount(e.target.value)}
                            placeholder="± points"
                            className="rounded border border-[#e3d6b4] px-2 py-1 text-xs"
                          />
                          <input
                            value={adjustReason}
                            onChange={(e) => setAdjustReason(e.target.value)}
                            placeholder="Reason"
                            className="rounded border border-[#e3d6b4] px-2 py-1 text-xs"
                          />
                          <div className="flex gap-1.5">
                            <button
                              disabled={acting === u.id}
                              onClick={() => submitAdjustment(u.id)}
                              className="rounded bg-[#1f4035] px-2 py-1 text-xs font-bold text-white disabled:opacity-60"
                            >
                              Save
                            </button>
                            <button onClick={() => setAdjustingId(null)} className="rounded border border-[#2a2319]/15 px-2 py-1 text-xs">
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setAdjustingId(u.id)}
                          className="rounded-lg border border-[#2a2319]/15 px-2.5 py-1 text-left text-xs font-semibold text-[#2a2319] hover:border-[#a23b2e]"
                        >
                          Adjust points
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-[#2a2319]/15 px-3 py-1.5 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-[#6b5a3f]">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-[#2a2319]/15 px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#2a2319] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
