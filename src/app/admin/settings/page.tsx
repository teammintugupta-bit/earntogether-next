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
  active: number;
  externalUrl: string | null;
  color: string | null;
  initials: string | null;
  logoUrl: string | null;
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function AdminSettingsPage() {
  const { status } = useSession();
  const [forbidden, setForbidden] = useState(false);
  const [signupBonus, setSignupBonus] = useState("");
  const [referrerBonus, setReferrerBonus] = useState("");
  const [requireOtp, setRequireOtp] = useState(false);
  const [savingBonuses, setSavingBonuses] = useState(false);
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [editingOffers, setEditingOffers] = useState<Record<string, string>>({});
  const [savingOfferId, setSavingOfferId] = useState<string | null>(null);
  const [togglingOfferId, setTogglingOfferId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [newOfferName, setNewOfferName] = useState("");
  const [newOfferCategory, setNewOfferCategory] = useState("");
  const [newOfferPoints, setNewOfferPoints] = useState("");
  const [newOfferPayout, setNewOfferPayout] = useState("");
  const [newOfferExternalUrl, setNewOfferExternalUrl] = useState("");
  const [newOfferColor, setNewOfferColor] = useState("#0e7a52");
  const [newOfferLogoUrl, setNewOfferLogoUrl] = useState<string | null>(null);
  const [creatingOffer, setCreatingOffer] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [uploadingLogoFor, setUploadingLogoFor] = useState<string | null>(null);

  const MAX_LOGO_BYTES = 300 * 1024;

  async function handleLogoFile(file: File | undefined, onDone: (dataUrl: string) => void) {
    setLogoError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setLogoError("Please choose an image file");
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setLogoError("Image is too large — please use one under 300KB");
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    onDone(dataUrl);
  }

  async function uploadExistingOfferLogo(id: string, file: File | undefined) {
    if (!file) return;
    setUploadingLogoFor(id);
    await handleLogoFile(file, async (dataUrl) => {
      try {
        const res = await fetch(`/api/admin/offers/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ logoUrl: dataUrl }),
        });
        const data = await res.json().catch(() => ({ error: `Server error (${res.status})` }));
        if (res.ok) {
          setToast("Logo updated");
          load();
        } else {
          setToast(data.error ?? "Could not upload logo");
        }
      } catch {
        setToast("Network error — could not reach the server");
      }
    });
    setUploadingLogoFor(null);
  }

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
      setRequireOtp(d.values.require_signup_otp === "true");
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
      body: JSON.stringify({
        values: { signup_bonus: signupBonus, referrer_bonus: referrerBonus, require_signup_otp: requireOtp },
      }),
    });
    const data = await res.json();
    setSavingBonuses(false);
    setToast(res.ok ? "Saved" : (data.error ?? "Could not save"));
  }

  async function saveOffer(id: string) {
    const value = editingOffers[id];
    if (value === undefined) return;
    setSavingOfferId(id);
    try {
      const res = await fetch(`/api/admin/offers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pointsPerConversion: value }),
      });
      const data = await res.json().catch(() => ({ error: `Server error (${res.status})` }));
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
    } catch {
      setToast("Network error — could not reach the server");
    } finally {
      setSavingOfferId(null);
    }
  }

  async function createOffer(e: React.FormEvent) {
    e.preventDefault();
    setCreatingOffer(true);
    let res: Response;
    let data: { error?: string; id?: string } = {};
    try {
      res = await fetch("/api/admin/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newOfferName,
          category: newOfferCategory,
          pointsPerConversion: newOfferPoints,
          payoutLabel: newOfferPayout || undefined,
          externalUrl: newOfferExternalUrl || undefined,
          color: newOfferColor || undefined,
          logoUrl: newOfferLogoUrl || undefined,
        }),
      });
      data = await res.json().catch(() => ({ error: `Server error (${res.status})` }));
    } catch {
      setCreatingOffer(false);
      setToast("Network error — could not reach the server");
      return;
    }
    setCreatingOffer(false);
    if (res.ok) {
      setToast("Offer added");
      setNewOfferName("");
      setNewOfferCategory("");
      setNewOfferPoints("");
      setNewOfferPayout("");
      setNewOfferExternalUrl("");
      setNewOfferColor("#0e7a52");
      setNewOfferLogoUrl(null);
      load();
    } else {
      setToast(data.error ?? "Could not add offer");
    }
  }

  async function toggleOffer(id: string, active: boolean) {
    setTogglingOfferId(id);
    try {
      const res = await fetch(`/api/admin/offers/${id}`, {
        method: active ? "PATCH" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: active ? JSON.stringify({ active: true }) : undefined,
      });
      const data = await res.json().catch(() => ({ error: `Server error (${res.status})` }));
      if (res.ok) {
        setToast(active ? "Offer reactivated" : "Offer removed");
        load();
      } else {
        setToast(data.error ?? "Could not update offer");
      }
    } catch {
      setToast("Network error — could not reach the server");
    } finally {
      setTogglingOfferId(null);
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
      <h2 className="mb-1 text-xl font-bold">Settings</h2>
      <p className="mb-6 text-[13px] text-[#55614f]">Platform-wide values. Changes apply to new activity going forward.</p>

      <h3 className="mb-3 font-bold text-[#15281f]">Bonus points</h3>
      <div className="mb-8 flex flex-col gap-4 rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm">
          <span className="font-semibold text-[#15281f]">New signup bonus (points)</span>
          <input
            value={signupBonus}
            onChange={(e) => setSignupBonus(e.target.value)}
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3.5 py-2.5 font-mono"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm">
          <span className="font-semibold text-[#15281f]">Referrer bonus (points)</span>
          <input
            value={referrerBonus}
            onChange={(e) => setReferrerBonus(e.target.value)}
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3.5 py-2.5 font-mono"
          />
        </label>
        <button
          disabled={savingBonuses}
          onClick={saveBonuses}
          className="rounded-xl bg-[#7a5206] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {savingBonuses ? "Saving…" : "Save"}
        </button>
      </div>

      <h3 className="mb-3 font-bold text-[#15281f]">Signup security</h3>
      <div className="mb-8 rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5">
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={requireOtp}
            onChange={(e) => setRequireOtp(e.target.checked)}
            className="mt-0.5 h-4 w-4"
          />
          <span>
            <span className="font-semibold text-[#15281f]">Require phone verification (OTP) at signup</span>
            <br />
            <span className="text-xs text-[#55614f]">
              Off by default: no real SMS provider is configured yet (see <code>src/lib/sms.ts</code>), so codes
              aren&apos;t actually delivered to phones — turning this on would lock real users out. Wire up a
              provider first, then enable it. Saved with the button below.
            </span>
          </span>
        </label>
      </div>

      <h3 className="mb-3 font-bold text-[#15281f]">Partner offers</h3>
      <form
        onSubmit={createOffer}
        className="mb-4 flex flex-col gap-3 rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <label className="flex flex-1 flex-col gap-1.5 text-sm" style={{ minWidth: 140 }}>
          <span className="font-semibold text-[#15281f]">Name</span>
          <input
            required
            value={newOfferName}
            onChange={(e) => setNewOfferName(e.target.value)}
            placeholder="e.g. QuickBank Savings"
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm" style={{ minWidth: 120 }}>
          <span className="font-semibold text-[#15281f]">Category</span>
          <input
            required
            value={newOfferCategory}
            onChange={(e) => setNewOfferCategory(e.target.value)}
            placeholder="e.g. Banking"
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm" style={{ width: 150 }}>
          <span className="font-semibold text-[#15281f]">Points / conversion</span>
          <input
            required
            value={newOfferPoints}
            onChange={(e) => setNewOfferPoints(e.target.value)}
            placeholder="100"
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm" style={{ minWidth: 140 }}>
          <span className="font-semibold text-[#15281f]">Payout label (optional)</span>
          <input
            value={newOfferPayout}
            onChange={(e) => setNewOfferPayout(e.target.value)}
            placeholder="e.g. per approved account"
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1.5 text-sm" style={{ minWidth: 200 }}>
          <span className="font-semibold text-[#15281f]">External referral URL (optional)</span>
          <input
            value={newOfferExternalUrl}
            onChange={(e) => setNewOfferExternalUrl(e.target.value)}
            placeholder="https://partner.example.com/invite/..."
            className="rounded-[10px] border border-[#e6d7ae] bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm" style={{ width: 110 }}>
          <span className="font-semibold text-[#15281f]">Badge color</span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newOfferColor}
              onChange={(e) => setNewOfferColor(e.target.value)}
              className="h-10 w-10 cursor-pointer rounded-lg border border-[#e6d7ae] bg-white p-1"
            />
            <input
              value={newOfferColor}
              onChange={(e) => setNewOfferColor(e.target.value)}
              className="w-20 rounded-[10px] border border-[#e6d7ae] bg-white px-2 py-2 font-mono text-xs"
            />
          </div>
        </label>
        <label className="flex flex-col gap-1.5 text-sm" style={{ width: 200 }}>
          <span className="font-semibold text-[#15281f]">Logo (optional)</span>
          <div className="flex items-center gap-2">
            {newOfferLogoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={newOfferLogoUrl} alt="" className="h-10 w-10 rounded-lg border border-[#e6d7ae] bg-white object-contain p-1" />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleLogoFile(e.target.files?.[0], setNewOfferLogoUrl)}
              className="flex-1 text-xs"
            />
          </div>
        </label>
        {logoError && <p className="w-full text-xs font-medium text-red-600">{logoError}</p>}
        <p className="w-full text-xs text-[#55614f]">
          Leave the URL blank for a simulated offer (our own demo signup page). Set it for a real outside partner
          (like an exchange&apos;s own referral link) — visitors are sent there to actually sign up, then
          self-confirm completion back on our site, since we have no webhook from a partner we don&apos;t have a
          real deal with. Upload the partner&apos;s logo if you have the rights to use it for this promotion
          (under ~300KB); otherwise it falls back to the colored initials badge.
        </p>
        <button
          disabled={creatingOffer}
          className="rounded-xl bg-[#0e7a52] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {creatingOffer ? "Adding…" : "Add offer"}
        </button>
      </form>

      <div className="overflow-hidden rounded-sm border border-[#15281f]/15 bg-[#fffbf1]">
        {!offers ? (
          <div className="px-4 py-8 text-center text-[#55614f]">Loading…</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#15281f]/15 bg-[#f7f0dd] text-left text-xs font-bold tracking-wide text-[#55614f] uppercase">
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Points / conversion</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id} className={`border-b border-[#15281f]/10 last:border-none ${o.active ? "" : "opacity-50"}`}>
                  <td className="px-4 py-3.5 font-semibold">
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer" title="Click to upload/replace logo">
                        {o.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={o.logoUrl} alt="" className="h-7 w-7 shrink-0 rounded-lg border border-[#e6d7ae] bg-white object-contain p-0.5" />
                        ) : (
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold text-white"
                            style={{ background: o.color ?? "#0e7a52" }}
                          >
                            {o.initials}
                          </span>
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingLogoFor === o.id}
                          onChange={(e) => uploadExistingOfferLogo(o.id, e.target.files?.[0])}
                        />
                      </label>
                      {o.name}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#55614f]">{o.category}</td>
                  <td className="px-4 py-3.5">
                    <input
                      value={editingOffers[o.id] ?? String(o.pointsPerConversion)}
                      onChange={(e) => setEditingOffers((ed) => ({ ...ed, [o.id]: e.target.value }))}
                      className="w-24 rounded border border-[#e6d7ae] bg-white px-2 py-1 font-mono"
                    />
                  </td>
                  <td className="px-4 py-3.5 text-xs">{o.active ? "Active" : "Inactive"}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex gap-1.5">
                      <button
                        disabled={savingOfferId === o.id || editingOffers[o.id] === undefined}
                        onClick={() => saveOffer(o.id)}
                        className="rounded-lg bg-[#7a5206] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                      >
                        Save
                      </button>
                      <button
                        disabled={togglingOfferId === o.id}
                        onClick={() => toggleOffer(o.id, !o.active)}
                        className="rounded-lg border border-[#0e7a52] px-3 py-1.5 text-xs font-bold text-[#0e7a52] disabled:opacity-40"
                      >
                        {o.active ? "Remove" : "Reactivate"}
                      </button>
                    </div>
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
