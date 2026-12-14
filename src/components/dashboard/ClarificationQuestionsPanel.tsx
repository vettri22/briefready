"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  MessageSquarePlus,
  Quote,
  Trash2,
} from "lucide-react";
import { ClarificationComposerPanel } from "@/components/dashboard/ClarificationComposerPanel";
import {
  formatQuestionsForCopy,
  normalizeQuestionKey,
  sortClarificationQuestions,
  type ClarificationPriority,
  type ClarificationQuestion,
} from "@/lib/brief/clarification-questions";
import { cn } from "@/lib/utils/cn";

interface ClarificationQuestionsPanelProps {
  questions: ClarificationQuestion[];
  onChange: (updated: ClarificationQuestion[]) => void;
  projectName?: string;
  projectType?: string;
}

type PriorityFilter = "ALL" | ClarificationPriority;

const PRIORITY_BADGE: Record<ClarificationPriority, string> = {
  P0: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  P1: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  P2: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
};

const PRIORITY_LABEL: Record<ClarificationPriority, string> = {
  P0: "P0 Blocking",
  P1: "P1 Important",
  P2: "P2 Refinement",
};

export function ClarificationQuestionsPanel({
  questions,
  onChange,
  projectName = "Project Brief",
  projectType = "Digital Project",
}: ClarificationQuestionsPanelProps) {
  const [filter, setFilter] = useState<PriorityFilter>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newPriority, setNewPriority] = useState<ClarificationPriority>("P0");
  const [newReason, setNewReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const sorted = sortClarificationQuestions(questions);
  const filtered =
    filter === "ALL" ? sorted : sorted.filter((q) => q.priority === filter);

  const counts = {
    ALL: sorted.length,
    P0: sorted.filter((q) => q.priority === "P0").length,
    P1: sorted.filter((q) => q.priority === "P1").length,
    P2: sorted.filter((q) => q.priority === "P2").length,
  };

  async function handleCopySingle(q: ClarificationQuestion) {
    try {
      const text = `[${q.priority}] ${q.questionText}${
        q.supportingQuotation ? ` (Ref: "${q.supportingQuotation}")` : ""
      }`;
      await navigator.clipboard.writeText(text);
      setCopiedId(q.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // clipboard fallback ignored
    }
  }

  async function handleCopyAll() {
    try {
      await navigator.clipboard.writeText(formatQuestionsForCopy(filtered));
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // clipboard fallback ignored
    }
  }

  function handleAddManualQuestion() {
    const trimmed = newQuestionText.trim();
    if (!trimmed) {
      setFormError("Please enter a non-empty clarification question.");
      return;
    }

    const key = normalizeQuestionKey(trimmed);
    const isDuplicate = questions.some(
      (q) => normalizeQuestionKey(q.questionText) === key
    );
    if (isDuplicate) {
      setFormError("This clarification question is already in the list.");
      return;
    }

    const reasonText =
      newReason.trim() ||
      "Added manually during team review to resolve open scope details.";

    const newItem: ClarificationQuestion = {
      id: `cq-manual-${Date.now()}`,
      questionText: trimmed,
      priority: newPriority,
      priorityReason: `${PRIORITY_LABEL[newPriority]}: Manually prioritized during brief review.`,
      reasonForAsking: reasonText,
      relatedRequirement: "Manually Added Clarification",
      supportingQuotation: null,
      source: "manual",
    };

    onChange(sortClarificationQuestions([...questions, newItem]));
    setNewQuestionText("");
    setNewReason("");
    setFormError(null);
  }

  function handleEditQuestionText(id: string, nextText: string) {
    // Prevent saving empty string on blur; allow typing while keeping non-empty guard
    onChange(
      questions.map((q) =>
        q.id === id ? { ...q, questionText: nextText } : q
      )
    );
  }

  function handleQuestionBlur(id: string, currentText: string) {
    if (!currentText.trim()) {
      // Restore fallback or remove empty? Better: prevent empty by keeping a safe prompt
      onChange(
        questions.map((q) =>
          q.id === id
            ? { ...q, questionText: "Clarification needed from client." }
            : q
        )
      );
    }
  }

  return (
    <section
      aria-label="Client Clarification Questions"
      className="rounded-2xl border border-violet-500/25 bg-[#090e1f]/95 p-5 shadow-xl sm:p-6 space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Client Clarification Questions
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Prioritised P0 (Blocking) → P1 (Important) → P2 (Refinement) from
            verified unresolved items.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyAll}
          disabled={filtered.length === 0}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copiedAll ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Copied All!
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy All Questions ({filtered.length})
            </>
          )}
        </button>
      </div>

      {/* Priority Filters */}
      <div
        role="group"
        aria-label="Filter questions by priority"
        className="flex flex-wrap items-center gap-1.5"
      >
        {(["ALL", "P0", "P1", "P2"] as const).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setFilter(tier)}
            aria-pressed={filter === tier}
            className={cn(
              "rounded-full border px-3 py-1 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70",
              filter === tier
                ? "border-violet-400/60 bg-violet-500/20 text-slate-100"
                : "border-slate-800 bg-[#050814] text-slate-400 hover:border-slate-700 hover:text-slate-200"
            )}
          >
            {tier === "ALL" ? "All" : PRIORITY_LABEL[tier]} ({counts[tier]})
          </button>
        ))}
      </div>

      {/* Empty State vs Question List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/60 p-6 text-center">
          <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-400" />
          <p className="mt-2 text-xs font-medium text-slate-200">
            {questions.length === 0
              ? "No clarification needed — all inspected requirements are clear."
              : `No ${filter} clarification questions in this filter.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => (
            <article
              key={q.id}
              className="rounded-xl border border-slate-800 bg-[#0d1428]/75 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                      PRIORITY_BADGE[q.priority]
                    )}
                  >
                    {PRIORITY_LABEL[q.priority]}
                  </span>
                  <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                    {q.relatedRequirement}
                  </span>
                  {q.source === "manual" && (
                    <span className="rounded-full border border-violet-500/35 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-300">
                      Manually Added
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopySingle(q)}
                    aria-label={`Copy question ${q.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                  >
                    {copiedId === q.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange(questions.filter((item) => item.id !== q.id))
                    }
                    aria-label={`Delete question ${q.id}`}
                    className="rounded-lg border border-slate-800 bg-slate-900 p-1 text-slate-400 hover:border-rose-500/40 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={`cq-input-${q.id}`} className="sr-only">
                  Edit clarification question
                </label>
                <input
                  id={`cq-input-${q.id}`}
                  type="text"
                  value={q.questionText}
                  onChange={(e) => handleEditQuestionText(q.id, e.target.value)}
                  onBlur={(e) => handleQuestionBlur(q.id, e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#050814] px-3 py-2 text-xs font-medium text-slate-100 focus:border-cyan-400/70 focus:outline-none"
                />
              </div>

              <p className="text-[11px] text-slate-400">
                <strong className="text-slate-300">Reason:</strong>{" "}
                {q.reasonForAsking}
              </p>

              <p className="text-[10px] text-slate-500">{q.priorityReason}</p>

              {q.supportingQuotation && (
                <blockquote className="flex items-start gap-1.5 rounded-lg border border-slate-800/80 bg-[#050814]/80 px-2.5 py-1.5 text-[11px] italic text-cyan-200/90">
                  <Quote className="mt-0.5 h-3 w-3 shrink-0 text-cyan-400" />
                  <span>&ldquo;{q.supportingQuotation}&rdquo;</span>
                </blockquote>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Add Question Manually */}
      <div className="rounded-xl border border-slate-800/90 bg-[#050814]/70 p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
          <MessageSquarePlus className="h-3.5 w-3.5 text-violet-400" />
          <span>Add Clarification Question Manually</span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            value={newQuestionText}
            onChange={(e) => {
              setNewQuestionText(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Enter a specific question for the client..."
            aria-label="New clarification question"
            className="sm:col-span-7 rounded-lg border border-slate-800 bg-[#090e1f] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
          />
          <select
            value={newPriority}
            onChange={(e) =>
              setNewPriority(e.target.value as ClarificationPriority)
            }
            aria-label="Question priority"
            className="sm:col-span-3 rounded-lg border border-slate-800 bg-[#090e1f] px-2.5 py-2 text-xs text-slate-100 focus:border-cyan-400/70 focus:outline-none"
          >
            <option value="P0">P0 — Blocking</option>
            <option value="P1">P1 — Important</option>
            <option value="P2">P2 — Refinement</option>
          </select>
          <button
            type="button"
            onClick={handleAddManualQuestion}
            className="sm:col-span-2 rounded-lg border border-violet-500/35 bg-violet-500/15 px-3 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
          >
            Add
          </button>
        </div>

        <input
          type="text"
          value={newReason}
          onChange={(e) => setNewReason(e.target.value)}
          placeholder="Optional reason for asking (e.g., Needed before estimating timeline)..."
          aria-label="Reason for asking"
          className="w-full rounded-lg border border-slate-800 bg-[#090e1f] px-3 py-1.5 text-[11px] text-slate-200 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
        />

        {formError && (
          <p role="alert" className="text-xs text-rose-400">
            {formError}
          </p>
        )}
      </div>

      <ClarificationComposerPanel
        projectName={projectName}
        projectType={projectType}
        questions={sorted}
      />
    </section>
  );
}
