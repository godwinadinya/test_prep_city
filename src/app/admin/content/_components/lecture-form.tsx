"use client";

import { useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Lesson, Topic } from "@/lib/admin-types";
import { LoadingButton } from "@/components/loading";
import { useRefreshContent, type SetBanner } from "./hooks";

// The backend expects this to be a FileField based on the error message.
const VIDEO_FIELD = "video_url"; 
const LECTURER_FIELD = "lecturer";

export function LectureForm({ topics, lessons, setBanner }: { topics: Topic[]; lessons: Lesson[]; setBanner: SetBanner }) {
  const refresh = useRefreshContent();
  
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [lecturer, setLecturer] = useState("");
  const [summary, setSummary] = useState("");
  const [transcript, setTranscript] = useState("");
  const [minutes, setMinutes] = useState("12");
  const [freeSample, setFreeSample] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Ref to clear the file input natively after upload
  const fileInputRef = useRef<HTMLInputElement>(null);

  const topic = topicId || topics[0]?.id || "";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const mins = Number(minutes);
    
    if (!topic) return setError("Add a topic first.");
    if (!title.trim()) return setError("Give the lecture a title.");
    if (!Number.isFinite(mins) || mins < 5 || mins > 25) return setError("Duration has to be between 5 and 25 minutes.");

    setError(null);
    setBanner(null);
    setSaving(true);
    
    try {
      // 1. Build the FormData instead of JSON
      const fd = new FormData();
      fd.append("topic", topic);
      fd.append("title", title.trim());
      fd.append("summary", summary.trim());
      fd.append("duration_seconds", String(Math.round(mins * 60)));
      fd.append("transcript", transcript.trim());
      fd.append("is_free_sample", String(freeSample));
      fd.append("sort_order", String(lessons.filter((l) => l.topic === topic).length + 1));
      
      // Append fields conditionally (Django usually prefers omitting empty fields in multipart)
      if (videoFile) fd.append(VIDEO_FIELD, videoFile);
      if (lecturer.trim()) fd.append(LECTURER_FIELD, lecturer.trim());

      // 2. Send the FormData (api.ts handles the Content-Type header automatically)
      const created = await api<Record<string, unknown>>("/api/v1/admin/lessons/", {
        method: "POST",
        body: fd,
      });

      // If the server doesn't know a field, it silently ignores it. Catch that here.
      const unknown: string[] = [];
      if (videoFile && created?.[VIDEO_FIELD] === undefined && created?.video === undefined) unknown.push(VIDEO_FIELD);
      if (lecturer.trim() && created?.[LECTURER_FIELD] === undefined) unknown.push(LECTURER_FIELD);

      if (unknown.length) {
        setBanner({
          kind: "err",
          msg: `Lecture "${title.trim()}" was saved, but the server doesn't have the field ${unknown.map((n) => `"${n}"`).join(" or ")}. Check the names at the top of lecture-form.tsx.`,
        });
      } else {
        setBanner({ kind: "ok", msg: `Lecture "${title.trim()}" created as a draft` });
      }
      
      // Reset form
      setTitle("");
      setVideoFile(null);
      if (fileInputRef.current) fileInputRef.current.value = ""; // Clear native file input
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
      <h2 className="text-lg font-black text-navy-900 dark:text-white">New video lecture</h2>
      
      <label className="block text-sm font-semibold">Topic
        <select className="field mt-1" value={topic} onChange={(e) => setTopicId(e.target.value)}>
          {topics.map((t) => <option key={t.id} value={t.id}>{t.syllabus_ref ? `${t.syllabus_ref} · ` : ""}{t.title}</option>)}
        </select>
      </label>
      
      <label className="block text-sm font-semibold">Title
        <input className="field mt-1" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </label>
      
      <label className="block text-sm font-semibold">Video File (MP4/HLS)
        <input 
          type="file" 
          ref={fileInputRef}
          accept="video/mp4,video/x-m4v,video/*" 
          className="field mt-1 block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-navy-900 file:text-white hover:file:bg-navy-800 dark:file:bg-gold-500 dark:file:text-navy-900 dark:hover:file:bg-gold-400 cursor-pointer" 
          onChange={(e) => setVideoFile(e.target.files?.[0] || null)} 
        />
      </label>
      
      <label className="block text-sm font-semibold">Lecturer
        <input className="field mt-1" value={lecturer} onChange={(e) => setLecturer(e.target.value)} />
      </label>
      
      <label className="block text-sm font-semibold">Duration (minutes)
        <input type="number" min={5} max={25} className="field mt-1" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
      </label>
      
      <label className="block text-sm font-semibold">Summary
        <textarea rows={2} className="field mt-1" value={summary} onChange={(e) => setSummary(e.target.value)} />
      </label>
      
      <label className="block text-sm font-semibold">Transcript
        <textarea rows={3} className="field mt-1" value={transcript} onChange={(e) => setTranscript(e.target.value)} />
      </label>
      
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" className="h-4 w-4" checked={freeSample} onChange={(e) => setFreeSample(e.target.checked)} />
        Free sample (visible on the free plan)
      </label>
      
      <p className="text-xs text-neutral-500 dark:text-white/60">
        Saved as a draft. Publishing checks for captions, a transcript, a summary and check questions, and tells you what&apos;s missing.
      </p>
      
      {error ? <p className="text-sm font-semibold text-red-700" role="alert">⛔ {error}</p> : null}
      
      <LoadingButton type="submit" loading={saving} loadingText="Creating…" className="btn-primary w-full">Create as draft</LoadingButton>
    </form>
  );
}