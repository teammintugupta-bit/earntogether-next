"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/offers", label: "Offers" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/wallet", label: "Wallet" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [points, setPoints] = useState<number | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/wallet")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setPoints(d.balance ?? 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [status, pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-[#ece6dd] bg-[#faf8f5]/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-[19px] text-[#231f1a]">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#2f7d5e] text-[13px] font-extrabold text-[#ffd9ba]">
            ET
          </span>
          EarnTogether
        </Link>

        <div className="hidden gap-1 rounded-full border border-[#ece6dd] bg-white p-1 sm:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                pathname === l.href ? "bg-[#d1692f] text-white" : "text-[#6b6459] hover:text-[#231f1a]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {status === "authenticated" ? (
            <>
              <span className="whitespace-nowrap rounded-full bg-[#e4f3ec] px-3.5 py-1.5 text-sm font-bold text-[#2f7d5e]">
                ★ {points ?? "…"} pts
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded-full border border-[#ece6dd] px-3.5 py-1.5 text-sm font-semibold text-[#6b6459] hover:border-[#d1692f] hover:text-[#231f1a]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-[#6b6459] hover:text-[#231f1a]">
                Log in
              </Link>
              <Link href="/signup" className="rounded-full bg-[#d1692f] px-4 py-1.5 text-sm font-bold text-white hover:bg-[#b24f1d]">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
      <div className="flex justify-center gap-1 border-t border-[#ece6dd] bg-white px-2 py-1.5 sm:hidden">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              pathname === l.href ? "bg-[#d1692f] text-white" : "text-[#6b6459]"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
