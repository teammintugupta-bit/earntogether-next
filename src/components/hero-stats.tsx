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
        { opacity: 0, y: 24, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" }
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
    <div ref={cardRef} className="rounded-[20px] border border-[#ece6dd] bg-white p-6 shadow-[0_2px_10px_rgba(35,31,26,0.06),0_10px_30px_rgba(35,31,26,0.04)]">
      <div className="mb-1 text-xs font-bold tracking-wide text-[#6b6459] uppercase">Live platform stats</div>
      {rows.map((row) => (
        <div key={row.key} className="flex items-center justify-between border-b border-dashed border-[#ece6dd] py-3 last:border-none">
          <span className="text-[13.5px] text-[#6b6459]">{row.label}</span>
          <span
            ref={(el) => {
              counterRefs.current[row.key] = el;
            }}
            className="text-lg font-extrabold"
          >
            0
          </span>
        </div>
      ))}
    </div>
  );
}
