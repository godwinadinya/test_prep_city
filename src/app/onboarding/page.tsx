"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { NIGERIAN_STATES, SUBJECTS } from "@/lib/content";
import { useStore } from "@/lib/store";
import { api, errorMessage } from "@/lib/api";
import { saveStudentProfile } from "@/lib/student";
import { LoadingButton } from "@/components/loading";
import { DummyBadge } from "@/components/admin/dummy-badge";
import { TargetStep } from "@/components/onboarding/target-step";

type ApiSubject = { id: string; code: string; name: string; is_compulsory: boolean };

const DEFAULT_STATE = NIGERIAN_STATES.find((s) => s.toLowerCase().startsWith("abuja")) ?? NIGERIAN_STATES[0];

// Public, unpaginated list of the launch subjects.
const getSubjects = (path: string) => api<ApiSubject[]>(path, { auth: false });

// The local subject list and the server's list are matched by name or code, because the server's ids are UUIDs.
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
function matchSubject(local: { name: string; code: string }, list: ApiSubject[]) {
  const n = norm(local.name);
  const c = norm(local.code);
  return (
    list.find((a) => norm(a.name) === n) ??
    list.find((a) => norm(a.code) === c) ??
    list.find((a) => {
      const ac = norm(a.code);
      return ac.length >= 3 && (c.startsWith(ac) || n.startsWith(ac));
    })
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const { state, ready, setProfile, setSubjects } = useStore();
  const [step, setStep] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    phone: "",
    nickname: "",
    stateName: DEFAULT_STATE,
    school: "",
    examYear: String(new Date().getFullYear() + 1),
    examDate: "",
    hoursPerWeek: 10,
    targetCourse: "",
    targetInstitution: "",
    targetScore: 250,
  });

  const apiSubjects = useSWR<ApiSubject[]>("/api/v1/subjects/", getSubjects);

  useEffect(() => {
    if (!ready) return;
    if (!state.user) router.replace("/login");
    else if (state.profile.onboardingComplete) router.replace("/app");
    else setForm((f) => ({ ...f, nickname: f.nickname || state.profile.nickname, phone: f.phone || state.user!.phone }));
  }, [ready, state.user, state.profile.onboardingComplete, state.profile.nickname, router]);

  const total = 1 + picked.length;
  const serverEmpty = apiSubjects.data !== undefined && apiSubjects.data.length === 0;

  function go(n: number) {
    setError(null);
    setStep(n);
  }

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]));
  }

  /* Step 1 -> PATCH /students/profile/ */
  async function saveDetails() {
    const hours = Number(form.hoursPerWeek);
    if (!Number.isFinite(hours) || hours < 1 || hours > 60) return setError("Hours per week has to be between 1 and 60.");
    setError(null);
    setSaving(true);
    try {
      await saveStudentProfile({
        state: form.stateName,
        school: form.school.trim() || undefined,
        examYear: Number(form.examYear),
        examDate: form.examDate || undefined, // an empty date would be rejected
        hoursPerWeek: hours,
        nickname: form.nickname.trim() || undefined,
      });
      go(2);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  /* Step 2 -> PUT /students/subjects/ with the compulsory subject first */
  async function saveSubjects() {
    if (apiSubjects.error && !apiSubjects.data) return setError("Couldn't load the subject list from the server. Please try again.");
    const list = apiSubjects.data;
    if (!list) return setError("Still loading the subject list. Try again in a moment.");

    // DUMMY: nothing is seeded on the server yet, so the choice stays on this device only until subjects exist.
    if (list.length === 0) return go(3);

    const wanted = [...SUBJECTS.filter((s) => s.compulsory), ...SUBJECTS.filter((s) => picked.includes(s.id))];
    const ids: string[] = [];
    const unmatched: string[] = [];
    for (const s of wanted) {
      const m = matchSubject(s, list);
      if (m) ids.push(m.id);
      else unmatched.push(s.name);
    }
    if (unmatched.length) return setError(`The server doesn't have a matching subject for: ${unmatched.join(", ")}.`);

    setError(null);
    setSaving(true);
    try {
      await api("/api/v1/students/subjects/", { method: "PUT", body: JSON.stringify({ subject_ids: ids }) });
      go(3);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  /* Step 4: the app still keeps its own "onboarding complete" flag. */
  function finish() {
    setSubjects(picked);
    setProfile({
      nickname: form.nickname || "Scholar",
      state: form.stateName,
      school: form.school,
      examYear: Number(form.examYear),
      examDate: form.examDate,
      hoursPerWeek: Number(form.hoursPerWeek),
      targetCourse: form.targetCourse,
      targetInstitution: form.targetInstitution,
      targetScore: Number(form.targetScore),
      onboardingComplete: true, // DUMMY: the API has no onboarding-complete flag yet, so this lives on this device only
    });
    router.push("/app");
  }

  if (!ready) return null;

  const errorBox = error ? (
    <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800" role="alert">⛔ {error}</p>
  ) : null;

  return (
    <div className="min-h-screen bg-navy-50 py-10 dark:bg-surface-dark">
      <div className="mx-auto max-w-3xl px-4">
        <p className="text-sm font-semibold text-navy-900 dark:text-gold-500">
          Welcome{state.user ? `, ${state.user.name.split(" ")[0]}` : ""} 👋
        </p>
        <h1 className="mt-1 text-3xl font-black text-navy-900 dark:text-white">Set up your UTME plan</h1>

        <ol className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
          {["Your details", "Subjects", "Targets", "Diagnostic"].map((label, i) => (
            <li
              key={label}
              className={
                "rounded-full px-3 py-1 " +
                (step === i + 1 ? "bg-gold-500 text-navy-900" : "bg-white text-navy-900 dark:bg-navy-900 dark:text-white")
              }
            >
              {i + 1}. {label}
            </li>
          ))}
        </ol>

        {step === 1 ? (
          <div className="card mt-5 dark:text-white">
            <h2 className="text-xl font-black text-navy-900 dark:text-white">Step 1 — Your details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {/* DUMMY: neither the profile nor /me/ accepts a phone number yet, so this isn't saved. */}
              <label className="block text-sm font-semibold">Phone number <DummyBadge label="Not saved yet" />
                <input className="field mt-1" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="080..." />
              </label>
              <label className="block text-sm font-semibold">Leaderboard nickname
                <input className="field mt-1" value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
              </label>
              <label className="block text-sm font-semibold">State
                <select className="field mt-1" value={form.stateName} onChange={(e) => setForm({ ...form, stateName: e.target.value })}>
                  {NIGERIAN_STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label className="block text-sm font-semibold">School
                <input className="field mt-1" value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} placeholder="e.g. Command Secondary School" />
              </label>
              <label className="block text-sm font-semibold">Exam year
                <select className="field mt-1" value={form.examYear} onChange={(e) => setForm({ ...form, examYear: e.target.value })}>
                  {[0, 1, 2].map((d) => {
                    const y = new Date().getFullYear() + d;
                    return <option key={y}>{y}</option>;
                  })}
                </select>
              </label>
              <label className="block text-sm font-semibold">Expected exam date
                <input type="date" className="field mt-1" value={form.examDate} onChange={(e) => setForm({ ...form, examDate: e.target.value })} />
              </label>
              <label className="block text-sm font-semibold">Hours available per week
                <input type="number" min={1} max={60} className="field mt-1" value={form.hoursPerWeek} onChange={(e) => setForm({ ...form, hoursPerWeek: Number(e.target.value) })} />
              </label>
            </div>
            {errorBox}
            <LoadingButton type="button" loading={saving} loadingText="Saving…" onClick={saveDetails} className="btn-primary mt-5">
              Continue
            </LoadingButton>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="card mt-5 dark:text-white">
            <h2 className="text-xl font-black text-navy-900 dark:text-white">Step 2 — Choose exactly four subjects</h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-white/70">
              English is compulsory and cannot be removed. Pick three more.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SUBJECTS.map((s) =>
                s.compulsory ? (
                  <div key={s.id} className="rounded-xl border-2 border-gold-500 bg-gold-500/10 p-4 text-center">
                    <div className="text-2xl" aria-hidden>{s.icon}</div>
                    <p className="mt-1 font-bold text-navy-900 dark:text-white">{s.name}</p>
                    <p className="text-xs font-bold text-gold-600">Compulsory</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => toggle(s.id)}
                    aria-pressed={picked.includes(s.id)}
                    className={
                      "rounded-xl border-2 p-4 text-center " +
                      (picked.includes(s.id)
                        ? "border-navy-900 bg-navy-900 text-white"
                        : "border-neutral-200 bg-white text-navy-900 dark:border-navy-800 dark:bg-navy-900/50 dark:text-white")
                    }
                  >
                    <div className="text-2xl" aria-hidden>{s.icon}</div>
                    <p className="mt-1 font-bold">{s.name}</p>
                  </button>
                ),
              )}
            </div>
            <p className="mt-3 text-sm font-semibold" aria-live="polite">{total} of 4 selected</p>
            {serverEmpty ? (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
                Subjects haven&apos;t been set up on the server yet, so your choice is only kept on this device for now.
              </p>
            ) : null}
            {errorBox}
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => go(1)} className="btn-ghost">Back</button>
              <LoadingButton
                type="button"
                loading={saving}
                loadingText="Saving…"
                disabled={total !== 4}
                onClick={saveSubjects}
                className="btn-primary"
              >
                Continue
              </LoadingButton>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="card mt-5 dark:text-white">
            <h2 className="text-xl font-black text-navy-900 dark:text-white">Step 3 — Your target</h2>
            <div className="mt-4">
              <TargetStep
                initialScore={form.targetScore}
                onBack={() => go(2)}
                onSaved={(t) => {
                  setForm((f) => ({
                    ...f,
                    targetCourse: t.courseName,
                    targetInstitution: t.institutionName,
                    targetScore: t.score,
                  }));
                  go(4);
                }}
              />
            </div>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="card mt-5 dark:text-white">
            <h2 className="text-xl font-black text-navy-900 dark:text-white">Step 4 — Baseline diagnostic</h2>
            <p className="mt-2 text-neutral-600 dark:text-white/75">
              Finish setup and we will take you to your dashboard, where the diagnostic is the first action in your
              study plan. You may skip it once — we will remind you.
            </p>
            <button type="button" onClick={finish} className="btn-primary mt-5 w-full">Finish setup</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}