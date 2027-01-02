"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [phone, setPhone] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    setLoading(false);
    setSubmitted(true);
  }

  return (
    <div className="mx-auto max-w-[420px] px-5 py-14">
      <div className="perforated-top rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-7 shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
        <h2 className="mb-1.5 text-xl font-bold">Forgot password</h2>
        {submitted ? (
          <div className="rounded-xl bg-[#fbeec2] p-5 text-sm text-[#7a5206]">
            If that number has an account, a reset request has been queued. An admin will generate a temporary
            password and reach out to you directly to share it — we don&apos;t have automated SMS/email set up yet,
            so this step is manual for now.
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-[#55614f]">
              Enter the phone number on your account. We don&apos;t send automated resets yet, so an admin will
              generate a temporary password and contact you with it.
            </p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile number"
                className="rounded-[10px] border border-[#e6d7ae] px-3.5 py-3 text-sm"
              />
              <button
                disabled={loading}
                className="rounded-xl bg-[#0e7a52] py-3 font-bold text-white hover:bg-[#0a5c3e] disabled:opacity-60"
              >
                {loading ? "Submitting…" : "Request reset"}
              </button>
            </form>
          </>
        )}
        <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-[#0e7a52]">
          Back to log in →
        </Link>
      </div>
    </div>
  );
}
