"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function GoContent() {
  const params = useSearchParams();
  const code = params.get("code") ?? "";
  const offerName = params.get("offer") ?? "this partner";
  const externalUrl = params.get("url");
  const [submitted, setSubmitted] = useState(false);
  const [pointsAwarded, setPointsAwarded] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [visitedPartner, setVisitedPartner] = useState(false);

  async function confirmCompletion() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/go/complete/${code}`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setSubmitted(true);
      setPointsAwarded(data.pointsAwarded);
    } else {
      setError(data.error ?? "Could not record this");
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    await confirmCompletion();
  }

  // Real outside partner: send the visitor there to actually sign up, then
  // let them self-confirm when they're back (we have no webhook from a
  // partner we don't actually have a deal with — this is a trust-based
  // self-report, same as the simulated offers, guarded by the same
  // one-per-IP-per-link fraud check).
  if (externalUrl) {
    return (
      <div className="mx-auto max-w-[460px] px-5 py-14">
        <div className="perforated-top rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea] p-7 text-center shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
          <h2 className="mb-1.5 text-xl font-bold">Join {offerName}</h2>
          <p className="mb-5 text-sm text-[#6b5a3f]">
            Complete the offer on {offerName}&apos;s own site, then come back here and confirm — that&apos;s what
            credits the referrer&apos;s points.
          </p>

          {submitted ? (
            <div className="rounded-xl bg-[#e2e8d2] p-5 text-[#1f4035]">
              <div className="mb-1 text-2xl font-extrabold">+{pointsAwarded} points</div>
              <p className="text-sm">Credited to the referrer&apos;s wallet. Go check the dashboard.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setVisitedPartner(true)}
                className="rounded-xl bg-[#1f4035] py-3 text-center font-bold text-white hover:bg-[#16302a]"
              >
                1. Go to {offerName} →
              </a>
              <button
                disabled={loading || !code}
                onClick={confirmCompletion}
                className="rounded-xl bg-[#a23b2e] py-3 font-bold text-white hover:bg-[#7e2a20] disabled:opacity-60"
              >
                {loading ? "Confirming…" : visitedPartner ? "2. I've completed it" : "I've already completed it"}
              </button>
              {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            </div>
          )}

          <Link href="/dashboard" className="mt-5 inline-block text-sm font-semibold text-[#a23b2e]">
            Back to dashboard →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[460px] px-5 py-14">
      <div className="perforated-top rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea] p-7 text-center shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
        <p className="mb-1 text-xs font-bold tracking-wide text-[#6b5a3f] uppercase">Simulated partner site</p>
        <h2 className="mb-1.5 text-xl font-bold">Join {offerName}</h2>
        <p className="mb-5 text-sm text-[#6b5a3f]">
          Your click was logged just now via a real referral link ({code || "no code"}). In production this page
          belongs to the partner; completing their real signup form is what triggers their signed webhook back to{" "}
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
