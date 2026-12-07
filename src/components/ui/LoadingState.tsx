import { CheckCircle2, Loader2 } from "lucide-react";

interface LoadingStateProps {
  title?: string;
  description?: string;
}

const ANALYSIS_STEPS = [
  "Validating request payload with Zod schema",
  "Extracting confirmed, unclear, and missing decisions via Gemini",
  "Running server-side verbatim quotation verification",
];

export function LoadingState({
  title = "Analyzing client request with Gemini…",
  description = "Extracting evidence-backed requirements and verifying quotations on the server.",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full flex-col justify-between rounded-2xl border border-violet-500/25 bg-[#090e1f]/90 p-6 shadow-xl sm:p-8"
    >
      <div>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-cyan-300">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">{title}</h2>
            <p className="text-xs text-slate-400">{description}</p>
          </div>
        </div>

        <ul className="mt-6 space-y-2.5">
          {ANALYSIS_STEPS.map((step, index) => (
            <li
              key={step}
              className="flex items-center gap-2.5 rounded-xl border border-slate-800/80 bg-[#0d1428]/70 px-3.5 py-2.5 text-xs text-slate-300"
            >
              {index === 0 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-400" />
              )}
              <span>{step}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 space-y-4">
          {[1, 2].map((row) => (
            <div
              key={row}
              className="rounded-xl border border-slate-800/80 bg-[#0d1428]/70 p-4"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="h-4 w-40 rounded-md bg-slate-800 animate-subtle-pulse" />
                <div className="h-5 w-20 rounded-full bg-slate-800 animate-subtle-pulse" />
              </div>
              <div className="mt-3 space-y-2">
                <div className="h-3 w-full rounded bg-slate-800/80 animate-subtle-pulse" />
                <div className="h-3 w-4/5 rounded bg-slate-800/70 animate-subtle-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 border-t border-slate-800/80 pt-4 text-xs text-slate-500">
        Every confirmed and unclear quote is verified verbatim against your
        original input.
      </div>
    </div>
  );
}
