"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DataState } from "@/components/admin/data-state";
import {
  byOrder,
  useSubjectLessons,
  useSubjectQuestions,
  useSubjects,
  useTopics,
  type Banner,
} from "./_components/hooks";
import { SyllabusMap } from "./_components/syllabus-map";
import { LectureForm } from "./_components/lecture-form";
import { QuestionForm } from "./_components/question-form";
import { BulkImport } from "./_components/bulk-import";
import { QuestionWorkflow } from "./_components/question-workflow";
import { QualityAnalytics } from "./_components/quality";
import { LecturePublishing } from "./_components/lecture-publishing";
import { EventsSection } from "./_components/events";
import { BlogSectionDummy } from "./_components/blog-dummy";

const subjectKey = (name: string) =>
  name.toLowerCase().replace(/\s+language$/, "").trim();

function AdminContentInner() {
  const subjectsQ = useSubjects();
  const topicsQ = useTopics();
  const params = useSearchParams();
  const wanted = params.get("subject")?.toLowerCase() ?? null;
  const [banner, setBanner] = useState<Banner>(null);

  // Success messages fade after a few seconds. Errors stay until the next action.
  useEffect(() => {
    if (banner?.kind !== "ok") return;
    const t = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(t);
  }, [banner]);

  const subjects = useMemo(
    () =>
      [...(subjectsQ.data?.items ?? [])].sort(
        (a, b) => byOrder(a, b) || a.name.localeCompare(b.name),
      ),
    [subjectsQ.data],
  );

  // The subject comes from the sidebar link (?subject=english). Defaults to the first one.
  const current =
    (wanted &&
      subjects.find(
        (s) => s.code.toLowerCase() === wanted || subjectKey(s.name) === wanted,
      )) ||
    subjects[0];

  const topics = useMemo(
    () =>
      (topicsQ.data?.items ?? [])
        .filter((t) => t.subject === current?.id)
        .sort(
          (a, b) =>
            byOrder(a, b) || a.syllabus_ref.localeCompare(b.syllabus_ref),
        ),
    [topicsQ.data, current?.id],
  );
  const topicsById = useMemo(
    () => new Map(topics.map((t) => [t.id, t])),
    [topics],
  );

  const lessonsQ = useSubjectLessons(current?.id);
  const questionsQ = useSubjectQuestions(current?.id);
  const lessons = lessonsQ.data?.items ?? [];
  const questions = questionsQ.data?.items ?? [];
  const dataLoading =
    (lessonsQ.isLoading && !lessonsQ.data) ||
    (questionsQ.isLoading && !questionsQ.data);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-navy-900 dark:text-white">
        Content
        {current ? (
          <span className="text-gold-600 dark:text-gold-500">
            {" "}
            · {current.name}
          </span>
        ) : null}
      </h1>

      {banner ? (
        <p
          role={banner.kind === "err" ? "alert" : "status"}
          className={
            "sticky top-16 z-30 rounded-lg p-3 text-sm font-semibold shadow " +
            (banner.kind === "ok"
              ? "bg-green-50 text-green-800"
              : "bg-red-50 text-red-800")
          }
        >
          {banner.kind === "ok" ? "✅" : "⛔"} {banner.msg}
        </p>
      ) : null}

      <DataState
        loading={subjectsQ.isLoading && !subjectsQ.data}
        error={subjectsQ.error && !subjectsQ.data ? subjectsQ.error : null}
        empty={subjects.length === 0}
        emptyText="No subjects yet. The launch subjects have to be created first, so ask your backend developer to seed them."
        onRetry={() => subjectsQ.mutate()}
      >
        {current ? (
          <>
            <SyllabusMap
              subject={current}
              topics={topics}
              lessons={lessons}
              questions={questions}
              countsLoading={dataLoading}
              truncated={!!questionsQ.data?.truncated}
              setBanner={setBanner}
            />

            <div className="grid gap-5 lg:grid-cols-2">
              <LectureForm
                key={`lec-${current.id}`}
                topics={topics}
                lessons={lessons}
                setBanner={setBanner}
              />
              <QuestionForm
                key={`q-${current.id}`}
                topics={topics}
                setBanner={setBanner}
              />
            </div>

            <BulkImport
              subjectName={current.name}
              firstTopicTitle={topics[0]?.title}
              setBanner={setBanner}
            />

            <QuestionWorkflow
              key={`wf-${current.id}`}
              questions={questions}
              topicsById={topicsById}
              loading={dataLoading}
              setBanner={setBanner}
            />

            <QualityAnalytics
              subjectName={current.name}
              questions={questions}
              loading={dataLoading}
            />

            <LecturePublishing
              key={`pub-${current.id}`}
              subjectName={current.name}
              lessons={lessons}
              topicsById={topicsById}
              loading={dataLoading}
              setBanner={setBanner}
            />
          </>
        ) : null}
      </DataState>

      <div className="grid gap-5 lg:grid-cols-2">
        <EventsSection setBanner={setBanner} />
        <BlogSectionDummy setBanner={setBanner} />
      </div>
    </div>
  );
}

export default function AdminContent() {
  return (
    <Suspense fallback={null}>
      <AdminContentInner />
    </Suspense>
  );
}