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
  logoUrl: string | null;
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
  const [loadingOffers, setLoadingOffers] = useState(true);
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
      .then((d) => setOffers(d.offers ?? []))
      .catch(() => setOffers([]))
      .finally(() => setLoadingOffers(false));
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
        <span className="text-[13.5px] text-[#55614f]">
          {loadingOffers ? "Loading…" : `${offers.length} partner${offers.length === 1 ? "" : "s"} available`}
        </span>
      </div>

      {loadingOffers ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-[230px] rounded-sm border border-[#15281f]/10" />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-sm border border-dashed border-[#e6d7ae] bg-white px-5 py-14 text-center text-sm text-[#55614f]">
          No partner offers are live right now — check back soon.
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((o, i) => {
          const link = links.find((l) => l.offerId === o.id);
          return (
            <div
              key={o.id}
              className="rise-in flex flex-col gap-2.5 rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-5 shadow-[2px_3px_0_rgba(42,35,25,0.08)] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[3px_5px_0_rgba(42,35,25,0.1)]"
              style={{ borderTopWidth: 3, borderTopColor: o.color ?? "#0e7a52", animationDelay: `${Math.min(i, 8) * 45}ms` }}
            >
              <div className="flex items-center gap-3">
                {o.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={o.logoUrl}
                    alt={o.name}
                    className="h-11 w-11 shrink-0 rounded-xl object-contain bg-white p-1"
                  />
                ) : (
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-extrabold text-white"
                    style={{ background: o.color ?? "#0e7a52" }}
                  >
                    {o.initials}
                  </div>
                )}
                <div>
                  <h4 className="font-bold">{o.name}</h4>
                  <div className="text-xs text-[#55614f]">{o.category}</div>
                </div>
              </div>
              <p className="text-[13px] text-[#55614f]">{o.description}</p>
              <div className="flex items-center justify-between rounded-[9px] bg-[#fbeec2] px-2.5 py-2 text-[13px] font-bold text-[#7a5206]">
                <span>You earn</span>
                <span>{o.payoutLabel}</span>
              </div>

              {link ? (
                <>
                  <div className="mt-1 flex gap-1.5">
                    <input
                      readOnly
                      value={linkUrl(link.code)}
                      className="flex-1 rounded-[9px] border border-[#e6d7ae] bg-[#f7f0dd] px-2.5 py-2 text-xs text-[#55614f]"
                    />
                    <button
                      onClick={() => copyLink(link.code)}
                      className="press-stamp rounded-[9px] bg-[#15281f] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-black"
                    >
                      Copy
                    </button>
                  </div>
                  <a
                    href={`/r/${link.code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-[10px] border border-dashed border-[#e6d7ae] py-2 text-center text-xs font-semibold text-[#55614f] hover:border-[#7a5206] hover:text-[#7a5206]"
                  >
                    Open my link (tracks a real click)
                  </a>
                  <div className="flex justify-between text-xs text-[#55614f]">
                    <span>{link.clicks} click(s)</span>
                    <span>{link.conversions} joined</span>
                    <span className="font-bold text-[#15281f]">{link.pointsEarned} pts</span>
                  </div>
                </>
              ) : (
                <button
                  onClick={() => getLink(o.id)}
                  disabled={creating === o.id}
                  className="press-stamp rounded-[10px] bg-[#0e7a52] py-2.5 text-[13.5px] font-bold text-white transition-colors hover:bg-[#0a5c3e] disabled:opacity-60"
                >
                  {creating === o.id ? "Creating…" : "Get my referral link"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#15281f] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
