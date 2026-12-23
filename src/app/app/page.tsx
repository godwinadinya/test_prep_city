"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { SUBJECTS } from "@/lib/content";
import { Progress } from "@/components/ui";
import { Skeleton } from "@/components/loading";
import { DummyBadge } from "@/components/admin/dummy-badge";
import Leaderboards from "@/components/Leaderboards";
import {
  parsePredicted,
  useGamification,
  useMe,
  useMySubjectIds,
  useOverview,
  usePlannerToday,
  useSubjectCatalog,
  type PlanAction,
} from "@/lib/student-api";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

// ASSUMPTION: only the "diagnostic" kind has been seen so far. Other kinds fall back to the Lesson Center.
// DUMMY: the lesson, practice and mock pages still run on the demo store, so those links open the existing pages.
function actionHref(a: PlanAction): string {
  switch (a.kind) {
    case "diagnostic": return "/app/cbt/start?type=diagnostic";
    case "practice": return "/app/question-bank";
    case "mock": return "/app/cbt";
    default: return "/app/lessons";
  }
}

function StatCard({ label, loading, error, retry, children }: { label: string; loading: boolean; error: unknown; retry: () => void; children: ReactNode }) {
  return (
    <div className="card dark:text-white">
      <p className="text-xs uppercase text-neutral-500">{label}</p>
      {loading ? (
        <div className="mt-2 space-y-2"><Skeleton className="h-8 w-20" /><Skeleton className="h-3 w-28" /></div>
      ) : error ? (
        <div className="mt-2">
          <p className="text-sm text-neutral-500">Couldn&apos;t load.</p>
          <button type="button" onClick={retry} className="mt-1 text-xs underline">Try again</button>
        </div>
      ) : children}
    </div>
  );
}

