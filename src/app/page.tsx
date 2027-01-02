import Link from "next/link";
import { Suspense } from "react";
import LiveHeroStats, { LiveStatsBanner } from "@/components/live-hero-stats";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-20">
      <div className="grid gap-10 pt-12 pb-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div>
          <h1 className="font-ledger mb-4 text-[2.7rem] leading-[1.12] font-bold tracking-tight text-[#15281f]">
            A passbook for the money you make referring people.
          </h1>
          <p className="mb-7 max-w-md text-[16.5px] leading-relaxed text-[#55614f]">
            Pick a partner offer, get a personal link, and share it on WhatsApp or with your neighbours. Every
            real signup is entered in your ledger the moment it happens — no waiting, no guessing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/offers"
              className="press-stamp rounded-[4px] bg-[#0e7a52] px-6 py-3.5 font-bold text-[#e3f6ec] shadow-[0_3px_0_#0a5c3e] transition-colors hover:bg-[#0a5c3e]"
            >
              Browse offers
            </Link>
            <Link
              href="/dashboard"
              className="press-stamp rounded-[4px] border border-[#15281f]/20 px-6 py-3.5 font-bold text-[#15281f] transition-colors hover:border-[#15281f]/50 hover:bg-white"
            >
              Open my ledger
            </Link>
          </div>
        </div>

        <Suspense fallback={<StatsPlaceholder />}>
          <LiveHeroStats />
        </Suspense>
      </div>

      <div className="mt-14 border-t border-[#15281f]/15 pt-10">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          <Step n="01" color="#0e7a52" title="Pick an offer" desc="Choose from shopping, finance, insurance or learning partners that suit the people you know." />
          <Step n="02" color="#c23c22" title="Share your link" desc="Every offer gives you a unique tracked link. Clicks and signups are logged the moment they happen." />
          <Step n="03" color="#7a5206" title="Earn & redeem" desc="When someone joins through your link, it's entered in your ledger. Convert the balance to cash whenever you like." />
        </div>
      </div>

      <div className="mt-12 grid gap-3 sm:grid-cols-3">
        <Highlight color="#0e7a52" bg="#e3f6ec" title="Real tracking" desc="Every click and signup is logged the instant it happens — nothing to guess at." />
        <Highlight color="#1c4fb0" bg="#e3ecfd" title="No fees, ever" desc="Whatever you earn is yours. Redeem to UPI whenever your balance clears the minimum." />
        <Highlight color="#7a5206" bg="#fbeec2" title="Streaks & badges" desc="Check in daily and invite friends to unlock bonus points and badges on your dashboard." />
      </div>

      <Suspense fallback={null}>
        <LiveStatsBanner />
      </Suspense>
    </div>
  );
}

function StatsPlaceholder() {
  return <div className="skeleton h-[260px] rounded-sm border border-[#15281f]/15" />;
}

function Step({ n, title, desc, color }: { n: string; title: string; desc: string; color: string }) {
  return (
    <div className="flex gap-4">
      <span className="font-mono-ledger shrink-0 text-sm font-bold" style={{ color }}>
        {n}
      </span>
      <div>
        <h3 className="font-ledger mb-1 font-bold text-[#15281f]">{title}</h3>
        <p className="text-sm leading-relaxed text-[#55614f]">{desc}</p>
      </div>
    </div>
  );
}

function Highlight({ color, bg, title, desc }: { color: string; bg: string; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-[#15281f]/10 bg-white p-4" style={{ borderTopWidth: 3, borderTopColor: color }}>
      <div
        className="mb-2 flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold"
        style={{ background: bg, color }}
      >
        ✓
      </div>
      <h4 className="mb-1 font-bold text-[#15281f]">{title}</h4>
      <p className="text-[13px] leading-relaxed text-[#55614f]">{desc}</p>
    </div>
  );
}
