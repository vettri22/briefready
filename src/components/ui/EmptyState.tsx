"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  HelpCircle,
  Sparkles,
} from "lucide-react";

interface EmptyStateProps {
  onLoadSample: () => void;
}

export function EmptyState({ onLoadSample }: EmptyStateProps) {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-6 shadow-xl sm:p-8">
      <div>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
            <FileSearch className="h-5 w-5" />
          </div>
          <span className="rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1 font-mono text-[11px] text-slate-400">
            Awaiting Client Request
          </span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          Evidence-based brief workspace
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Paste a client email, Slack thread, or discovery call transcript on
          the left. BriefReady separates what the client explicitly confirmed
          from what remains ambiguous or undecided—without inventing scope.
        </p>

        <div className="mt-6 space-y-3">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <h3 className="text-sm font-medium text-slate-200">
                  Confirmed Requirements
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Backed by verbatim quotes from the client request so every
                  deliverable has traceable evidence.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-4">
            <div className="flex items-start gap-3">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <h3 className="text-sm font-medium text-slate-200">
                  Unclear Requirements
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Vague timelines, conflicting tools, or subjective goals
                  flagged with targeted follow-up questions.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <h3 className="text-sm font-medium text-slate-200">
                  Missing Decisions
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                  Critical gaps (auth, integrations, compliance, ownership)
                  surfaced before engineering estimates begin.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Need a realistic starting point?
        </p>
        <button
          type="button"
          onClick={onLoadSample}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-500/35 bg-violet-500/10 px-4 py-2 text-xs font-medium text-violet-200 transition-colors hover:border-violet-400/50 hover:bg-violet-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          Load Sample Request
        </button>
      </div>
    </div>
  );
}
