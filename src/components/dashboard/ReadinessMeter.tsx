import type { ProjectBrief } from "@/types/brief";

interface ReadinessMeterProps {
  brief: ProjectBrief;
}

export function ReadinessMeter({ brief }: ReadinessMeterProps) {
  const confirmedCount = brief.confirmedRequirements.length;
  const unclearCount = brief.unclearRequirements.length;
  const missingCount = brief.missingDecisions.length;
  const total = confirmedCount + unclearCount + missingCount;
  const confirmedRatio = total > 0 ? Math.round((confirmedCount / total) * 100) : 0;

  return (
    <div className="rounded-2xl border border-slate-800/80 bg-[#0d1428]/85 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
            Evidence Coverage
          </span>
          <h3 className="mt-0.5 text-lg font-semibold text-slate-100">
            {brief.projectName}
          </h3>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-2xl font-semibold text-slate-100">
            {confirmedRatio}%
          </span>
          <span className="text-xs text-slate-400">confirmed items</span>
        </div>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
        <div
          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500"
          style={{ width: `${confirmedRatio}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-2">
          <div className="font-mono text-lg font-semibold text-emerald-300">
            {confirmedCount}
          </div>
          <div className="text-[11px] text-slate-400">Confirmed</div>
        </div>
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.05] px-3 py-2">
          <div className="font-mono text-lg font-semibold text-amber-300">
            {unclearCount}
          </div>
          <div className="text-[11px] text-slate-400">Unclear</div>
        </div>
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] px-3 py-2">
          <div className="font-mono text-lg font-semibold text-rose-300">
            {missingCount}
          </div>
          <div className="text-[11px] text-slate-400">Missing</div>
        </div>
      </div>
    </div>
  );
}