// The server gives days left. The date is worked out from today.
function examDateLabel(days: number) {
  return new Date(Date.now() + days * 86400000).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

const big = "text-3xl font-black text-navy-900 dark:text-gold-500";

export default function StudentHome() {
  const me = useMe();
  const gami = useGamification();
  const plan = usePlannerToday();
  const overview = useOverview();
  const mine = useMySubjectIds();
  const catalog = useSubjectCatalog();

  const firstName = me.data?.name?.trim().split(/\s+/)[0];
  const g = gami.data;
  const actions = plan.data?.next_actions ?? [];
  const days = plan.data?.days_to_exam ?? null;
  const predicted = parsePredicted(overview.data?.predicted);
  const target = overview.data?.target_score ?? null;
  const gap = overview.data?.gap_to_target ?? null;
  const needsDiagnostic = actions.some((a) => a.kind === "diagnostic");

  const mySubjects = useMemo(() => {
    const ids = new Set(mine.data?.subject_ids ?? []);
    return (catalog.data ?? [])
      .filter((s) => ids.has(s.id))
      .sort((a, b) => Number(b.is_compulsory) - Number(a.is_compulsory) || a.name.localeCompare(b.name))
      .map((s) => ({ ...s, local: SUBJECTS.find((l) => norm(l.name) === norm(s.name) || norm(l.code) === norm(s.code)) }));
  }, [mine.data, catalog.data]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-navy-900 dark:text-white">
          {firstName ? `Good to see you, ${firstName} 👋` : "Welcome back 👋"}
        </h1>
        <p className="text-sm text-neutral-600 dark:text-white/70">
          {target ? `Target score ${target}/400` : overview.isLoading ? "\u00a0" : "Set a target score in Settings"}
        </p>
      </div>

      {needsDiagnostic ? (
        <div className="rounded-2xl border-l-4 border-gold-500 bg-gold-500/10 p-4">
          <p className="font-bold text-navy-900 dark:text-gold-500">Start with your baseline diagnostic</p>
          <p className="mt-1 text-sm text-neutral-700 dark:text-white/80">
            It sets your starting mastery in all four subjects and unlocks an accurate predicted score.
          </p>
          <Link href="/app/cbt/start?type=diagnostic" className="btn-primary mt-3">Take the diagnostic</Link>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Streak" loading={gami.isLoading && !g} error={gami.error && !g ? gami.error : null} retry={() => gami.mutate()}>
          {g ? (
            <>
              <p className={big}>🔥 {g.streak.current}</p>
              <p className="text-xs text-neutral-500">Best {g.streak.best} · {g.streak.freezes_available} freeze left</p>
              <p className="mt-1 text-xs text-neutral-500">
                Today: {g.daily_goal.questions} of {g.daily_goal.target_questions} questions{g.daily_goal.met ? " ✓" : ""}
              </p>
            </>
          ) : null}
        </StatCard>

        <StatCard label={g ? `XP · Level ${g.level.level}` : "XP"} loading={gami.isLoading && !g} error={gami.error && !g ? gami.error : null} retry={() => gami.mutate()}>
          {g ? (
            <>
              <p className={big}>⚡ {g.xp.toLocaleString()}</p>
              <div className="mt-2"><Progress value={g.level.percent} /></div>
              <p className="mt-1 text-xs text-neutral-500">
                {g.level.name}
                {g.level.next_threshold !== null ? ` · ${Math.max(0, g.level.next_threshold - g.xp)} XP to next level` : ""}
              </p>
            </>
          ) : null}
        </StatCard>

        <StatCard label="Predicted score (estimate)" loading={overview.isLoading && !overview.data} error={overview.error && !overview.data ? overview.error : null} retry={() => overview.mutate()}>
          <p className={big}>{predicted ? predicted.estimate : "—"}</p>
          <p className="text-xs text-neutral-500">
            {predicted ? `Range ${predicted.low}–${predicted.high} / 400` : "Take the diagnostic to unlock"}
          </p>
        </StatCard>

        <StatCard label="Exam countdown" loading={plan.isLoading && !plan.data} error={plan.error && !plan.data ? plan.error : null} retry={() => plan.mutate()}>
          <p className={big}>{days !== null ? `${Math.max(0, days)}d` : "—"}</p>
          <p className="text-xs text-neutral-500">
            {days !== null
              ? examDateLabel(days)
              : "Add your exam date in Settings"}
          </p>
        </StatCard>
      </div>

      <section className="card dark:text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-black text-navy-900 dark:text-white">Today&apos;s study plan</h2>
          <span className="text-xs text-neutral-500">Next 3 actions · updated after every session</span>
        </div>

        {plan.isLoading && !plan.data ? (
          <div className="mt-4 space-y-3"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
        ) : plan.error && !plan.data ? (
          <div className="mt-4">
            <p className="text-sm font-semibold">Couldn&apos;t load your plan.</p>
            <button type="button" onClick={() => plan.mutate()} className="btn-ghost mt-2 px-3 py-2 text-sm">Try again</button>
          </div>
        ) : actions.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-600 dark:text-white/70">
            Nothing queued right now. Open the <Link href="/app/lessons" className="underline">Lesson Center</Link> or practise a few questions.
          </p>
        ) : (
          <ol className="mt-4 space-y-3">
            {actions.slice(0, 3).map((a, i) => (
              <li key={a.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 dark:border-navy-800">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 font-bold text-white">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{a.title}</p>
                  {a.reason ? <p className="truncate text-xs text-neutral-500">{a.reason}</p> : null}
                </div>
                <Link href={actionHref(a)} className="btn-primary px-3 py-2 text-sm">Start</Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card dark:text-white">
          <h2 className="text-lg font-black text-navy-900 dark:text-white">
            Continue where you left off <DummyBadge label="Not connected yet" />
          </h2>
          {/* DUMMY: lecture progress will come from GET /api/v1/lessons/ once the Lesson Center is connected. */}
          <p className="mt-3 text-sm text-neutral-600 dark:text-white/70">
            Nothing in progress. Open the <Link href="/app/lessons" className="underline">Lesson Center</Link>.
          </p>
          <p className="mt-4 text-sm">
            Gap to target:{" "}
            {gap === null ? (
              <strong className="text-neutral-600 dark:text-white/70">
                {overview.isLoading && !overview.data ? "…" : "take the diagnostic to find out"}
              </strong>
            ) : (
              <strong className={gap > 0 ? "text-amber-700" : "text-green-700"}>
                {gap > 0 ? `${gap} points to go` : "target reached 🎉"}
              </strong>
            )}
          </p>
        </section>

        <section className="card dark:text-white">
          <h2 className="text-lg font-black text-navy-900 dark:text-white">Your four subjects</h2>
          {(mine.isLoading && !mine.data) || (catalog.isLoading && !catalog.data) ? (
            <div className="mt-3 grid grid-cols-2 gap-2"><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>
          ) : (mine.error && !mine.data) || (catalog.error && !catalog.data) ? (
            <div className="mt-3">
              <p className="text-sm font-semibold">Couldn&apos;t load your subjects.</p>
              <button type="button" onClick={() => { mine.mutate(); catalog.mutate(); }} className="btn-ghost mt-2 px-3 py-2 text-sm">Try again</button>
            </div>
          ) : mySubjects.length === 0 ? (
            <p className="mt-3 text-sm text-neutral-600 dark:text-white/70">You haven&apos;t chosen your subjects yet.</p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {mySubjects.map((s) => (
                <Link
                  key={s.id}
                  href={s.local ? `/app/lessons?subject=${s.local.id}` : "/app/lessons"}
                  className="rounded-xl border border-neutral-200 p-3 text-center font-semibold hover:border-navy-900 dark:border-navy-800"
                >
                  {s.local ? <span aria-hidden>{s.local.icon} </span> : null}
                  {s.name}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/app/question-bank" className="btn-ghost px-3 py-2 text-sm">Practice</Link>
            <Link href="/app/cbt" className="btn-ghost px-3 py-2 text-sm">CBT Center</Link>
            <Link href="/app/analytics" className="btn-ghost px-3 py-2 text-sm">Analytics</Link>
          </div>
        </section>
      </div>

      <Leaderboards />
    </div>
  );
}