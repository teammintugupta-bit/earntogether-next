"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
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
  const pointsRef = useRef<HTMLSpanElement>(null);
  const prevPoints = useRef<number | null>(null);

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

  // Count the points pill up/down to its new value instead of snapping,
  // so a credited referral visibly ticks the balance rather than just
  // replacing a number.
  useEffect(() => {
    if (points == null || !pointsRef.current) return;
    const from = prevPoints.current ?? points;
    const obj = { val: from };
    const tween = gsap.to(obj, {
      val: points,
      duration: 0.7,
      ease: "power2.out",
      onUpdate: () => {
        if (pointsRef.current) pointsRef.current.textContent = Math.round(obj.val).toLocaleString("en-IN");
      },
    });
    prevPoints.current = points;
    return () => {
      tween.kill();
    };
  }, [points]);

  const links = isAdmin ? [...LINKS, { href: "/admin", label: "Admin" }] : LINKS;

  return (
    <header className="sticky top-0 z-50 border-b border-[#e6d7ae] bg-[#f7f0dd]/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 font-extrabold text-[19px] text-[#15281f]">
          <LogoMark size={30} />
          EarnTogether
        </Link>

        <div className="hidden gap-1 rounded-full border border-[#e6d7ae] bg-white p-1 sm:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 ${
                pathname === l.href
                  ? "bg-[#0e7a52] text-white shadow-[0_2px_8px_rgba(14,122,82,0.35)]"
                  : "text-[#55614f] hover:bg-[#f7f0dd] hover:text-[#15281f]"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {status === "authenticated" ? (
            <>
              <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#fbeec2] px-3.5 py-1.5 text-sm font-bold text-[#7a5206]">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#e3a530]" aria-hidden="true" />★{" "}
                <span ref={pointsRef}>{points ?? "…"}</span> pts
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="press-stamp rounded-full border border-[#e6d7ae] px-3.5 py-1.5 text-sm font-semibold text-[#55614f] transition-colors hover:border-[#0e7a52] hover:text-[#15281f]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-3.5 py-1.5 text-sm font-semibold text-[#55614f] transition-colors hover:text-[#15281f]">
                Log in
              </Link>
              <Link
                href="/signup"
                className="press-stamp rounded-full bg-[#0e7a52] px-4 py-1.5 text-sm font-bold text-white shadow-[0_2px_8px_rgba(14,122,82,0.3)] transition-colors hover:bg-[#0a5c3e]"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
      <div className="flex justify-center gap-1 border-t border-[#e6d7ae] bg-white px-2 py-1.5 sm:hidden">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              pathname === l.href ? "bg-[#0e7a52] text-white" : "text-[#55614f]"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
