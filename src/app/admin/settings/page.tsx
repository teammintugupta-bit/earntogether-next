"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import AdminTabs from "@/components/admin-tabs";

type Offer = {
  id: string;
  name: string;
  category: string;
  pointsPerConversion: number;
  payoutLabel: string | null;
};

export default function AdminSettingsPage() {
  const { status } = useSession();
  const [forbidden, setForbidden] = useState(false);
  const [signupBonus, setSignupBonus] = useState("");
  const [referrerBonus, setReferrerBonus] = useState("");
  const [savingBonuses, setSavingBonuses] = useState(false);
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [editingOffers, setEditingOffers] = useState<Record<string, string>>({});
  const [savingOfferId, setSavingOfferId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [settingsRes, offersRes] = await Promise.all([fetch("/api/admin/settings"), fetch("/api/admin/offers")]);
    if (settingsRes.status === 403 || offersRes.status === 403) {
      setForbidden(true);
      return;
    }
    if (settingsRes.ok) {
      const d = await settingsRes.json();
      setSignupBonus(d.values.signup_bonus);
      setReferrerBonus(d.values.referrer_bonus);
    }
    if (offersRes.ok) {
      const d = await offersRes.json();
      setOffers(d.offers);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") load();
  }, [status, load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function saveBonuses() {
    setSavingBonuses(true);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ values: { signup_bonus: signupBonus, referrer_bonus: referrerBonus } }),
    });
    const data = await res.json();
    setSavingBonuses(false);
    setToast(res.ok ? "Saved" : (data.error ?? "Could not save"));
  }

  async function saveOffer(id: string) {
    const value = editingOffers[id];
    if (value === undefined) return;
    setSavingOfferId(id);
    const res = await fetch(`/api/admin/offers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pointsPerConversion: value }),
    });
    const data = await res.json();
    setSavingOfferId(null);
    if (res.ok) {
      setToast("Offer updated");
      setEditingOffers((e) => {
        const next = { ...e };
        delete next[id];
        return next;
      });
      load();
    } else {
      setToast(data.error ?? "Could not update offer");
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

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <AdminTabs />
      <h2 className="mb-1 text-xl font-bold">Settings</h2>
      <p className="mb-6 text-[13px] text-[#6b5a3f]">Platform-wide values. Changes apply to new activity going forward.</p>

      <h3 className="mb-3 font-bold text-[#2a2319]">Bonus points</h3>
      <div className="mb-8 flex flex-col gap-4 rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea] p-5 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm">
          <span className="font-semibold text-[#2a2319]">New signup bonus (points)</span>
          <input
            value={signupBonus}
            onChange={(e) => setSignupBonus(e.target.value)}
            className="rounded-[10px] border border-[#e3d6b4] bg-white px-3.5 py-2.5 font-mono"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm">
          <span className="font-semibold text-[#2a2319]">Referrer bonus (points)</span>
          <input
            value={referrerBonus}
            onChange={(e) => setReferrerBonus(e.target.value)}
            className="rounded-[10px] border border-[#e3d6b4] bg-white px-3.5 py-2.5 font-mono"
          />
        </label>
        <button
          disabled={savingBonuses}
          onClick={saveBonuses}
          className="rounded-xl bg-[#1f4035] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {savingBonuses ? "Saving…" : "Save"}
        </button>
      </div>

      <h3 className="mb-3 font-bold text-[#2a2319]">Partner offers — points per conversion</h3>
      <div className="overflow-hidden rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea]">
        {!offers ? (
          <div className="px-4 py-8 text-center text-[#6b5a3f]">Loading…</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2319]/15 bg-[#f1e8d4] text-left text-xs font-bold tracking-wide text-[#6b5a3f] uppercase">
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Points / conversion</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id} className="border-b border-[#2a2319]/10 last:border-none">
                  <td className="px-4 py-3.5 font-semibold">{o.name}</td>
                  <td className="px-4 py-3.5 text-xs text-[#6b5a3f]">{o.category}</td>
                  <td className="px-4 py-3.5">
                    <input
                      value={editingOffers[o.id] ?? String(o.pointsPerConversion)}
                      onChange={(e) => setEditingOffers((ed) => ({ ...ed, [o.id]: e.target.value }))}
                      className="w-24 rounded border border-[#e3d6b4] bg-white px-2 py-1 font-mono"
                    />
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      disabled={savingOfferId === o.id || editingOffers[o.id] === undefined}
                      onClick={() => saveOffer(o.id)}
                      className="rounded-lg bg-[#1f4035] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#2a2319] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
