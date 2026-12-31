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
      <div className="perforated-top rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea] p-7 text-center shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
        <p className="mb-1 text-xs font-bold tracking-wide text-[#6b5a3f] uppercase">Simulated partner site</p>
        <h2 className="mb-1.5 text-xl font-bold">Join {offerName}</h2>
        <p className="mb-5 text-sm text-[#6b5a3f]">
          Your click was logged just now via a real referral link ({code || "no code"}). In production this page
          belongs to the partner; completing their real signup form is what triggers their webhook back to{" "}
          <code>/api/convert/{"{code}"}</code>.
        </p>

        {submitted ? (
          <div className="rounded-xl bg-[#e2e8d2] p-5 text-[#1f4035]">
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
              className="rounded-[10px] border border-[#e3d6b4] px-3.5 py-3 text-sm"
            />
            <button
              disabled={loading || !code}
              className="rounded-xl bg-[#2a2319] py-3 font-bold text-white hover:bg-black disabled:opacity-60"
            >
              {loading ? "Submitting…" : "Complete signup"}
            </button>
          </form>
        )}

        <Link href="/dashboard" className="mt-5 inline-block text-sm font-semibold text-[#a23b2e]">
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
