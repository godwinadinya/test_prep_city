"use client";

import { useEffect, useMemo, useState } from "react";
import { DataState } from "@/components/admin/data-state";
import { byOrder, useSubjects, type Banner } from "../content/_components/hooks";
import { useTemplates, useTemplateSections } from "./_components/exam-hooks";
import { TemplateCard } from "./_components/template-card";
import { MockCapacity } from "./_components/mock-capacity";
import { CutoffData } from "./_components/cutoff-data";

const KIND_RANK = { full_mock: 0, diagnostic: 1, single_subject: 2 } as const;

export default function AdminExams() {
  const [banner, setBanner] = useState<Banner>(null);
  const subjectsQ = useSubjects();
  const templatesQ = useTemplates();

  useEffect(() => {
    if (banner?.kind !== "ok") return;
    const t = setTimeout(() => setBanner(null), 6000);
    return () => clearTimeout(t);
  }, [banner]);

  const subjects = useMemo(() => [...(subjectsQ.data?.items ?? [])].sort(byOrder), [subjectsQ.data]);
  const templates = useMemo(
    () => [...(templatesQ.data?.results ?? [])].sort((a, b) => KIND_RANK[a.kind] - KIND_RANK[b.kind] || a.name.localeCompare(b.name)),
    [templatesQ.data],
  );
  // The capacity table uses the active full mock, or any full mock if none is active.
  const primary = templates.find((t) => t.kind === "full_mock" && t.is_active) ?? templates.find((t) => t.kind === "full_mock");
  const primarySections = useTemplateSections(primary?.id);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-black text-navy-900 dark:text-white">Exams</h1>

      {banner ? (
        <p
          role={banner.kind === "err" ? "alert" : "status"}
          className={
            "sticky top-16 z-30 rounded-lg p-3 text-sm font-semibold shadow " +
            (banner.kind === "ok" ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800")
          }
        >
          {banner.kind === "ok" ? "✅" : "⛔"} {banner.msg}
        </p>
      ) : null}

      <DataState
        loading={(templatesQ.isLoading && !templatesQ.data) || (subjectsQ.isLoading && !subjectsQ.data)}
        error={(templatesQ.error && !templatesQ.data ? templatesQ.error : null) ?? (subjectsQ.error && !subjectsQ.data ? subjectsQ.error : null)}
        empty={templates.length === 0}
        emptyText="No exam templates yet. Ask your backend developer to set up the UTME full mock template (and the diagnostic)."
        onRetry={() => {
          templatesQ.mutate();
          subjectsQ.mutate();
        }}
      >
        {templates.map((t) => (
          <TemplateCard key={t.id} template={t} subjects={subjects} setBanner={setBanner} />
        ))}
      </DataState>

      <MockCapacity subjects={subjects} sections={primarySections.data?.results ?? []} templateName={primary?.name} />
      <CutoffData />
    </div>
  );
}