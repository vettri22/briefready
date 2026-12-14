"use client";

import { Clock, RotateCcw, ShieldCheck } from "lucide-react";
import type { AnalysisHistoryEntry } from "@/lib/projects/project-store";

interface AnalysisHistoryDrawerProps {
  history: AnalysisHistoryEntry[];
  onRestoreEntry: (entry: AnalysisHistoryEntry) => void;
}

export function AnalysisHistoryDrawer({
  history,
  onRestoreEntry,
}: AnalysisHistoryDrawerProps) {
  return (
    <section
      aria-label="Analysis History"
      className="mb-5 rounded-2xl border border-cyan-500/25 bg-[#090e1f]/95 p-4 shadow-xl"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
          <Clock className="h-4 w-4 text-cyan-400" />
          <span>Project Analysis History ({history.length})</span>
        </div>
        <span className="text-[11px] text-slate-500">
          Restore any previous snapshot into the workspace
        </span>
      </div>

      {history.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/60 p-4 text-center text-xs text-slate-500">
          No analysis runs recorded for this project yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {history.map((entry) => (
            <article
              key={entry.id}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0d1428]/70 p-3"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-slate-400">
                    {new Date(entry.createdAt).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    <ShieldCheck className="h-2.5 w-2.5" />
                    {entry.analysis.confirmedRequirements.length} SAID &middot;{" "}
                    {entry.analysis.missingDecisions.length} MISSING
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-slate-300">
                  {entry.originalRequest}
                </p>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-800/80 pt-2">
                <span className="font-mono text-[10px] text-violet-300">
                  {entry.modelUsed}
                </span>
                <button
                  type="button"
                  onClick={() => onRestoreEntry(entry)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3 text-cyan-400" />
                  Restore
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
