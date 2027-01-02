"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

type Stats = { users: number; conversions: number; pointsAwarded: number };

export default function HeroStats({ stats }: { stats: Stats }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const counterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
      );
    }
    const values = [stats.users, stats.conversions, stats.pointsAwarded];
    counterRefs.current.forEach((el, i) => {
      if (!el) return;
      const target = values[i];
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 1.1,
        delay: 0.2,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = Math.round(obj.val).toLocaleString("en-IN");
        },
      });
    });
  }, [stats]);

  const rows = [
    { label: "People earning", key: 0 },
    { label: "Tracked referrals", key: 1 },
    { label: "Points awarded", key: 2 },
  ];

  return (
    <div
      ref={cardRef}
      className="perforated-top relative rounded-sm border border-[#15281f]/15 bg-[#fffbf1] px-6 pt-8 pb-6 shadow-[2px_3px_0_rgba(42,35,25,0.08)]"
    >
      <div
        className="absolute -top-3 -right-3 flex h-16 w-16 rotate-[9deg] items-center justify-center rounded-full border-[1.5px] border-[#0e7a52] text-center text-[8.5px] leading-tight font-bold tracking-wide text-[#0e7a52]"
        style={{ fontFamily: "Georgia, serif" }}
        aria-hidden="true"
      >
        ZERO
        <br />
        FEE
      </div>

      <div className="font-ledger mb-3 text-[13px] text-[#55614f]">Ledger — live totals</div>
      {rows.map((row) => (
        <div key={row.key} className="flex items-baseline justify-between border-b border-dashed border-[#15281f]/20 py-2.5 last:border-none">
          <span className="text-[13.5px] text-[#55614f]">{row.label}</span>
          <span
            ref={(el) => {
              counterRefs.current[row.key] = el;
            }}
            className="font-mono-ledger text-lg font-bold text-[#15281f]"
          >
            0
          </span>
        </div>
      ))}
    </div>
  );
}
