"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";
import LogoMark from "./logo-mark";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/offers", label: "Offers" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/wallet", label: "Wallet" },
  { href: "/leaderboard", label: "Leaderboard" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { status } = useSession();
  const [points, setPoints] = useState<number | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/wallet")
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setPoints(d.balance ?? 0);
          setIsAdmin(Boolean(d.isAdmin));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [status, pathname]);

  const links = isAdmin ? [...LINKS, { href: "/admin/payouts", label: "Admin" }] : LINKS;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e3d6b4] bg-[#f1e8d4]/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-[19px] text-[#2a2319]">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#1f4035]">
            <LogoMark size={20} />
          </span>
          EarnTogether
        </Link>

        <div className="hidden gap-1 rounded-full border border-[#e3d6b4] bg-white p-1 sm:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                pathname === l.href ? "bg-[#a23b2e] text-white" : "text-[#6b5a3f] hover:text-[#2a2319]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {status === "authenticated" ? (
            <>
              <span className="whitespace-nowrap rounded-full bg-[#e2e8d2] px-3.5 py-1.5 text-sm font-bold text-[#1f4035]">
                ★ {points ?? "…"} pts
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded-full border border-[#e3d6b4] px-3.5 py-1.5 text-sm font-semibold text-[#6b5a3f] hover:border-[#a23b2e] hover:text-[#2a2319]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-[#6b5a3f] hover:text-[#2a2319]">
                Log in
              </Link>
              <Link href="/signup" className="rounded-full bg-[#a23b2e] px-4 py-1.5 text-sm font-bold text-white hover:bg-[#7e2a20]">
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
      <div className="flex justify-center gap-1 border-t border-[#e3d6b4] bg-white px-2 py-1.5 sm:hidden">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              pathname === l.href ? "bg-[#a23b2e] text-white" : "text-[#6b5a3f]"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
