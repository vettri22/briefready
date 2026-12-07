"use client";

import { useState } from "react";
import { ArrowLeft, Code2, ShieldAlert } from "lucide-react";
import { AnalysisDashboard } from "@/components/dashboard/AnalysisDashboard";
import type { ProjectBrief } from "@/types/brief";

interface BriefModelViewProps {
  onBackToWorkspace: () => void;
}

const STRUCTURAL_BLUEPRINT_BRIEF: ProjectBrief = {
  id: "schema-blueprint-01",
  projectName: "Schema Blueprint — Editable Brief Structure",
  summary:
    "Illustrative structural preview of the reusable AnalysisDashboard components. In Phase 2, Gemini structured output will populate these three evidence buckets strictly from the user's submitted text.",
  sourceCharacterCount: 0,
  generatedAt: "2026-12-07T00:00:00.000Z",
  confirmedRequirements: [
    {
      id: "bp-conf-1",
      title: "Explicitly Stated Deliverable",
      description:
        "Items placed here must be directly supported by a verbatim quote from the client's request.",
      category: "confirmed",
      priority: "high",
      evidenceQuote:
        "Verbatim quote from the submitted request appears here for traceability.",
      clarifyingQuestion: null,
      isEdited: false,
    },
  ],
  unclearRequirements: [
    {
      id: "bp-unclear-1",
      title: "Ambiguous Scope or Timeline",
      description:
        "Statements that imply work without measurable acceptance criteria are flagged for clarification.",
      category: "unclear",
      priority: "medium",
      evidenceQuote:
        "Ambiguous client phrase is quoted verbatim alongside a follow-up question.",
      clarifyingQuestion:
        "What specific SLA, integration, or milestone defines 'done' for this item?",
      isEdited: false,
    },
  ],
  missingDecisions: [
    {
      id: "bp-missing-1",
      title: "Unaddressed Architectural Decision",
      description:
        "Critical decisions absent from the request are surfaced as gaps rather than silently assumed.",
      category: "missing",
      priority: "critical",
      evidenceQuote: null,
      clarifyingQuestion:
        "Who owns hosting, authentication, and third-party API credentials?",
      isEdited: false,
    },
  ],
  stakeholderNotes: "",
};

export function BriefModelView({ onBackToWorkspace }: BriefModelViewProps) {
  const [blueprint, setBlueprint] = useState<ProjectBrief>(
    STRUCTURAL_BLUEPRINT_BRIEF
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-violet-500/25 bg-[#090e1f]/95 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
            <Code2 className="h-4 w-4 text-cyan-400" />
            <span>Phase 1 Component &amp; Zod Schema Architecture</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-100">
            BriefReady Output Model
          </h1>
          <p className="max-w-2xl text-xs leading-relaxed text-slate-400">
            These reusable dashboard components are already wired to our Zod
            domain types and support inline editing. The example cards below are
            a structural blueprint only—not an AI analysis.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToWorkspace}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Workspace
        </button>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-200">
        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong>Structural Blueprint:</strong> You can test inline editing on
          the cards below. Live brief generation connects in Phase 2 via Gemini
          API.
        </span>
      </div>

      <AnalysisDashboard brief={blueprint} onBriefChange={setBlueprint} />
    </div>
  );
}
