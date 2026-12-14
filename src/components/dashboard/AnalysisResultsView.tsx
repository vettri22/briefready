"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  GitCompareArrows,
  HelpCircle,
  Info,
  MessageSquareWarning,
  RefreshCw,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
} from "lucide-react";
import { ClarificationQuestionsPanel } from "@/components/dashboard/ClarificationQuestionsPanel";
import type { ClarificationQuestion } from "@/lib/brief/clarification-questions";
import { cn } from "@/lib/utils/cn";
import type { BriefAnalysisResult, EvidenceLocation } from "@/types/brief";

interface AnalysisResultsViewProps {
  result: BriefAnalysisResult;
  onReanalyze: () => void;
  onOpenEditor?: () => void;
  clarificationQuestions?: ClarificationQuestion[];
  onClarificationQuestionsChange?: (updated: ClarificationQuestion[]) => void;
}

const PRIORITY_STYLES: Record<"P0" | "P1" | "P2", string> = {
  P0: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  P1: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  P2: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
};

const CLARIFICATION_LABELS = {
  confirmed: "Confirmed",
  needs_clarification: "Needs Clarification",
  to_be_confirmed: "TO BE CONFIRMED",
} as const;

export function AnalysisResultsView({
  result,
  onReanalyze,
  onOpenEditor,
  clarificationQuestions,
  onClarificationQuestionsChange,
}: AnalysisResultsViewProps) {
  const [showOriginalRequest, setShowOriginalRequest] = useState(false);
  const [activeHighlight, setActiveHighlight] =
    useState<EvidenceLocation | null>(null);
  const originalRequestRef = useRef<HTMLElement>(null);

  const totalItems =
    result.confirmedRequirements.length +
    result.unclearRequirements.length +
    result.missingDecisions.length;

  function handleFocusEvidence(location: EvidenceLocation) {
    setShowOriginalRequest(true);
    setActiveHighlight(location);
    window.setTimeout(() => {
      originalRequestRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 50);
  }

  function renderHighlightedOriginalRequest() {
    if (!activeHighlight) {
      return result.originalRequest;
    }
    const { startIndex, endIndex } = activeHighlight;
    const before = result.originalRequest.slice(0, startIndex);
    const match = result.originalRequest.slice(startIndex, endIndex);
    const after = result.originalRequest.slice(endIndex);

    return (
      <>
        {before}
        <mark className="rounded bg-cyan-400/25 px-1 py-0.5 text-cyan-100 ring-1 ring-cyan-400/60">
          {match}
        </mark>
        {after}
      </>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. Project Overview */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 shadow-xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
                1. Project Overview
              </span>
              <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] text-violet-300">
                {result.modelUsed}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-100">
              {result.projectOverview.projectName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenEditor && (
              <button
                type="button"
                onClick={onOpenEditor}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
              >
                Open Brief Editor
              </button>
            )}
            <button
              type="button"
              onClick={onReanalyze}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/40 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <RefreshCw className="h-3.5 w-3.5 text-cyan-400" />
              Re-analyze
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
          {result.projectOverview.summary}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-slate-300">
            Domain: {result.projectOverview.inferredDomain}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            Evidence Verified: {result.scopeIntegrity.verifiedClaimsCount}
          </span>
        </div>

        {(!result.projectOverview.hasMeaningfulRequirements ||
          totalItems === 0) && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>
              No concrete, actionable project requirements were identified in
              this request. Review Missing Decisions and Analysis Limitations
              below before scoping.
            </span>
          </div>
        )}
      </section>

      {/* Scope Integrity Summary */}
      <section
        aria-label="Scope Integrity Summary"
        className="rounded-2xl border border-cyan-500/25 bg-[#090e1f]/95 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
              Scope Integrity Indicator
            </span>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Measures verbatim client evidence coverage &amp; scope protection
              (not an AI accuracy score).
            </p>
          </div>
          <span className="font-mono text-xl font-semibold text-cyan-300">
            {result.scopeIntegrity.verifiedEvidencePercentage}%
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-2.5 text-center">
            <div className="font-mono text-base font-semibold text-emerald-300">
              {result.scopeIntegrity.verifiedClaimsCount}
            </div>
            <div className="text-[10px] text-slate-400">Verified Claims</div>
          </div>
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-2.5 text-center">
            <div className="font-mono text-base font-semibold text-rose-300">
              {result.scopeIntegrity.rejectedUnsupportedClaimsCount}
            </div>
            <div className="text-[10px] text-slate-400">Rejected Claims</div>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] p-2.5 text-center">
            <div className="font-mono text-base font-semibold text-amber-300">
              {result.scopeIntegrity.unresolvedDecisionsCount}
            </div>
            <div className="text-[10px] text-slate-400">
              Unresolved Decisions
            </div>
          </div>
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.05] p-2.5 text-center">
            <div className="font-mono text-base font-semibold text-violet-300">
              {result.scopeIntegrity.contradictionsCount}
            </div>
            <div className="text-[10px] text-slate-400">Contradictions</div>
          </div>
        </div>
      </section>

      {/* Contradiction Alert Banner */}
      {result.contradictions.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200"
        >
          <GitCompareArrows className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <p className="font-semibold text-rose-100">
              Contradiction Alert: {result.contradictions.length} conflicting
              client statement(s) detected
            </p>
            <p className="mt-0.5 text-rose-200/80">
              Both statements are preserved verbatim below for client
              clarification. BriefReady never picks a winner automatically.
            </p>
          </div>
        </div>
      )}

      {/* Unsupported Claim Warnings */}
      {result.scopeIntegrity.rejectedClaims.length > 0 && (
        <section
          aria-label="Unsupported Claim Warnings"
          className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.07] p-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
            <ShieldBan className="h-4 w-4 text-amber-400" />
            <span>
              Scope Protection Blocked{" "}
              {result.scopeIntegrity.rejectedClaims.length} Unsupported Claim(s)
            </span>
          </div>
          <ul className="mt-2.5 space-y-2">
            {result.scopeIntegrity.rejectedClaims.map((claim) => (
              <li
                key={claim.id}
                className="rounded-xl border border-amber-500/20 bg-[#050814]/80 p-3 text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-amber-100">
                    {claim.originalClaimTitle}
                  </span>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                    {claim.violationType.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="mt-1 text-slate-400">{claim.reason}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 2. Original Request (Preserved Verbatim + Clickable Evidence Highlight) */}
      <section
        ref={originalRequestRef}
        className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-4"
      >
        <button
          type="button"
          onClick={() => setShowOriginalRequest((prev) => !prev)}
          aria-expanded={showOriginalRequest}
          className="flex w-full items-center justify-between gap-2 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
        >
          <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-slate-400">
            <FileText className="h-3.5 w-3.5 text-cyan-400" />
            2. Original Request (Preserved Verbatim &middot;{" "}
            {result.originalRequest.length.toLocaleString()} chars)
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-slate-400 transition-transform",
              showOriginalRequest && "rotate-180"
            )}
          />
        </button>
        {showOriginalRequest && (
          <div className="mt-3 space-y-2">
            {activeHighlight && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-500/25 bg-cyan-500/10 px-3 py-1.5 text-[11px] text-cyan-200">
                <span>
                  Highlighting evidence at Line {activeHighlight.lineNumber} (chars{" "}
                  {activeHighlight.startIndex}–{activeHighlight.endIndex})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveHighlight(null)}
                  className="text-[10px] underline hover:text-white"
                >
                  Clear highlight
                </button>
              </div>
            )}
            <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-800 bg-[#050814] p-3 font-sans text-xs leading-relaxed text-slate-300">
              {renderHighlightedOriginalRequest()}
            </pre>
          </div>
        )}
      </section>

      {/* 3. Confirmed Requirements */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              3. Confirmed Requirements
            </h3>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
            {result.confirmedRequirements.length}
          </span>
        </div>

        {result.confirmedRequirements.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
            No requirements had verbatim supporting evidence in the request.
          </p>
        ) : (
          <div className="space-y-3">
            {result.confirmedRequirements.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-emerald-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100">
                    {item.title}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      {item.id}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                        PRIORITY_STYLES[item.priority]
                      )}
                    >
                      {item.priority}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                      <ShieldCheck className="h-2.5 w-2.5" />
                      {CLARIFICATION_LABELS[item.clarificationStatus]}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  {item.description}
                </p>
                <div className="mt-2 rounded-lg border border-slate-800 bg-[#050814]/80 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-emerald-400">
                      Verified Quote &middot; Line{" "}
                      {item.evidenceLocation.lineNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFocusEvidence(item.evidenceLocation)}
                      className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                    >
                      Jump to source <ExternalLink className="h-2.5 w-2.5" />
                    </button>
                  </div>
                  <blockquote className="mt-1 text-[11px] italic text-cyan-200/90">
                    &ldquo;{item.supportingQuotation}&rdquo;
                  </blockquote>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Evidence note:</strong>{" "}
                  {item.explanation}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Impact:</strong>{" "}
                  {item.impactOfUncertainty}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 4. Unclear Requirements */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              4. Unclear Requirements
            </h3>
          </div>
          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-mono text-xs text-amber-300">
            {result.unclearRequirements.length}
          </span>
        </div>

        {result.unclearRequirements.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
            No ambiguous requirements flagged with verbatim quotes.
          </p>
        ) : (
          <div className="space-y-3">
            {result.unclearRequirements.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-amber-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100">
                    {item.title}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      {item.id}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                        PRIORITY_STYLES[item.priority]
                      )}
                    >
                      {item.priority}
                    </span>
                    <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                      {CLARIFICATION_LABELS[item.clarificationStatus]}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  {item.description}
                </p>
                <div className="mt-2 rounded-lg border border-slate-800 bg-[#050814]/80 px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-amber-400">
                      Verified Quote &middot; Line{" "}
                      {item.evidenceLocation.lineNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFocusEvidence(item.evidenceLocation)}
                      className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                    >
                      Jump to source <ExternalLink className="h-2.5 w-2.5" />
                    </button>
                  </div>
                  <blockquote className="mt-1 text-[11px] italic text-amber-200/90">
                    &ldquo;{item.supportingQuotation}&rdquo;
                  </blockquote>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Why unclear:</strong>{" "}
                  {item.explanation}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Impact:</strong>{" "}
                  {item.impactOfUncertainty}
                </p>
                <p className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-2.5 py-1.5 text-[11px] text-amber-200">
                  <strong>Clarify:</strong> {item.clarifyingQuestion}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 5. Missing Decisions */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              5. Missing Decisions
            </h3>
          </div>
          <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-xs text-rose-300">
            {result.missingDecisions.length}
          </span>
        </div>

        {result.missingDecisions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
            No missing decisions identified.
          </p>
        ) : (
          <div className="space-y-3">
            {result.missingDecisions.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-rose-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100">
                    {item.title}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
                      {item.id}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                        PRIORITY_STYLES[item.priority]
                      )}
                    >
                      {item.priority}
                    </span>
                    <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                      {CLARIFICATION_LABELS[item.clarificationStatus]}
                    </span>
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-300">
                  {item.description}
                </p>
                <p className="mt-2 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Gap:</strong>{" "}
                  {item.explanation}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Impact:</strong>{" "}
                  {item.impactOfUncertainty}
                </p>
                <p className="mt-2 rounded-lg border border-rose-500/20 bg-rose-500/[0.06] px-2.5 py-1.5 text-[11px] text-rose-200">
                  <strong>Decision needed:</strong> {item.clarifyingQuestion}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 6. Vague Language */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="h-4 w-4 text-violet-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              6. Vague Language Detector
            </h3>
          </div>
          <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 font-mono text-xs text-violet-300">
            {result.vagueLanguage.length}
          </span>
        </div>

        {result.vagueLanguage.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
            No undefined vague terms detected.
          </p>
        ) : (
          <div className="space-y-3">
            {result.vagueLanguage.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-violet-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-block rounded-md border border-violet-500/30 bg-violet-500/15 px-2 py-0.5 font-mono text-xs text-violet-200">
                    &ldquo;{item.exactPhrase}&rdquo;
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFocusEvidence(item.evidenceLocation)}
                    className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-400"
                  >
                    Line {item.evidenceLocation.lineNumber} &middot; Jump
                    <ExternalLink className="h-2.5 w-2.5" />
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-300">
                  <strong className="text-slate-200">Why ambiguous:</strong>{" "}
                  {item.whyAmbiguous}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Decision needed:</strong>{" "}
                  {item.decisionNeeded}
                </p>
                <p className="mt-1 text-[11px] text-cyan-300/90">
                  <strong>Suggested question:</strong>{" "}
                  {item.suggestedClientQuestion}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 7. Contradictions */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-rose-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              7. Contradictions
            </h3>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-slate-300">
            {result.contradictions.length}
          </span>
        </div>

        {result.contradictions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
            No conflicting statements detected.
          </p>
        ) : (
          <div className="space-y-3">
            {result.contradictions.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-rose-500/25 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100">
                    {item.title}
                  </h4>
                  <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-300">
                    Client Clarification Required
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {item.description}
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <blockquote className="rounded-lg border border-slate-800 bg-[#050814]/80 p-2.5 text-[11px] italic text-slate-300">
                    <div className="mb-1 flex items-center justify-between not-italic">
                      <span className="font-mono text-[10px] uppercase text-cyan-400">
                        Statement A &middot; Line {item.locationA.lineNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFocusEvidence(item.locationA)}
                        className="text-[10px] text-cyan-300 hover:underline"
                      >
                        Jump
                      </button>
                    </div>
                    &ldquo;{item.statementA}&rdquo;
                  </blockquote>
                  <blockquote className="rounded-lg border border-slate-800 bg-[#050814]/80 p-2.5 text-[11px] italic text-slate-300">
                    <div className="mb-1 flex items-center justify-between not-italic">
                      <span className="font-mono text-[10px] uppercase text-violet-400">
                        Statement B &middot; Line {item.locationB.lineNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFocusEvidence(item.locationB)}
                        className="text-[10px] text-cyan-300 hover:underline"
                      >
                        Jump
                      </button>
                    </div>
                    &ldquo;{item.statementB}&rdquo;
                  </blockquote>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Conflict:</strong>{" "}
                  {item.conflictExplanation}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 8. Risk & Priority Analysis */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              8. Risk &amp; Priority Analysis
            </h3>
          </div>
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-slate-300">
            {result.riskAndPriorityAnalysis.length}
          </span>
        </div>

        {result.riskAndPriorityAnalysis.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
            No prioritized risks generated.
          </p>
        ) : (
          <div className="space-y-2.5">
            {result.riskAndPriorityAnalysis.map((risk) => (
              <article
                key={risk.id}
                className="rounded-xl border border-slate-800 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100">
                    {risk.title}
                  </h4>
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                      PRIORITY_STYLES[risk.priority]
                    )}
                  >
                    {risk.priority}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-300">
                  <strong className="text-slate-200">Reason:</strong>{" "}
                  {risk.priorityReason}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  <strong className="text-slate-300">If unresolved:</strong>{" "}
                  {risk.impactIfUnresolved}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 9. Analysis Limitations */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-5">
        <h3 className="text-sm font-semibold text-slate-100">
          9. Analysis Limitations &amp; Evidence Verification
        </h3>
        <ul className="mt-2.5 space-y-1.5 text-xs text-slate-400">
          {result.analysisLimitations.map((limitation, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
              <span>{limitation}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Prioritised Client Clarification Questions */}
      {clarificationQuestions && onClarificationQuestionsChange && (
        <ClarificationQuestionsPanel
          questions={clarificationQuestions}
          onChange={onClarificationQuestionsChange}
          projectName={result.projectOverview.projectName}
          projectType={result.projectOverview.inferredDomain}
        />
      )}
    </div>
  );
}
