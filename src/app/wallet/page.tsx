"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

const TIERS = [
  { pts: 500, inr: 50 },
  { pts: 1000, inr: 100 },
  { pts: 2500, inr: 260 },
];

export default function WalletPage() {
  const { status } = useSession();
  const [balance, setBalance] = useState<number | null>(null);
  const [upiId, setUpiId] = useState<string | null>(null);
  const [upiInput, setUpiInput] = useState("");
  const [savingUpi, setSavingUpi] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [redeeming, setRedeeming] = useState<number | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const load = useCallback(async () => {
    if (status !== "authenticated") return;
    const res = await fetch("/api/wallet");
    if (res.ok) {
      const d = await res.json();
      setBalance(d.balance);
      setUpiId(d.upiId);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function saveUpi(e: React.FormEvent) {
    e.preventDefault();
    setSavingUpi(true);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ upiId: upiInput.trim() }),
    });
    const data = await res.json();
    setSavingUpi(false);
    if (res.ok) {
      setToast("UPI ID saved");
      load();
    } else {
      setToast(data.error ?? "Could not save UPI ID");
    }
  }

  async function redeem(pts: number, inr: number) {
    setRedeeming(pts);
    const res = await fetch("/api/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points: pts }),
    });
    const data = await res.json();
    setRedeeming(null);
    if (res.ok) {
      setToast(`Redemption of ₹${inr} to ${data.upiId} is now pending processing`);
      load();
    } else {
      setToast(data.error ?? "Could not redeem");
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setChangingPassword(true);
    const res = await fetch("/api/account/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    setChangingPassword(false);
    if (res.ok) {
      setToast("Password updated");
      setCurrentPassword("");
      setNewPassword("");
    } else {
      setToast(data.error ?? "Could not update password");
    }
  }

  if (status === "loading") return null;

  if (status !== "authenticated") {
    return (
      <div className="mx-auto max-w-[420px] px-5 py-14 text-center">
        <div className="perforated-top rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-7 shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
          <h2 className="mb-1.5 text-xl font-bold">Set up your earner profile</h2>
          <p className="mb-5 text-sm text-[#55614f]">Create your profile first so we know whose points these are.</p>
          <Link href="/signup" className="block rounded-xl bg-[#0e7a52] py-3 text-center font-bold text-white">
            Start earning
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Wallet</h2>
        <span className="text-[13.5px] text-[#55614f]">100 points = ₹10</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-sm bg-[#7a5206] p-7 text-[#e3f6ec]">
        <div>
          <div className="font-mono-ledger text-[2.3rem] font-bold text-white">{balance ?? "…"} <span className="text-lg font-normal text-[#e3f6ec]/80">pts</span></div>
          <div className="text-[13px] text-[#e3f6ec]/80">Available balance</div>
        </div>
        <div className="border-l border-[#e3f6ec]/25 pl-6">
          <div className="font-mono-ledger text-[2.3rem] font-bold text-white">₹{balance != null ? Math.floor(balance / 10) : "…"}</div>
          <div className="text-[13px] text-[#e3f6ec]/80">Redeemable value</div>
        </div>
      </div>

      <div className="mt-6 rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5">
        <h3 className="mb-1 font-bold">Payout UPI ID</h3>
        <p className="mb-3 text-[13px] text-[#55614f]">
          {upiId
            ? `Redemptions will be sent to ${upiId}.`
            : "Add your UPI ID so redemptions can be paid out to you."}
        </p>
        <form onSubmit={saveUpi} className="flex gap-1.5">
          <input
            value={upiInput}
            onChange={(e) => setUpiInput(e.target.value)}
            placeholder={upiId ?? "yourname@okaxis"}
            className="flex-1 rounded-[9px] border border-[#e6d7ae] px-3 py-2.5 text-sm"
          />
          <button
            disabled={savingUpi || !upiInput.trim()}
            className="rounded-[9px] bg-[#15281f] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {savingUpi ? "Saving…" : upiId ? "Update" : "Save"}
          </button>
        </form>
      </div>

      <h3 className="mt-9 mb-3.5 text-lg font-bold">Redeem</h3>
      <div className="grid gap-3.5 sm:grid-cols-3">
        {TIERS.map((t) => (
          <div key={t.pts} className="rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-4.5 text-center">
            <div className="text-xl font-extrabold">₹{t.inr}</div>
            <div className="mb-3 text-xs text-[#55614f]">{t.pts} points</div>
            <button
              disabled={balance == null || balance < t.pts || redeeming === t.pts}
              onClick={() => redeem(t.pts, t.inr)}
              className="w-full rounded-[9px] bg-[#15281f] py-2.5 text-sm font-bold text-white disabled:bg-[#cdbf9b] disabled:text-[#8d8163]"
            >
              {redeeming === t.pts ? "Redeeming…" : "Redeem"}
            </button>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-[#55614f]">
        Redemptions are marked pending until manually processed to your UPI ID while real payout
        integration is being set up.
      </p>

      <div className="mt-9 rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5">
        <h3 className="mb-1 font-bold">Change password</h3>
        <p className="mb-3 text-[13px] text-[#55614f]">Only applies if you log in with a phone number and password.</p>
        <form onSubmit={changePassword} className="flex flex-col gap-2.5 sm:max-w-sm">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            autoComplete="current-password"
            className="rounded-[9px] border border-[#e6d7ae] px-3 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password"
            autoComplete="new-password"
            className="rounded-[9px] border border-[#e6d7ae] px-3 py-2.5 text-sm"
          />
          <button
            disabled={changingPassword}
            className="rounded-[9px] bg-[#15281f] py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {changingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#15281f] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
