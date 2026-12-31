"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

type Offer = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  color: string | null;
  initials: string | null;
  pointsPerConversion: number;
  payoutLabel: string | null;
};

type LinkRow = {
  id: number;
  code: string;
  offerId: string;
  clicks: number;
  conversions: number;
  pointsEarned: number;
};

export default function OffersPage() {
  const { status } = useSession();
  const router = useRouter();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [links, setLinks] = useState<LinkRow[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [creating, setCreating] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    if (status !== "authenticated") return;
    const res = await fetch("/api/links");
    if (res.ok) setLinks((await res.json()).links);
  }, [status]);

  useEffect(() => {
    fetch("/api/offers")
      .then((r) => r.json())
      .then((d) => setOffers(d.offers));
  }, []);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  async function getLink(offerId: string) {
    if (status !== "authenticated") {
      setToast("Create your earner profile first");
      router.push("/signup");
      return;
    }
    setCreating(offerId);
    const res = await fetch("/api/links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ offerId }),
    });
    setCreating(null);
    if (res.ok) {
      await loadLinks();
      setToast("Link created — share it to start earning");
    }
  }

  function linkUrl(code: string) {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/r/${code}`;
  }

  function copyLink(code: string) {
    navigator.clipboard?.writeText(linkUrl(code)).catch(() => {});
    setToast("Link copied to clipboard");
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Partner offers</h2>
        <span className="text-[13.5px] text-[#6b6459]">{offers.length} partners available</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((o) => {
          const link = links.find((l) => l.offerId === o.id);
          return (
            <div key={o.id} className="flex flex-col gap-2.5 rounded-2xl border border-[#ece6dd] bg-white p-5 shadow-[0_2px_10px_rgba(35,31,26,0.06),0_10px_30px_rgba(35,31,26,0.04)]">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-extrabold text-white"
                  style={{ background: o.color ?? "#d1692f" }}
                >
                  {o.initials}
                </div>
                <div>
                  <h4 className="font-bold">{o.name}</h4>
                  <div className="text-xs text-[#6b6459]">{o.category}</div>
                </div>
              </div>
              <p className="text-[13px] text-[#6b6459]">{o.description}</p>
              <div className="flex items-center justify-between rounded-[9px] bg-[#e4f3ec] px-2.5 py-2 text-[13px] font-bold text-[#2f7d5e]">
                <span>You earn</span>
                <span>{o.payoutLabel}</span>
              </div>

              {link ? (
                <>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      readOnly
                      value={linkUrl(link.code)}
                      className="flex-1 rounded-[9px] border border-[#ece6dd] bg-[#faf8f5] px-2.5 py-2 text-xs text-[#6b6459]"
                    />
                    <button
                      onClick={() => copyLink(link.code)}
                      className="rounded-[9px] bg-[#231f1a] px-3 py-2 text-xs font-bold text-white hover:bg-black"
                    >
                      Copy
                    </button>
                  </div>
                  <a
                    href={`/r/${link.code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[10px] border border-dashed border-[#ece6dd] py-2 text-center text-xs font-semibold text-[#6b6459] hover:border-[#2f7d5e] hover:text-[#2f7d5e]"
                  >
                    Open my link (tracks a real click)
                  </a>
                  <div className="flex justify-between text-xs text-[#6b6459]">
                    <span>{link.clicks} click(s)</span>
                    <span>{link.conversions} joined</span>
                    <span className="font-bold text-[#231f1a]">{link.pointsEarned} pts</span>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => getLink(o.id)}
                  disabled={creating === o.id}
                  className="rounded-[10px] bg-[#d1692f] py-2.5 text-[13.5px] font-bold text-white hover:bg-[#b24f1d] disabled:opacity-60"
                >
                  {creating === o.id ? "Creating…" : "Get my referral link"}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#231f1a] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
