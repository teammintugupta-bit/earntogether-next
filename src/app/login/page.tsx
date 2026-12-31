"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import GoogleButton from "@/components/google-button";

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
      setError("Invalid phone number or password");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-[420px] px-5 py-14">
      <div className="perforated-top rounded-sm border border-[#2a2319]/15 bg-[#fbf6ea] p-7 text-center shadow-[2px_3px_0_rgba(42,35,25,0.08)]">
        <h2 className="mb-1.5 text-xl font-bold">Log in</h2>
        <p className="mb-5 text-sm text-[#6b5a3f]">
          {justCreated ? "Account created — log in to start earning." : "Welcome back."}
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-left">
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number"
            className="rounded-[10px] border border-[#e3d6b4] px-3.5 py-3 text-sm"
          />
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="rounded-[10px] border border-[#e3d6b4] px-3.5 py-3 text-sm"
          />
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button
            disabled={loading}
            className="mt-1 rounded-xl bg-[#a23b2e] py-3 font-bold text-white hover:bg-[#7e2a20] disabled:opacity-60"
          >
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>
        <GoogleButton />
        <p className="mt-4 text-sm text-[#6b5a3f]">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-[#a23b2e]">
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
