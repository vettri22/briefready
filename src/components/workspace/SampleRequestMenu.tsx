"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, FileText, Sparkles } from "lucide-react";
import { SAMPLE_CLIENT_REQUESTS } from "@/lib/constants/samples";
import { cn } from "@/lib/utils/cn";
import type { SampleClientRequest } from "@/types/brief";

interface SampleRequestMenuProps {
  selectedSampleId: string | null;
  onSelectSample: (sample: SampleClientRequest) => void;
}

export function SampleRequestMenu({
  selectedSampleId,
  onSelectSample,
}: SampleRequestMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#0d1428] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/40 hover:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
      >
        <Sparkles className="h-3.5 w-3.5 text-violet-400" />
        <span>Sample Requests</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-slate-400 transition-transform",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            className="absolute right-0 z-20 mt-2 w-72 max-w-[calc(100vw-3rem)] rounded-2xl border border-slate-700/90 bg-[#090e1f] p-2 shadow-2xl shadow-black/70 sm:w-80"
          >
            <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Incomplete Client Request Samples
            </div>
            <div className="mt-1 space-y-1">
              {SAMPLE_CLIENT_REQUESTS.map((sample) => {
                const isSelected = sample.id === selectedSampleId;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectSample(sample);
                      setIsOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className={cn(
                      "w-full rounded-xl p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70",
                      isSelected
                        ? "border border-violet-500/40 bg-violet-500/10"
                        : "border border-transparent hover:bg-slate-800/70"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-100">
                        <FileText className="h-3.5 w-3.5 text-cyan-400" />
                        {sample.label}
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-400">
                        {sample.industry}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {sample.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
