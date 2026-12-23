"use client";

import { useState } from "react";
import useSWR from "swr";
import { api, errorMessage } from "@/lib/api";
import type { Paginated } from "@/lib/admin-types";
import { useDebounced } from "@/components/admin/use-debounced";
import { LoadingButton } from "@/components/loading";

export type TargetSaved = {
  courseId?: string;
  courseName: string;
  institutionId?: string;
  institutionName: string;
  score: number;
  localOnly?: boolean; // true when a name was typed in, so nothing was saved on the server
};

type Option = { id: string; name: string };

const fetchOptions = (path: string) => api<Paginated<Option>>(path);
const fetchSuggestion = (path: string) => api<{ suggestion?: unknown }>(path);

// Search-as-you-type against the API.
function usePicker(endpoint: string) {
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Option | null>(null);
  const [typedChoice, setTypedChoice] = useState(false); // "use what I typed"
  const q = useDebounced(text.trim(), 300);
  const active = q.length >= 2 && !picked;

  const { data, error, isLoading } = useSWR<Paginated<Option>>(
    active ? `${endpoint}?search=${encodeURIComponent(q)}&page_size=8` : null,
    fetchOptions,
    { revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false, dedupingInterval: 60_000 },
  );

  const options = data?.results ?? [];
  const name = text.trim();
  const waiting = name !== q; // still inside the typing pause
  // Typing a full name that matches a result counts as choosing it.
  const exact = options.find((o) => o.name.toLowerCase() === name.toLowerCase()) ?? null;
  const effective = picked ?? exact;
  const settled = active && !waiting && !isLoading;
  const noMatches = settled && !error && data !== undefined && options.length === 0;
  // DUMMY: a typed-in name isn't linked to anything on the server. Used until the institutions and courses are loaded there.
  const typed = !effective && name.length >= 2 && (typedChoice || noMatches);

  return {
    text,
    options,
    effective,
    typed,
    loading: active && (waiting || isLoading),
    error: settled && error ? errorMessage(error) : null,
    noMatches,
    onChange: (v: string) => {
      setText(v);
      setPicked(null);
      setTypedChoice(false);
    },
    pick: (o: Option) => {
      setText(o.name);
      setPicked(o);
      setTypedChoice(false);
    },
    useTyped: () => setTypedChoice(true),
  };
}
type Picker = ReturnType<typeof usePicker>;

// ASSUMPTION: the suggestion shape isn't documented. A number, or an object holding numbers between 100 and 400.
function parseSuggestion(s: unknown): { low: number; high: number } | null {
  if (typeof s === "number") return { low: s, high: s };
  if (s && typeof s === "object") {
    const nums = Object.values(s as Record<string, unknown>).filter(
      (v): v is number => typeof v === "number" && v >= 100 && v <= 400,
    );
    if (nums.length) return { low: Math.min(...nums), high: Math.max(...nums) };
  }
  return null;
}

// ASSUMPTION: warnings come back as a list under "warnings". Messages may be strings or { message }.
function toWarnings(res: unknown): string[] {
  const w = (res as { warnings?: unknown } | null)?.warnings;
  if (!Array.isArray(w)) return [];
  return w.map((x) => (typeof x === "string" ? x : (x as { message?: string })?.message ?? JSON.stringify(x)));
}

function PickerField({ id, label, placeholder, p }: { id: string; label: string; placeholder: string; p: Picker }) {
  const name = p.text.trim();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <input id={id} className="field" autoComplete="off" value={p.text} onChange={(e) => p.onChange(e.target.value)} placeholder={placeholder} />

      {p.loading ? <p className="mt-1 text-xs text-neutral-600">Searching…</p> : null}

      {!p.effective && !p.typed && p.options.length > 0 ? (
        <>
          <ul className="mt-1 max-h-52 overflow-auto rounded-lg border border-neutral-200 bg-white text-sm shadow dark:border-navy-800 dark:bg-navy-900">
            {p.options.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => p.pick(o)} className="block w-full px-3 py-2 text-left hover:bg-navy-50 dark:hover:bg-navy-800">
                  {o.name}
                </button>
              </li>
            ))}
            <li className="border-t border-neutral-200 dark:border-navy-800">
              <button type="button" onClick={p.useTyped} className="block w-full px-3 py-2 text-left italic hover:bg-navy-50 dark:hover:bg-navy-800">
                Use “{name}” (not in the list)
              </button>
            </li>
          </ul>
          <p className="mt-1 text-xs text-neutral-600">Tap one to select it.</p>
        </>
      ) : null}

      {p.effective ? <p className="mt-1 text-xs font-semibold text-green-700">✓ {p.effective.name}</p> : null}
      {p.typed ? <p className="mt-1 text-xs font-semibold text-amber-800">✎ “{name}” (typed by you, not checked against our list)</p> : null}
      {p.error ? <p className="mt-1 text-xs font-semibold text-red-700">Couldn&apos;t search: {p.error}</p> : null}
      {p.noMatches && !p.effective ? (
        <p className="mt-1 text-xs text-neutral-600">Nothing on our list matches yet, so we&apos;ll use what you typed.</p>
      ) : null}
    </div>
  );
}

