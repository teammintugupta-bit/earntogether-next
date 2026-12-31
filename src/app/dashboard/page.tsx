"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

type LinkRow = {
  id: number;
  code: string;
  offerName: string;
  clicks: number;
  conversions: number;
  pointsEarned: number;
};

type Profile = {
  referralCode: string;
  upiId: string | null;
  currentStreak: number;
  longestStreak: number;
  invitesCount: number;
};

type Checkin = { checkedInToday: boolean; currentStreak: number; longestStreak: number };

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const [links, setLinks] = useState<LinkRow[] | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checkin, setCheckin] = useState<Checkin | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadAll = useCallback(() => {
    fetch("/api/links").then((r) => r.json()).then((d) => setLinks(d.links));
    fetch("/api/profile").then((r) => r.json()).then(setProfile);
    fetch("/api/checkin").then((r) => r.json()).then(setCheckin);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") return;
    loadAll();
  }, [status, loadAll]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function doCheckin() {
    setCheckingIn(true);
    const res = await fetch("/api/checkin", { method: "POST" });
    const data = await res.json();
    setCheckingIn(false);
    if (res.ok) {
      setToast(`+${data.pointsAwarded} pts — day ${data.currentStreak} streak!`);
      loadAll();
    } else {
      setToast(data.error ?? "Could not check in");
    }
  }

  function inviteUrl() {
    if (typeof window === "undefined" || !profile) return "";
    return `${window.location.origin}/signup?ref=${profile.referralCode}`;
  }

  function copyInvite() {
    navigator.clipboard?.writeText(inviteUrl()).catch(() => {});
    setToast("Invite link copied");
  }

  if (status === "loading") return null;

  if (status !== "authenticated") {
    return (
      <div className="mx-auto max-w-[420px] px-5 py-14 text-center">
        <div className="rounded-[20px] border border-[#ece6dd] bg-white p-7 shadow-[0_2px_10px_rgba(35,31,26,0.06),0_10px_30px_rgba(35,31,26,0.04)]">
          <h2 className="mb-1.5 text-xl font-bold">Set up your earner profile</h2>
          <p className="mb-5 text-sm text-[#6b6459]">Log in or create a profile to see your referral dashboard.</p>
          <div className="flex gap-2">
            <Link href="/signup" className="flex-1 rounded-xl bg-[#d1692f] py-3 text-center font-bold text-white">
              Sign up
            </Link>
            <Link href="/login" className="flex-1 rounded-xl border border-[#ece6dd] py-3 text-center font-bold">
              Log in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totals = (links ?? []).reduce(
    (acc, l) => ({
      links: acc.links + 1,
      clicks: acc.clicks + l.clicks,
      joins: acc.joins + l.conversions,
      points: acc.points + l.pointsEarned,
    }),
    { links: 0, clicks: 0, joins: 0, points: 0 }
  );

  const badges = [
    { label: "First link", earned: (links?.length ?? 0) >= 1 },
    { label: "5 referrals", earned: totals.joins >= 5 },
    { label: "7-day streak", earned: (profile?.longestStreak ?? 0) >= 7 },
    { label: "Inviter", earned: (profile?.invitesCount ?? 0) >= 1 },
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Your dashboard</h2>
        <span className="text-[13.5px] text-[#6b6459]">Signed in as {session?.user?.name}</span>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-4">
        <Stat n={totals.links} l="Links created" />
        <Stat n={totals.clicks} l="Clicks tracked" />
        <Stat n={totals.joins} l="Successful referrals" />
        <Stat n={totals.points} l="Points earned" />
      </div>

      <div className="mt-5 grid gap-3.5 md:grid-cols-2">
        {/* Daily check-in */}
        <div className="rounded-2xl border border-[#ece6dd] bg-white p-5">
          <h3 className="mb-1 font-bold">Daily check-in</h3>
          <p className="mb-3 text-[13px] text-[#6b6459]">
            {checkin?.currentStreak
              ? `Current streak: ${checkin.currentStreak} day${checkin.currentStreak === 1 ? "" : "s"} (best: ${checkin.longestStreak})`
              : "Check in once a day to build a streak and earn bonus points."}
          </p>
          <button
            onClick={doCheckin}
            disabled={checkingIn || checkin?.checkedInToday}
            className="w-full rounded-[9px] bg-[#231f1a] py-2.5 text-sm font-bold text-white disabled:bg-[#d8d3ca] disabled:text-[#8b8578]"
          >
            {checkin?.checkedInToday ? "Checked in for today ✓" : checkingIn ? "Checking in…" : "Check in now"}
          </button>
        </div>

        {/* Invite friends */}
        <div className="rounded-2xl border border-[#ece6dd] bg-white p-5">
          <h3 className="mb-1 font-bold">Invite friends</h3>
          <p className="mb-3 text-[13px] text-[#6b6459]">
            Earn 50 pts for every friend who joins EarnTogether with your link
            {profile ? ` · ${profile.invitesCount} invited so far` : ""}.
          </p>
          <div className="flex gap-1.5">
            <input
              readOnly
              value={inviteUrl()}
              className="flex-1 rounded-[9px] border border-[#ece6dd] bg-[#faf8f5] px-2.5 py-2 text-xs text-[#6b6459]"
            />
            <button
              onClick={copyInvite}
              className="rounded-[9px] bg-[#231f1a] px-3 py-2 text-xs font-bold text-white hover:bg-black"
            >
              Copy
            </button>
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="mt-3.5 flex flex-wrap gap-2">
        {badges.map((b) => (
          <span
            key={b.label}
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              b.earned ? "bg-[#e4f3ec] text-[#2f7d5e]" : "bg-[#eef1f5] text-[#8b8578]"
            }`}
          >
            {b.earned ? "✓ " : "☐ "}
            {b.label}
          </span>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-[#ece6dd] bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#ece6dd] bg-[#fcfbf9] text-left text-xs font-bold tracking-wide text-[#6b6459] uppercase">
              <th className="px-4 py-3">Offer</th>
              <th className="px-4 py-3">Your link</th>
              <th className="px-4 py-3">Clicks</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Points</th>
            </tr>
          </thead>
          <tbody>
            {!links || links.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-[#6b6459]">
                  No referral links yet — head to Offers to create your first one.
                </td>
              </tr>
            ) : (
              links.map((l) => (
                <tr key={l.id} className="border-b border-[#ece6dd] last:border-none">
                  <td className="px-4 py-3.5 font-semibold">{l.offerName}</td>
                  <td className="px-4 py-3.5 text-xs text-[#6b6459]">/r/{l.code}</td>
                  <td className="px-4 py-3.5">{l.clicks}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        l.conversions > 0 ? "bg-[#e4f3ec] text-[#2f7d5e]" : "bg-[#eef1f5] text-[#5a6472]"
                      }`}
                    >
                      {l.conversions > 0 ? `${l.conversions} joined` : "Waiting"}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-bold">{l.pointsEarned}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 rounded-xl bg-[#231f1a] px-5 py-3 text-sm font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div className="rounded-2xl border border-[#ece6dd] bg-white p-4.5">
      <div className="text-2xl font-extrabold">{n}</div>
      <div className="mt-0.5 text-[13px] text-[#6b6459]">{l}</div>
    </div>
  );
}
