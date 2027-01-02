"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import GoogleButton from "@/components/google-button";
import PasswordInput from "@/components/password-input";

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ref = searchParams.get("ref") ?? undefined;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [otpRequired, setOtpRequired] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/otp-required")
      .then((r) => r.json())
      .then((d) => setOtpRequired(Boolean(d.required)))
      .catch(() => {});
  }, []);

  async function sendOtp() {
    setOtpError(null);
    setSendingOtp(true);
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone }),
    });
    const data = await res.json();
    setSendingOtp(false);
    if (!res.ok) {
      setOtpError(data.error ?? "Could not send code");
      return;
    }
    setOtpSent(true);
    setDevCode(data.devCode ?? null);
  }

  async function verifyOtp() {
    setOtpError(null);
    setVerifyingOtp(true);
    const res = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, code: otpCode }),
    });
    const data = await res.json();
    setVerifyingOtp(false);
    if (!res.ok) {
      setOtpError(data.error ?? "Incorrect code");
      return;
    }
    setOtpVerified(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, password, ref }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong");
      return;
    }
    router.push("/login?created=1");
  }

  return (
    <div className="mx-auto max-w-[420px] px-5 py-14">
      <div className="perforated-top rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea] p-7 text-center shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
        <h2 className="mb-1.5 text-xl font-bold">Create your earner profile</h2>
        <p className="mb-2 text-sm text-[#6b5a3f]">
          Your details are stored securely so your referral links and points stay tied to you.
        </p>
        {ref && (
          <p className="mb-5 rounded-lg bg-[#e2e8d2] px-3 py-2 text-xs font-semibold text-[#1f4035]">
            You were invited by a friend — you&apos;ll both get a bonus once you sign up!
          </p>
        )}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-left">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="rounded-[10px] border border-[#e3d6b4] px-3.5 py-3 text-sm"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number (e.g. 9876543210)"
            className="rounded-[10px] border border-[#e3d6b4] px-3.5 py-3 text-sm"
          />
          <PasswordInput
            value={password}
            onChange={setPassword}
            placeholder="Password (min 6 characters)"
            autoComplete="new-password"
            minLength={6}
          />

          {otpRequired && !otpVerified && (
            <div className="rounded-lg border border-[#e3d6b4] bg-white p-3">
              {!otpSent ? (
                <button
                  type="button"
                  disabled={sendingOtp || !phone}
                  onClick={sendOtp}
                  className="w-full rounded-lg bg-[#1f4035] py-2 text-sm font-bold text-white disabled:opacity-60"
                >
                  {sendingOtp ? "Sending code…" : "Send verification code"}
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-[#6b5a3f]">Enter the 6-digit code sent to {phone}.</p>
                  {devCode && (
                    <p className="rounded bg-[#e2e8d2] px-2 py-1 text-xs font-semibold text-[#1f4035]">
                      No SMS provider configured yet — your code is <span className="font-mono">{devCode}</span>
                    </p>
                  )}
                  <div className="flex gap-1.5">
                    <input
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="flex-1 rounded-lg border border-[#e3d6b4] px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      disabled={verifyingOtp || !otpCode}
                      onClick={verifyOtp}
                      className="rounded-lg bg-[#1f4035] px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
                    >
                      {verifyingOtp ? "Checking…" : "Verify"}
                    </button>
                  </div>
                </div>
              )}
              {otpError && <p className="mt-2 text-xs font-medium text-red-600">{otpError}</p>}
            </div>
          )}
          {otpRequired && otpVerified && (
            <p className="text-xs font-semibold text-[#1f4035]">✓ Phone number verified</p>
          )}

          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button
            disabled={loading || (otpRequired && !otpVerified)}
            className="mt-1 rounded-xl bg-[#a23b2e] py-3 font-bold text-white hover:bg-[#7e2a20] disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Start earning"}
          </button>
        </form>
        <p className="mt-4 text-[11px] leading-snug text-[#9c8f6c]">
          By signing up you agree to our{" "}
          <Link href="/terms" className="underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline">
            privacy policy
          </Link>
          . You earn points only for genuine referrals — no membership fee, ever.
        </p>
        <GoogleButton ref={ref} />
        <p className="mt-4 text-sm text-[#6b5a3f]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#a23b2e]">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
