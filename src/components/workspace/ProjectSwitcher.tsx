"use client";

import { useState } from "react";
import {
  ChevronDown,
  Cloud,
  FolderKanban,
  HardDrive,
  History,
  LogIn,
  LogOut,
  Plus,
  Trash2,
} from "lucide-react";
import type { ProjectRecord, ProjectStatus } from "@/lib/projects/project-store";
import { cn } from "@/lib/utils/cn";

interface ProjectSwitcherProps {
  projects: ProjectRecord[];
  activeProject: ProjectRecord;
  userEmail: string | null;
  isCloudSyncing: boolean;
  showHistory: boolean;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (title: string) => void;
  onDeleteProject: (projectId: string) => void;
  onToggleHistory: () => void;
  onOpenAuth: () => void;
  onDemoSignIn?: () => void;
  onSignOut: () => void;
}

const STATUS_BADGE: Record<ProjectStatus, { label: string; classes: string }> = {
  draft: {
    label: "Draft",
    classes: "border-slate-700 bg-slate-800/80 text-slate-300",
  },
  in_review: {
    label: "In Review",
    classes: "border-cyan-500/35 bg-cyan-500/10 text-cyan-300",
  },
  changes_requested: {
    label: "Changes Requested",
    classes: "border-amber-500/35 bg-amber-500/10 text-amber-300",
  },
  approved: {
    label: "Approved",
    classes: "border-emerald-500/35 bg-emerald-500/10 text-emerald-300",
  },
};

export function ProjectSwitcher({
  projects,
  activeProject,
  userEmail,
  isCloudSyncing,
  showHistory,
  onSelectProject,
  onCreateProject,
  onDeleteProject,
  onToggleHistory,
  onOpenAuth,
  onDemoSignIn,
  onSignOut,
}: ProjectSwitcherProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const badge = STATUS_BADGE[activeProject.status];

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onCreateProject(trimmed);
    setNewTitle("");
    setCreating(false);
    setDropdownOpen(false);
  }

  return (
    <div className="mb-6 rounded-2xl border border-slate-800/85 bg-[#090e1f]/90 px-4 py-3 shadow-[0_12px_32px_-16px_rgba(0,0,0,0.75)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {/* Active Project Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((p) => !p)}
              aria-expanded={dropdownOpen}
              aria-label="Switch project"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#050814] px-3 py-2 text-xs font-medium text-slate-100 hover:border-violet-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <FolderKanban className="h-4 w-4 text-cyan-400" />
              <span className="max-w-[180px] truncate sm:max-w-[260px]">
                {activeProject.title}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                v{activeProject.briefVersion}
              </span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-slate-400 transition-transform",
                  dropdownOpen && "rotate-180"
                )}
              />
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setDropdownOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-700 bg-[#090e1f] p-2 shadow-2xl">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Projects ({projects.length})
                  </div>
                  <div className="mt-1 max-h-60 space-y-1 overflow-y-auto">
                    {projects.map((proj) => {
                      const isActive = proj.id === activeProject.id;
                      const pBadge = STATUS_BADGE[proj.status];
                      return (
                        <button
                          key={proj.id}
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            setDropdownOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors",
                            isActive
                              ? "border border-violet-500/40 bg-violet-500/15 text-white"
                              : "border border-transparent text-slate-300 hover:bg-slate-800/70"
                          )}
                        >
                          <span className="truncate font-medium">
                            {proj.title}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px]",
                              pBadge.classes
                            )}
                          >
                            {pBadge.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          <span
            className={cn(
              "rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium",
              badge.classes
            )}
          >
            {badge.label}
          </span>

          <button
            type="button"
            onClick={() => setCreating((p) => !p)}
            className="inline-flex items-center gap-1 rounded-xl border border-violet-500/35 bg-violet-500/15 px-2.5 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
          >
            <Plus className="h-3.5 w-3.5" />
            New Project
          </button>

          <button
            type="button"
            onClick={onToggleHistory}
            aria-pressed={showHistory}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70",
              showHistory
                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                : "border-slate-800 bg-[#050814] text-slate-300 hover:border-slate-700"
            )}
          >
            <History className="h-3.5 w-3.5 text-cyan-400" />
            History ({activeProject.analysisHistory.length})
          </button>

          {projects.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteProject(activeProject.id)}
              aria-label={`Delete project ${activeProject.title}`}
              className="rounded-xl border border-slate-800 bg-[#050814] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Storage & Auth Status */}
        <div className="flex flex-wrap items-center gap-2">
          {userEmail ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300">
                <Cloud className="h-3.5 w-3.5" />
                {isCloudSyncing ? "Syncing…" : userEmail}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                <LogOut className="h-3 w-3" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-[11px] text-slate-400">
                <HardDrive className="h-3 w-3 text-cyan-400" />
                Guest Local Mode
              </span>
              <span
                title="Judge Demo Account"
                className="rounded-lg border border-violet-500/25 bg-violet-500/10 px-2.5 py-1 font-mono text-[10px] text-violet-200"
              >
                Demo: demo@briefready.app / BriefReadyDemo2026!
              </span>
              {onDemoSignIn && (
                <button
                  type="button"
                  onClick={onDemoSignIn}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Demo Sign In
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            </>
          )}
        </div>
      </div>

      {creating && (
        <form
          onSubmit={handleCreateSubmit}
          className="mt-3 flex flex-wrap gap-2 border-t border-slate-800/80 pt-3"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New project name (e.g., Acme Client Portal)..."
            aria-label="New project name"
            className="flex-1 rounded-xl border border-slate-800 bg-[#050814] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setCreating(false)}
            className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
