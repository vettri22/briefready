"use client";

import { ArrowUpRight, Eraser, Loader2 } from "lucide-react";
import { SampleRequestMenu } from "@/components/workspace/SampleRequestMenu";
import { REQUEST_CONSTRAINTS } from "@/lib/schemas/brief";
import { cn } from "@/lib/utils/cn";
import type { SampleClientRequest } from "@/types/brief";

interface RequestInputPanelProps {
  projectTitle: string;
  rawRequest: string;
  selectedSampleId: string | null;
  isAnalyzing: boolean;
  fieldError?: string;
  onProjectTitleChange: (value: string) => void;
  onRawRequestChange: (value: string) => void;
  onSelectSample: (sample: SampleClientRequest) => void;
  onClear: () => void;
  onAnalyze: () => void;
}

export function RequestInputPanel({
  projectTitle,
  rawRequest,
  selectedSampleId,
  isAnalyzing,
  fieldError,
  onProjectTitleChange,
  onRawRequestChange,
  onSelectSample,
  onClear,
  onAnalyze,
}: RequestInputPanelProps) {
  const charCount = rawRequest.length;
  const trimmedCount = rawRequest.trim().length;
  const isBelowMin =
    trimmedCount > 0 && trimmedCount < REQUEST_CONSTRAINTS.MIN_LENGTH;
  const isOverMax = charCount > REQUEST_CONSTRAINTS.MAX_LENGTH;

  return (
    <section
      aria-label="Client project request input"
      className="flex h-full flex-col rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 shadow-xl sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
            Step 01 &middot; Client Request Intake
          </span>
          <h1 className="mt-0.5 text-lg font-semibold tracking-tight text-slate-50">
            Client Project Request
          </h1>
          <p className="mt-0.5 text-xs text-slate-400">
            Paste any email, chat message, or transcript — even a short note
            works.
          </p>
        </div>

        <SampleRequestMenu
          selectedSampleId={selectedSampleId}
          onSelectSample={onSelectSample}
        />
      </div>

      <div className="mt-4 space-y-4 flex-1 flex flex-col">
        <div>
          <label
            htmlFor="project-title"
            className="block text-xs font-medium text-slate-300"
          >
            Project Name{" "}
            <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="project-title"
            type="text"
            maxLength={120}
            value={projectTitle}
            onChange={(e) => onProjectTitleChange(e.target.value)}
            placeholder="e.g., Wealth Advisor Onboarding Portal"
            className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#050814] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 transition-colors focus:border-violet-500/70 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
          />
        </div>

        <div className="flex flex-1 flex-col">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="raw-request"
              className="block text-xs font-medium text-slate-300"
            >
              Raw Request, Email, or Discovery Transcript
            </label>
            <span className="font-mono text-[11px] text-slate-500">
              Required
            </span>
          </div>

          <textarea
            id="raw-request"
            value={rawRequest}
            onChange={(e) =>
              onRawRequestChange(
                e.target.value.slice(0, REQUEST_CONSTRAINTS.MAX_LENGTH)
              )
            }
            maxLength={REQUEST_CONSTRAINTS.MAX_LENGTH}
            aria-invalid={Boolean(fieldError)}
            aria-describedby="raw-request-feedback"
            placeholder="Paste an incomplete client email, Slack message, RFP excerpt, or call notes here..."
            rows={12}
            className={cn(
              "mt-1.5 min-h-[260px] w-full flex-1 resize-y rounded-xl border bg-[#050814] p-4 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 transition-colors focus:outline-none focus:ring-2",
              fieldError || isOverMax
                ? "border-rose-500/60 focus:border-rose-400 focus:ring-rose-500/20"
                : "border-slate-800 focus:border-cyan-400/60 focus:ring-cyan-400/15"
            )}
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div id="raw-request-feedback" className="flex items-center gap-2">
              {fieldError ? (
                <span role="alert" className="text-rose-400">
                  {fieldError}
                </span>
              ) : isBelowMin ? (
                <span className="text-amber-400">
                  Add {REQUEST_CONSTRAINTS.MIN_LENGTH - trimmedCount} more
                  characters to meet minimum evidence threshold.
                </span>
              ) : (
                <span className="text-slate-500">
                  Client text is never fabricated or expanded.
                </span>
              )}
            </div>

            <div
              className={cn(
                "font-mono text-xs tabular-nums",
                isOverMax
                  ? "text-rose-400"
                  : isBelowMin
                    ? "text-amber-300"
                    : "text-slate-400"
              )}
            >
              {charCount.toLocaleString()} /{" "}
              {REQUEST_CONSTRAINTS.MAX_LENGTH.toLocaleString()} chars
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onClear}
          disabled={!rawRequest && !projectTitle}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-700 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Eraser className="h-3.5 w-3.5" />
          Clear Input
        </button>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 transition-all hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cyan-400/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Validating Request…
            </>
          ) : (
            <>
              Analyze Request
              <ArrowUpRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
