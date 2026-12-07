"use client";

import { AlertOctagon, RefreshCw, RotateCcw } from "lucide-react";
import type { WorkspaceError } from "@/types/brief";

interface ErrorStateProps {
  error: WorkspaceError;
  onReset: () => void;
  onRetry?: () => void;
}

export function ErrorState({ error, onReset, onRetry }: ErrorStateProps) {
  const canRetry =
    Boolean(onRetry) && error.code !== "VALIDATION_ERROR";

  return (
    <div
      role="alert"
      className="flex h-full flex-col justify-between rounded-2xl border border-rose-500/30 bg-[#090e1f]/95 p-6 shadow-xl sm:p-8"
    >
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
            <AlertOctagon className="h-5 w-5" />
          </div>
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
              {error.code}
            </span>
            <h2 className="text-base font-semibold text-slate-100">
              {error.title}
            </h2>
          </div>
        </div>

        <p className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-4 text-sm leading-relaxed text-rose-200/90">
          {error.message}
        </p>

        {error.fieldErrors && Object.keys(error.fieldErrors).length > 0 && (
          <ul className="mt-4 space-y-2 text-xs text-slate-300">
            {Object.entries(error.fieldErrors).map(([field, msg]) => (
              <li
                key={field}
                className="flex items-start gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
              >
                <span className="font-mono text-rose-300">{field}:</span>
                <span>{msg}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-800/80 pt-5">
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Dismiss &amp; Edit Request
        </button>

        {canRetry && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Analysis
          </button>
        )}
      </div>
    </div>
  );
}