export function TargetStep({ initialScore = 250, onBack, onSaved }: { initialScore?: number; onBack: () => void; onSaved: (t: TargetSaved) => void }) {
  const inst = usePicker("/api/v1/institutions/");
  const course = usePicker("/api/v1/courses/");
  const [score, setScore] = useState(String(initialScore));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [pending, setPending] = useState<TargetSaved | null>(null);

  const suggestionKey =
    inst.effective && course.effective ? `/api/v1/targets/suggest/?course=${course.effective.id}&institution=${inst.effective.id}` : null;
  const sug = useSWR(suggestionKey, fetchSuggestion, { revalidateOnFocus: false, shouldRetryOnError: false });
  const suggestion = parseSuggestion(sug.data?.suggestion);
  const localOnly = inst.typed || course.typed;

  // A gentle heads-up when the score is under the suggested one. It never blocks Continue.
  const scoreNow = Number(score);
  const belowSuggestion = !!suggestion && /^\d+$/.test(score.trim()) && scoreNow >= 1 && scoreNow < suggestion.low;

  async function save() {
    const n = Number(score);
    const instOk = inst.effective ?? (inst.typed ? { id: "", name: inst.text.trim() } : null);
    const courseOk = course.effective ?? (course.typed ? { id: "", name: course.text.trim() } : null);

    if (!instOk)
      return setError(inst.options.length ? "Tap an institution in the list, or choose “Use … (not in the list)”." : "Type at least two letters of your institution's name.");
    if (!courseOk)
      return setError(course.options.length ? "Tap a course in the list, or choose “Use … (not in the list)”." : "Type at least two letters of your course's name.");
    if (!/^\d+$/.test(score.trim()) || n < 1 || n > 400) return setError("Enter a target score between 1 and 400.");
    setError(null);

    // DUMMY: the server needs real institution and course ids. With a typed-in name there's nothing to send.
    if (!inst.effective || !course.effective) {
      onSaved({ courseName: courseOk.name, institutionName: instOk.name, score: n, localOnly: true });
      return;
    }

    setSaving(true);
    try {
      const res = await api<unknown>("/api/v1/students/target/", {
        method: "PUT",
        body: JSON.stringify({ course: course.effective.id, institution: inst.effective.id, target_score: n }),
      });
      const saved: TargetSaved = {
        courseId: course.effective.id,
        courseName: course.effective.name,
        institutionId: inst.effective.id,
        institutionName: inst.effective.name,
        score: n,
      };
      const w = toWarnings(res);
      if (w.length) {
        setWarnings(w);
        setPending(saved); // show the heads-up first, then let them continue
      } else {
        onSaved(saved);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (pending) {
    return (
      <div className="space-y-4">
        <p className="font-semibold text-green-800">✅ Target saved.</p>
        <div className="rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-bold">⚠️ Heads up</p>
          <ul className="mt-1 list-disc pl-5">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          <p className="mt-2">You can change your subjects or your target later in Settings.</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => onSaved(pending)}>Continue</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PickerField id="inst" label="Institution" placeholder="Start typing, e.g. Lagos" p={inst} />
      <PickerField id="course" label="Course" placeholder="Start typing, e.g. Medicine" p={course} />

      <div>
        <label htmlFor="score" className="mb-1 block text-sm font-semibold">Target score (out of 400)</label>
        <input id="score" className="field" inputMode="numeric" value={score} onChange={(e) => setScore(e.target.value)} />
        <p className="mt-1 text-xs text-neutral-600">
          {!suggestionKey
            ? "Choose an institution and a course from the list to see a suggested score."
            : sug.isLoading
              ? "Checking cut-off data…"
              : suggestion ? (
                <>
                  Suggested {suggestion.low === suggestion.high ? "target" : "range"}:{" "}
                  <strong>{suggestion.low === suggestion.high ? suggestion.low : `${suggestion.low}–${suggestion.high}`}</strong>{" "}
                  <button type="button" className="underline" onClick={() => setScore(String(suggestion.high))}>Use {suggestion.high}</button>
                </>
              ) : "No cut-off data for this combination yet, so enter your own target."}
        </p>
        {belowSuggestion && suggestion ? (
          <p className="mt-1 text-xs font-semibold text-amber-800" role="status">
            {scoreNow} is lower than the suggested {suggestion.low}. You can still continue.
          </p>
        ) : null}
      </div>

      {localOnly ? (
        <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          Because one of these isn&apos;t on our list yet, your target is only kept on this device for now. You can choose from the
          list later in Settings once it&apos;s added.
        </p>
      ) : null}

      {error ? <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">⛔ {error}</p> : null}

      <div className="flex gap-3">
        <button type="button" className="btn-ghost" onClick={onBack}>Back</button>
        <LoadingButton type="button" loading={saving} loadingText="Saving…" onClick={save} className="btn-primary">Continue</LoadingButton>
      </div>
    </div>
  );
}