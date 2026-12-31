"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function GoContent() {
  const params = useSearchParams();
  const code = params.get("code") ?? "";
  const offerName = params.get("offer") ?? "this partner";
  const [submitted, setSubmitted] = useState(false);
  const [pointsAwarded, setPointsAwarded] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch(`/api/convert/${code}`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setSubmitted(true);
      setPointsAwarded(data.pointsAwarded);
    }
  }

  return (
    <div className="mx-auto max-w-[460px] px-5 py-14">
      <div className="rounded-[20px] border border-[#ece6dd] bg-white p-7 text-center shadow-[0_2px_10px_rgba(35,31,26,0.06),0_10px_30px_rgba(35,31,26,0.04)]">
        <p className="mb-1 text-xs font-bold tracking-wide text-[#6b6459] uppercase">Simulated partner site</p>
        <h2 className="mb-1.5 text-xl font-bold">Join {offerName}</h2>
        <p className="mb-5 text-sm text-[#6b6459]">
          Your click was logged just now via a real referral link ({code || "no code"}). In production this page
          belongs to the partner; completing their real signup form is what triggers their webhook back to{" "}
          <code>/api/convert/{"{code}"}</code>.
        </p>

        {submitted ? (
          <div className="rounded-xl bg-[#e4f3ec] p-5 text-[#2f7d5e]">
            <div className="mb-1 text-2xl font-extrabold">+{pointsAwarded} points</div>
            <p className="text-sm">Credited to the referrer&apos;s wallet. Go check the dashboard.</p>
          </div>
        ) : (
          <form onSubmit={handleSignup} className="flex flex-col gap-3 text-left">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (demo only)"
              className="rounded-[10px] border border-[#ece6dd] px-3.5 py-3 text-sm"
            />
            <button
              disabled={loading || !code}
              className="rounded-xl bg-[#231f1a] py-3 font-bold text-white hover:bg-black disabled:opacity-60"
            >
              {loading ? "Submitting…" : "Complete signup"}
            </button>
          </form>
        )}

        <Link href="/dashboard" className="mt-5 inline-block text-sm font-semibold text-[#d1692f]">
          Back to dashboard →
        </Link>
      </div>
    </div>
  );
}

export default function GoPage() {
  return (
    <Suspense>
      <GoContent />
    </Suspense>
  );
}
