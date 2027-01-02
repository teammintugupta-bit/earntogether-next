"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import AdminTabs from "@/components/admin-tabs";

type ResetRequest = {
  id: number;
  userId: number;
  userName: string;
  phone: string;
  createdAt: string;
};

export default function AdminAccessPage() {
  const { status } = useSession();
  const [requests, setRequests] = useState<ResetRequest[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [resolving, setResolving] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/password-resets");
    if (res.status === 403) {
      setForbidden(true);
      return;
    }
    if (res.ok) setRequests((await res.json()).requests);
  }, []);

  useEffect(() => {
    if (status === "authenticated") load();
  }, [status, load]);

  async function resolve(id: number) {
    setResolving(id);
    const res = await fetch(`/api/admin/password-resets/${id}/resolve`, { method: "POST" });
    const data = await res.json();
    setResolving(null);
    if (res.ok) {
      setRevealed((r) => ({ ...r, [id]: data.tempPassword }));
      load();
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

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <AdminTabs />
      <h2 className="mb-1 text-xl font-bold">Access — password reset requests</h2>
      <p className="mb-6 text-[13px] text-[#55614f]">
        No automated SMS/email is wired up yet, so resolve a request by generating a temporary password here, then
        relay it to the user yourself (call/WhatsApp). Tell them to change it from Wallet once they&apos;re in.
      </p>

      <div className="overflow-hidden rounded-sm border border-[#15281f]/15 bg-[#fffbf1]">
        {!requests ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Loading…</div>
        ) : requests.length === 0 ? (
          <div className="px-4 py-8 text-center text-[#55614f]">No pending requests.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#15281f]/15 bg-[#f7f0dd] text-left text-xs font-bold tracking-wide text-[#55614f] uppercase">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b border-[#15281f]/10 last:border-none">
                  <td className="px-4 py-3.5">
                    <div className="font-semibold">{r.userName}</div>
                    <div className="text-xs text-[#55614f]">{r.phone}</div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#55614f]">{new Date(r.createdAt).toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3.5">
                    {revealed[r.id] ? (
                      <div className="rounded-lg border border-[#0e7a52] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#0e7a52]">
                        {revealed[r.id]}
                      </div>
                    ) : (
                      <button
                        disabled={resolving === r.id}
                        onClick={() => resolve(r.id)}
                        className="rounded-lg bg-[#7a5206] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                      >
                        Generate temp password
                      </button>
                    )}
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
