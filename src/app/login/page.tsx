"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import GoogleButton from "@/components/google-button";
import PasswordInput from "@/components/password-input";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const justCreated = params.get("created");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await signIn("credentials", { phone, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      setError(
        res.code === "locked"
          ? "Too many attempts. Try again in a few minutes, or reset your password."
          : "Invalid phone number or password"
      );
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-[420px] px-5 py-14">
      <div className="perforated-top rounded-sm border border-[#15281f]/15 bg-[#fffbf1] p-7 text-center shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
        <h2 className="mb-1.5 text-xl font-bold">Log in</h2>
        <p className="mb-5 text-sm text-[#55614f]">
          {justCreated ? "Account created — log in to start earning." : "Welcome back."}
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-left">
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number"
            className="rounded-[10px] border border-[#e6d7ae] px-3.5 py-3 text-sm"
          />
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
          <Link href="/forgot-password" className="-mt-1 text-xs font-semibold text-[#0e7a52]">
            Forgot password?
          </Link>
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button
            disabled={loading}
            className="mt-1 rounded-xl bg-[#0e7a52] py-3 font-bold text-white hover:bg-[#0a5c3e] disabled:opacity-60"
          >
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
        <GoogleButton />
        <p className="mt-4 text-sm text-[#55614f]">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-[#0e7a52]">
            Create a profile
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
