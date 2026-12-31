import Link from "next/link";
import { Suspense } from "react";
import LiveHeroStats, { LiveStatsBanner } from "@/components/live-hero-stats";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-5 pb-20">
      <div className="grid gap-10 pt-12 pb-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div>
          <h1 className="font-ledger mb-4 text-[2.7rem] leading-[1.12] font-bold tracking-tight text-[#2a2319]">
            A passbook for the money you make referring people.
          </h1>
          <p className="mb-7 max-w-md text-[16.5px] leading-relaxed text-[#6b5a3f]">
            Pick a partner offer, get a personal link, and share it on WhatsApp or with your neighbours. Every
            real signup is entered in your ledger the moment it happens — no waiting, no guessing.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/offers"
              className="rounded-[4px] bg-[#a23b2e] px-6 py-3.5 font-bold text-[#f3ddd3] hover:bg-[#7e2a20]"
            >
              Browse offers
            </Link>
            <Link
              href="/dashboard"
              className="rounded-[4px] border border-[#2a2319]/20 px-6 py-3.5 font-bold text-[#2a2319] hover:border-[#2a2319]/50"
            >
              Open my ledger
            </Link>
          </div>
        </div>

        <Suspense fallback={<StatsPlaceholder />}>
          <LiveHeroStats />
        </Suspense>
      </div>

      <div className="mt-14 border-t border-[#2a2319]/15 pt-10">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-3">
          <Step n="01" title="Pick an offer" desc="Choose from shopping, finance, insurance or learning partners that suit the people you know." />
          <Step n="02" title="Share your link" desc="Every offer gives you a unique tracked link. Clicks and signups are logged the moment they happen." />
          <Step n="03" title="Earn & redeem" desc="When someone joins through your link, it's entered in your ledger. Convert the balance to cash whenever you like." />
        </div>
      </div>

      <Suspense fallback={null}>
        <LiveStatsBanner />
      </Suspense>
    </div>
  );
}

function StatsPlaceholder() {
  return <div className="h-[260px] animate-pulse rounded-sm border border-[#2a2319]/15 bg-[#e3d6b4]/40" />;
}

function Step({ n, title, desc }: { n: string; title: string; desc: string }) {
  return (
    <div className="flex gap-4">
      <span className="font-mono-ledger shrink-0 text-sm text-[#a23b2e]">{n}</span>
      <div>
        <h3 className="font-ledger mb-1 font-bold text-[#2a2319]">{title}</h3>
        <p className="text-sm leading-relaxed text-[#6b5a3f]">{desc}</p>
      </div>
    </div>
  );
}
