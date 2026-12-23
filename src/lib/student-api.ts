"use client";

import useSWR from "swr";
import { api } from "./api";
import type { Me } from "./use-auth";

/* One place for the student-side reads. Every component that needs the same data uses the same SWR key,
   so the browser makes one request and shares the answer. */

const OPTS = { revalidateOnFocus: false, dedupingInterval: 30_000, errorRetryCount: 2 } as const;
const read = <T,>(path: string) => api<T>(path);

/* ------------------------------------------------------------------- Types */

export type Gamification = {
  xp: number;
  level: { level: number; name: string; next_threshold: number | null; percent: number };
  streak: { current: number; best: number; freezes_available: number };
  daily_goal: { target_questions: number; questions: number; lessons: number; met: boolean };
  recent_badges: unknown[];
};

export type PlanAction = {
  id: string;
  kind: string; // "diagnostic" is the only kind seen so far
  title: string;
  reason: string;
  status: string;
  subject: unknown;
  topic: unknown;
  lesson: unknown;
};

export type PlannerToday = { next_actions: PlanAction[]; days_to_exam: number | null };

export type Overview = {
  predicted: unknown; // null until the diagnostic is done. The filled-in shape isn't documented yet.
  target_score: number | null;
  baseline_score: number | null;
  change_since_baseline: number | null;
  gap_to_target: number | null;
};

export type ApiSubject = { id: string; code: string; name: string; is_compulsory: boolean };

export type Board = "xp" | "mock";
export type Period = "weekly" | "monthly" | "all";
export type LeaderboardResponse = { period?: string; top?: unknown[]; me?: unknown };

/* ------------------------------------------------------------------- Hooks */

export const useMe = () => useSWR<Me>("/api/v1/me/", read<Me>, OPTS);
export const useGamification = () => useSWR<Gamification>("/api/v1/gamification/me/", read<Gamification>, OPTS);
export const usePlannerToday = () => useSWR<PlannerToday>("/api/v1/planner/today/", read<PlannerToday>, OPTS);
export const useOverview = () => useSWR<Overview>("/api/v1/analytics/overview/", read<Overview>, OPTS);
export const useMySubjectIds = () =>
  useSWR<{ subject_ids: string[] }>("/api/v1/students/subjects/", read<{ subject_ids: string[] }>, OPTS);

// Public list of the launch subjects (not paginated). It changes rarely, so it's cached longer.
export const useSubjectCatalog = () =>
  useSWR<ApiSubject[]>("/api/v1/subjects/", (p: string) => api<ApiSubject[]>(p, { auth: false }), {
    ...OPTS,
    dedupingInterval: 300_000,
  });

export const useLeaderboard = (board: Board, period: Period) =>
  useSWR<LeaderboardResponse>(
    `/api/v1/leaderboards/?board=${board}&scope=global&period=${board === "mock" ? "all" : period}`,
    read<LeaderboardResponse>,
    OPTS,
  );

/* ----------------------------------------------------------------- Parsers */

// ASSUMPTION: the filled-in prediction isn't documented. A number, or an object with estimate (or score) and low/high.
export function parsePredicted(p: unknown): { estimate: number; low: number; high: number } | null {
  if (typeof p === "number") return { estimate: p, low: p, high: p };
  if (p && typeof p === "object") {
    const o = p as Record<string, unknown>;
    const num = (k: string) => (typeof o[k] === "number" ? (o[k] as number) : null);
    const estimate = num("estimate") ?? num("score") ?? num("predicted") ?? num("value");
    if (estimate === null) return null;
    return { estimate, low: num("low") ?? num("min") ?? estimate, high: num("high") ?? num("max") ?? estimate };
  }
  return null;
}

export type BoardRow = { key: string; rank: number; name: string; avatar: string; value: number; me: boolean };

// ASSUMPTION: entries aren't documented (the board was empty). This accepts the usual names for each field.
function toRow(x: unknown, i: number, forceMe = false): BoardRow | null {
  if (!x || typeof x !== "object") return null;
  const o = x as Record<string, unknown>;
  const str = (...k: string[]) => k.map((n) => o[n]).find((v) => typeof v === "string" && v) as string | undefined;
  const num = (...k: string[]) => k.map((n) => o[n]).find((v) => typeof v === "number") as number | undefined;
  const name = str("nickname", "display_name", "name") ?? "Student";
  return {
    key: `${str("id", "user_id") ?? name}-${i}`,
    rank: num("rank", "position") ?? i + 1,
    name,
    avatar: str("avatar", "emoji") ?? "",
    value: num("xp", "score", "points", "best_score", "total") ?? 0,
    me: forceMe || o.is_me === true || o.me === true,
  };
}

export function parseBoard(data: LeaderboardResponse | undefined): { rows: BoardRow[]; me: BoardRow | null } {
  const rows = (data?.top ?? []).map((x, i) => toRow(x, i)).filter((r): r is BoardRow => r !== null);
  const me = data?.me ? toRow(data.me, rows.length, true) : null;
  return { rows: rows.map((r) => (me && r.rank === me.rank ? { ...r, me: true } : r)), me };
}