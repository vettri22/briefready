"use client";

import type { ReactNode } from "react";
import {
  FileCheck2,
  FileEdit,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { cn } from "@/lib/utils/cn";

export type ActiveNavTab = "workspace" | "analysis" | "editor";

interface AppShellProps {
  activeTab: ActiveNavTab;
  onTabChange: (tab: ActiveNavTab) => void;
  hasAnalysis?: boolean;
  hasUnsavedBriefChanges?: boolean;
  children: ReactNode;
}

export function AppShell({
  activeTab,
  onTabChange,
  hasAnalysis = false,
  hasUnsavedBriefChanges = false,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#050814]/90 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo showTagline />

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-1 rounded-xl border border-slate-800/90 bg-[#090e1f]/95 p-1 shadow-inner shadow-black/40"
          >
            <button
              type="button"
              onClick={() => onTabChange("workspace")}
              aria-current={activeTab === "workspace" ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 sm:px-3.5 sm:text-sm",
                activeTab === "workspace"
                  ? "bg-violet-500/20 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
              )}
            >
              <FileCheck2 className="h-4 w-4 text-cyan-400" />
              <span>Workspace</span>
            </button>

            <button
              type="button"
              onClick={() => onTabChange("analysis")}
              aria-current={activeTab === "analysis" ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 sm:px-3.5 sm:text-sm",
                activeTab === "analysis"
                  ? "bg-violet-500/20 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
              )}
            >
              <LineChart className="h-4 w-4 text-violet-400" />
              <span>Analysis</span>
              {hasAnalysis && (
                <span
                  title="Analysis ready"
                  className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onTabChange("editor")}
              aria-current={activeTab === "editor" ? "page" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 sm:px-3.5 sm:text-sm",
                activeTab === "editor"
                  ? "bg-violet-500/20 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]"
                  : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
              )}
            >
              <FileEdit className="h-4 w-4 text-cyan-400" />
              <span>Brief Editor</span>
              {hasUnsavedBriefChanges && (
                <span
                  title="Unsaved brief changes"
                  className="h-1.5 w-1.5 rounded-full bg-amber-400"
                />
              )}
            </button>
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <div className="flex items-center gap-2 rounded-full border border-slate-800 bg-[#090e1f] px-3 py-1.5 text-xs text-slate-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-400" />
              </span>
              <span className="font-mono text-[11px] text-slate-300">
                Gemini Engine Active
              </span>
            </div>
            <div
              title="Strict evidence policy: never invent requirements"
              className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Zero-Hallucination Guard</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>

      <footer className="border-t border-slate-800/70 bg-[#050814]/70">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>
            BriefReady &middot; Evidence-based scoping for product, agency &amp;
            engineering teams.
          </p>
          <p className="font-mono text-[11px] text-slate-500">
            Phase 4: Living Project Brief Editor &amp; Export
          </p>
        </div>
      </footer>
    </div>
  );
}
