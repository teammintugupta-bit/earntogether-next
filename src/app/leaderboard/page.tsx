"use client";

import { useEffect, useState } from "react";

type Row = { rank: number; name: string; points: number };

export default function LeaderboardPage() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((d) => setRows(d.leaderboard))
      .catch(() => setRows([]));
  }, []);

  const medal = (rank: number) => (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : null);

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <div className="mb-5 flex items-baseline justify-between">
        <h2 className="text-xl font-bold">Top earners</h2>
        <span className="text-[13.5px] text-[#6b5a3f]">All-time points earned</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e3d6b4] bg-white">
        {!rows ? (
          <div className="px-4 py-10 text-center text-[#6b5a3f]">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-10 text-center text-[#6b5a3f]">
            No one has earned points yet — be the first on the board!
          </div>
        ) : (
          <ul>
            {rows.map((r) => (
              <li
                key={r.rank}
                className="flex items-center justify-between border-b border-[#e3d6b4] px-5 py-3.5 last:border-none"
              >
                <div className="flex items-center gap-3">
                  <span className="w-7 text-center text-sm font-extrabold text-[#6b5a3f]">
                    {medal(r.rank) ?? r.rank}
                  </span>
                  <span className="font-semibold">{r.name}</span>
                </div>
                <span className="font-bold text-[#1f4035]">{r.points} pts</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-[#6b5a3f]">
        Names are partially masked for privacy. Climb the board by referring more people and checking in daily.
      </p>
    </div>
  );
}
