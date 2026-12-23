"use client";

import Link from "next/link";
import { useState } from "react";
import { Skeleton } from "@/components/loading";
import { parseBoard, useLeaderboard, type Board, type BoardRow, type Period } from "@/lib/student-api";

const BOARDS: [Board, string][] = [["xp", "XP board"], ["mock", "Verified mock scores"]];
const PERIODS: [Period, string][] = [["weekly", "This week"], ["monthly", "This month"], ["all", "All time"]];

function Row({ r, board }: { r: BoardRow; board: Board }) {
  return (
    <li
      className={
        "flex items-center gap-3 rounded-xl border p-3 " +
        (r.me ? "border-gold-500 bg-gold-500/10" : "border-neutral-200 dark:border-navy-800")
      }
    >
      <span className="w-8 text-center font-black text-navy-900 dark:text-white">{r.rank}</span>
      <span className="text-xl" aria-hidden>{r.avatar}</span>
      <span className="flex-1 font-semibold">{r.name}{r.me ? " (you)" : ""}</span>
      <span className="font-bold text-navy-900 dark:text-gold-500">{board === "mock" ? `${r.value}/400` : `${r.value.toLocaleString()} XP`}</span>
    </li>
  );
}

export default function Leaderboards() {
  const [board, setBoard] = useState<Board>("xp");
  const [period, setPeriod] = useState<Period>("weekly");
  const { data, error, isLoading, mutate } = useLeaderboard(board, period);
  const { rows, me } = parseBoard(data);
  const meInTop = !!me && rows.some((r) => r.me);

  const pill = (on: boolean, gold = false) =>
    "rounded-full px-3 py-1 font-semibold " +
    (on
      ? gold ? "bg-gold-500 text-navy-900" : "bg-navy-900 text-white"
      : "border border-navy-900 text-navy-900 dark:border-gold-500 dark:text-gold-500");

  return (
    <section className="card dark:text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-black text-navy-900 dark:text-white">Leaderboards</h2>
        <div className="flex flex-wrap gap-2 text-sm">
          {BOARDS.map(([v, l]) => (
            <button key={v} type="button" onClick={() => setBoard(v)} aria-pressed={board === v} className={pill(board === v)}>{l}</button>
          ))}
        </div>
      </div>

      {board === "xp" ? (
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {PERIODS.map(([v, l]) => (
            <button key={v} type="button" onClick={() => setPeriod(v)} aria-pressed={period === v} className={pill(period === v, true)}>{l}</button>
          ))}
        </div>
      ) : null}

      <div className="mt-4">
        {isLoading && !data ? (
          <div className="space-y-2"><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /><Skeleton className="h-12 w-full" /></div>
        ) : error && !data ? (
          <div>
            <p className="text-sm font-semibold">Couldn&apos;t load the board.</p>
            <button type="button" onClick={() => mutate()} className="btn-ghost mt-2 px-3 py-2 text-sm">Try again</button>
          </div>
        ) : rows.length === 0 && !me ? (
          <p className="text-sm text-neutral-600 dark:text-white/70">
            {board === "xp" ? "No one is on this board yet. Practise or watch a lecture to earn XP and appear here." : "No verified mock scores yet. Finish a full mock to appear here."}
          </p>
        ) : (
          <ol className="space-y-2">
            {rows.map((r) => <Row key={r.key} r={r} board={board} />)}
            {me && !meInTop ? (
              <>
                <li aria-hidden className="text-center text-neutral-400">⋯</li>
                <Row r={me} board={board} />
              </>
            ) : null}
          </ol>
        )}
      </div>

      <p className="mt-3 text-xs text-neutral-500">
        Students appear by nickname and avatar only. Full name and school are never public.{" "}
        <Link href="/app/settings" className="underline">Opt out in Settings</Link>
      </p>
    </section>
  );
}