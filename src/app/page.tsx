import Link from "next/link";
import { Suspense } from "react";
import LiveHeroStats, { LiveStatsBanner } from "@/components/live-hero-stats";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-20">
      <div className="grid gap-10 pt-12 pb-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <span className="mb-4 inline-block rounded-full bg-[#fdece0] px-3 py-1.5 text-[12.5px] font-bold tracking-wide text-[#b24f1d]">
            NO INVESTMENT · WORK FROM HOME
          </span>
          <h1 className="mb-3.5 text-[2.5rem] leading-[1.1] font-extrabold tracking-tight">
            Earn by sharing offers people already want.
          </h1>
          <p className="mb-6 max-w-md text-[16.5px] text-[#6b6459]">
            Pick a partner offer, get your personal link, and share it on WhatsApp, Instagram or with your
            neighbours. Every real signup through your link earns you points you can redeem for cash.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/offers"
              className="rounded-xl bg-[#d1692f] px-6 py-3.5 font-bold text-white shadow-[0_6px_16px_rgba(209,105,47,0.3)] hover:bg-[#b24f1d]"
            >
              Browse offers
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-[#ece6dd] bg-white px-6 py-3.5 font-bold hover:border-[#d1692f]"
            >
              See my earnings
            </Link>
          </div>
        </div>

        <Suspense fallback={<StatsPlaceholder />}>
          <LiveHeroStats />
        </Suspense>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        <Step num={1} title="Pick an offer" desc="Choose from shopping, finance, insurance or learning partners that suit the people you know." />
        <Step num={2} title="Share your link" desc="Every offer gives you a unique tracked link. Clicks and signups are logged in real time." />
        <Step num={3} title="Earn & redeem" desc="When someone joins through your link, points land in your wallet. Convert to cash whenever you like." />
      </div>

      <Suspense fallback={null}>
        <LiveStatsBanner />
      </Suspense>
    </div>
  );
}

function StatsPlaceholder() {
  return (
    <div className="h-[220px] animate-pulse rounded-[20px] border border-[#ece6dd] bg-white" />
  );
}

function Step({ num, title, desc }: { num: number; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-[#ece6dd] bg-white p-5">
      <div className="mb-3.5 flex h-8.5 w-8.5 items-center justify-center rounded-[10px] bg-[#fdece0] font-extrabold text-[#b24f1d]">
        {num}
      </div>
      <h3 className="mb-1.5 font-bold">{title}</h3>
      <p className="text-sm text-[#6b6459]">{desc}</p>
    </div>
  );
}
