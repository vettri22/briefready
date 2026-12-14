"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  HelpCircle,
  ShieldCheck,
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

        <h2 className="text-xl font-semibold tracking-tight text-slate-50">
          Know what was said. Discover what is missing. Agree before you build.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          BriefReady helps freelancers understand the real scope of a project
          before committing to it — separating verified client statements from
          ambiguities, missing decisions, and client-approved agreements.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.04] p-3.5">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  SAID
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Explicitly stated by the client with verbatim source evidence.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-3.5">
            <div className="flex items-start gap-2.5">
              <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  UNCLEAR
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Mentioned in the request but ambiguous or lacking detail.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.04] p-3.5">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                  MISSING
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Relevant decisions not provided — never invented or guessed.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.04] p-3.5">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  AGREED
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  Scope explicitly reviewed and approved by the client for a
                  specific brief version.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-500">
          Want to see how BriefReady handles an incomplete request?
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
