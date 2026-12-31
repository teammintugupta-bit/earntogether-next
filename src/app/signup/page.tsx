"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, password }),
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
      <div className="rounded-[20px] border border-[#ece6dd] bg-white p-7 text-center shadow-[0_2px_10px_rgba(35,31,26,0.06),0_10px_30px_rgba(35,31,26,0.04)]">
        <h2 className="mb-1.5 text-xl font-bold">Create your earner profile</h2>
        <p className="mb-5 text-sm text-[#6b6459]">
          Your details are stored securely so your referral links and points stay tied to you.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 text-left">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="rounded-[10px] border border-[#ece6dd] px-3.5 py-3 text-sm"
          />
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number (e.g. 9876543210)"
            className="rounded-[10px] border border-[#ece6dd] px-3.5 py-3 text-sm"
          />
          <input
            required
            type="password"
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password (min 6 characters)"
            className="rounded-[10px] border border-[#ece6dd] px-3.5 py-3 text-sm"
          />
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
          <button
            disabled={loading}
            className="mt-1 rounded-xl bg-[#d1692f] py-3 font-bold text-white hover:bg-[#b24f1d] disabled:opacity-60"
          >
            {loading ? "Creating account…" : "Start earning"}
          </button>
        </form>
        <p className="mt-4 text-sm text-[#6b6459]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#d1692f]">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
