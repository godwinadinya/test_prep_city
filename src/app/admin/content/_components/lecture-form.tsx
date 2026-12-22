"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Lesson, Paginated, Subtopic, Topic } from "@/lib/admin-types";
import { LoadingButton } from "@/components/loading";
import { useRefreshContent, type SetBanner } from "./hooks";
import useSWR from "swr";

// Confirm these with an OPTIONS request on /api/v1/admin/lessons/
const VIDEO_FIELD = "video_url";
const LECTURER_FIELD = "lecturer";

type Subtopic = {
  id: string;
  title: string;
  syllabus_ref: string;
  sort_order: number;
  topic: string;
};

// Only accept a valid https link
function cleanVideoUrl(value: string): string | null {
  try {
    const u = new URL(value.trim());
    const s = u.toString();
    return u.protocol === "https:" && s.length <= 200 ? s : null;
  } catch {
    return null;
  }
}

export function LectureForm({
  topics,
  lessons,
  setBanner,
}: {
  topics: Topic[];
  lessons: Lesson[];
  setBanner: SetBanner;
}) {
  const refresh = useRefreshContent();

  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [lecturer, setLecturer] = useState("");
  const [summary, setSummary] = useState("");
  const [transcript, setTranscript] = useState("");
  const [minutes, setMinutes] = useState("12");
  const [freeSample, setFreeSample] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const topic = topicId || topics[0]?.id || "";

  const [subtopicId, setSubtopicId] = useState("");
  const [newSub, setNewSub] = useState("");
  const [addingSub, setAddingSub] = useState(false);

  const { data: subs, mutate: refreshSubs } = useSWR<Paginated<Subtopic>>(
    topic ? `/api/v1/admin/subtopics/?topic=${topic}&page_size=200` : null,
    (url: string) => api<Paginated<Subtopic>>(url),
    { revalidateOnFocus: false },
  );
  const subtopics = subs?.results ?? [];

  async function addSubtopic() {
    const title = newSub.trim();
    if (!title || !topic || addingSub) return;
    setAddingSub(true);
    setError(null);
    try {
      const created = await api<Subtopic>("/api/v1/admin/subtopics/", {
        method: "POST",
        body: JSON.stringify({
          topic,
          title,
          sort_order: subtopics.length + 1,
        }),
      });
      await refreshSubs();
      setSubtopicId(created.id);
      setNewSub("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAddingSub(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return; // blocks double submits

    const mins = Number(minutes);
    const url = videoUrl.trim() ? cleanVideoUrl(videoUrl) : "";

    if (!topic) return setError("Add a topic first.");
    if (!title.trim()) return setError("Give the lecture a title.");
    if (url === null)
      return setError(
        "Enter a valid https video link (200 characters or fewer).",
      );
    if (!Number.isFinite(mins) || mins < 5 || mins > 25)
      return setError("Duration has to be between 5 and 25 minutes.");

    setError(null);
    setBanner(null);
    setSaving(true);

    try {
      const payload: Record<string, unknown> = {
        topic,
        title: title.trim(),
        summary: summary.trim(),
        duration_seconds: Math.round(mins * 60),
        transcript: transcript.trim(),
        is_free_sample: freeSample,
        sort_order: lessons.filter((l) => l.topic === topic).length + 1,
      };
      if (url) payload[VIDEO_FIELD] = url;
      if (lecturer.trim()) payload[LECTURER_FIELD] = lecturer.trim();
      if (subtopicId) payload.subtopic = subtopicId;
      if (!subtopicId) return setError("Pick a subtopic, or add one.");

      const created = await api<Record<string, unknown>>(
        "/api/v1/admin/lessons/",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );

      // If the server doesn't know a field, it silently ignores it. Catch that here.
      const unknown: string[] = [];
      if (url && created?.[VIDEO_FIELD] === undefined)
        unknown.push(VIDEO_FIELD);
      if (lecturer.trim() && created?.[LECTURER_FIELD] === undefined)
        unknown.push(LECTURER_FIELD);

      if (unknown.length) {
        setBanner({
          kind: "err",
          msg: `Lecture "${title.trim()}" was saved, but the server doesn't have the field ${unknown.map((n) => `"${n}"`).join(" or ")}. Check the names at the top of lecture-form.tsx.`,
        });
      } else {
        setBanner({
          kind: "ok",
          msg: `Lecture "${title.trim()}" created as a draft`,
        });
      }

      setTitle("");
      setVideoUrl("");
      setLecturer("");
      setSummary("");
      setTranscript("");
      setFreeSample(false);

      await refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card space-y-3 dark:text-white" onSubmit={submit}>
      <h2 className="text-lg font-black text-navy-900 dark:text-white">
        New video lecture
      </h2>

      <label className="block text-sm font-semibold">
        Topic
        <select
          className="field mt-1"
          value={topic}
          onChange={(e) => {
            setTopicId(e.target.value);
            setSubtopicId("");
          }}
        >
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.syllabus_ref ? `${t.syllabus_ref} · ` : ""}
              {t.title}
            </option>
          ))}
        </select>
      </label>

      <div>
        <label className="block text-sm font-semibold">
          Subtopic
          <select
            className="field mt-1"
            value={subtopicId}
            onChange={(e) => setSubtopicId(e.target.value)}
          >
            <option value="">
              {subtopics.length ? "Select a subtopic" : "No subtopics yet"}
            </option>
            {subtopics.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-2 flex gap-2">
          <input
            className="field"
            placeholder="New subtopic name"
            value={newSub}
            maxLength={200}
            onChange={(e) => setNewSub(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSubtopic();
              }
            }}
          />
          <button
            type="button"
            className="btn-ghost shrink-0"
            disabled={addingSub || !newSub.trim()}
            onClick={addSubtopic}
          >
            {addingSub ? "Adding…" : "Add"}
          </button>
        </div>
      </div>

      <label className="block text-sm font-semibold">
        Title
        <input
          className="field mt-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
        />
      </label>

      <label className="block text-sm font-semibold">
        Video link
        <input
          type="url"
          inputMode="url"
          placeholder="https://..."
          className="field mt-1"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
        />
      </label>

      <label className="block text-sm font-semibold">
        Lecturer
        <input
          className="field mt-1"
          value={lecturer}
          onChange={(e) => setLecturer(e.target.value)}
          maxLength={250}
        />
      </label>

      <label className="block text-sm font-semibold">
        Duration (minutes)
        <input
          type="number"
          min={5}
          max={25}
          className="field mt-1"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
        />
      </label>

      <label className="block text-sm font-semibold">
        Summary
        <textarea
          rows={2}
          className="field mt-1"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </label>

      <label className="block text-sm font-semibold">
        Transcript
        <textarea
          rows={3}
          className="field mt-1"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
        />
      </label>

      <label className="flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          className="h-4 w-4"
          checked={freeSample}
          onChange={(e) => setFreeSample(e.target.checked)}
        />
        Free sample (visible on the free plan)
      </label>

      <p className="text-xs text-neutral-500 dark:text-white/60">
        Saved as a draft. Publishing checks for captions, a transcript, a
        summary and check questions, and tells you what&apos;s missing.
      </p>

      {error ? (
        <p className="text-sm font-semibold text-red-700" role="alert">
          ⛔ {error}
        </p>
      ) : null}

      <LoadingButton
        type="submit"
        loading={saving}
        loadingText="Creating…"
        className="btn-primary w-full"
      >
        Create as draft
      </LoadingButton>
    </form>
  );
}
