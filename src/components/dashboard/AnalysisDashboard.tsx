"use client";

import { BriefSectionCard } from "@/components/dashboard/BriefSectionCard";
import { ReadinessMeter } from "@/components/dashboard/ReadinessMeter";
import type { EvidenceItem, ProjectBrief } from "@/types/brief";

interface AnalysisDashboardProps {
  brief: ProjectBrief;
  onBriefChange: (updated: ProjectBrief) => void;
}

export function AnalysisDashboard({
  brief,
  onBriefChange,
}: AnalysisDashboardProps) {
  function handleItemUpdate(
    listKey:
      | "confirmedRequirements"
      | "unclearRequirements"
      | "missingDecisions",
    updatedItem: EvidenceItem
  ) {
    onBriefChange({
      ...brief,
      [listKey]: brief[listKey].map((item) =>
        item.id === updatedItem.id ? updatedItem : item
      ),
    });
  }

  return (
    <div className="space-y-5">
      <ReadinessMeter brief={brief} />

      <div className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
          Executive Summary
        </span>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
          {brief.summary}
        </p>
      </div>

      <BriefSectionCard
        title="Confirmed Requirements"
        subtitle="Explicitly stated in the client request with verbatim evidence."
        category="confirmed"
        items={brief.confirmedRequirements}
        onUpdateItem={(item) => handleItemUpdate("confirmedRequirements", item)}
      />

      <BriefSectionCard
        title="Unclear Requirements"
        subtitle="Ambiguous or underspecified statements needing client clarification."
        category="unclear"
        items={brief.unclearRequirements}
        onUpdateItem={(item) => handleItemUpdate("unclearRequirements", item)}
      />

      <BriefSectionCard
        title="Missing Decisions"
        subtitle="Essential technical, product, or scope decisions absent from the request."
        category="missing"
        items={brief.missingDecisions}
        onUpdateItem={(item) => handleItemUpdate("missingDecisions", item)}
      />

      <div className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <label
          htmlFor="stakeholder-notes"
          className="block font-mono text-[11px] uppercase tracking-wider text-slate-400"
        >
          Editable Stakeholder &amp; Discovery Notes
        </label>
        <textarea
          id="stakeholder-notes"
          value={brief.stakeholderNotes}
          onChange={(e) =>
            onBriefChange({ ...brief, stakeholderNotes: e.target.value })
          }
          rows={3}
          placeholder="Add internal discovery notes or client follow-up outcomes..."
          className="mt-2 w-full rounded-xl border border-slate-800 bg-[#050814] p-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
        />
      </div>
    </div>
  );
}
