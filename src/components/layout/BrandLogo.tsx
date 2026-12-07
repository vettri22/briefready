import { cn } from "@/lib/utils/cn";

interface BrandLogoProps {
  className?: string;
  showTagline?: boolean;
}

export function BrandLogo({ className, showTagline = false }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/30 bg-gradient-to-br from-violet-600/25 via-indigo-950/80 to-cyan-500/20 shadow-[0_0_24px_-6px_rgba(139,92,246,0.55)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-cyan-300"
        >
          <path
            d="M5 5.5C5 4.67157 5.67157 4 6.5 4H14.5L19 8.5V18.5C19 19.3284 18.3284 20 17.5 20H6.5C5.67157 20 5 19.3284 5 18.5V5.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M14 4V9H19"
            stroke="#A78BFA"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 13.5L10.75 15.75L15.5 11"
            stroke="#22D3EE"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="flex flex-col">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold tracking-tight text-slate-100">
            Brief<span className="text-cyan-400">Ready</span>
          </span>
          <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-violet-300">
            Phase 4
          </span>
        </div>
        {showTagline && (
          <span className="hidden text-xs text-slate-400 sm:block">
            Evidence-first project brief intelligence
          </span>
        )}
      </div>
    </div>
  );
}
