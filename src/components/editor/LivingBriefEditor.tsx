"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Download,
  FileDown,
  FileText,
  HelpCircle,
  Link2,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Square,
  Trash2,
  Users,
} from "lucide-react";
import { ClarificationQuestionsPanel } from "@/components/dashboard/ClarificationQuestionsPanel";
import {
  downloadBriefAsPdf,
  downloadMarkdownFile,
  formatBriefAsPlainText,
} from "@/lib/brief/exporters";
import type {
  AcceptanceCriterion,
  DeliverableItem,
  LivingBriefDocument,
  ResponsibilityItem,
} from "@/lib/brief/living-brief";
import { cn } from "@/lib/utils/cn";

export interface ClientReviewRecord {
  id: string;
  reviewed_brief_version: number;
  reviewer_name: string;
  reviewer_email: string;
  decision: "approved" | "changes_requested" | "commented";
  question_answers: Array<{
    questionId: string;
    questionText: string;
    answer: string;
  }>;
  general_notes: string;
  created_at: string;
}

interface LivingBriefEditorProps {
  brief: LivingBriefDocument;
  hasUnsavedChanges: boolean;
  lastSavedAt: string | null;
  projectId?: string;
  projectStatus?: "draft" | "in_review" | "changes_requested" | "approved";
  briefVersion?: number;
  isAuthenticated?: boolean;
  clientReviews?: ClientReviewRecord[];
  onRefreshReviews?: () => Promise<void> | void;
  onOpenAuth?: () => void;
  onChange: (updated: LivingBriefDocument) => void;
  onSave: () => void;
  onResetToAi: () => void;
  onGoToWorkspace: () => void;
}

type ResponsibilityBucket = "client" | "developer" | "shared" | "unassigned";

const BUCKET_META: Array<{
  key: ResponsibilityBucket;
  label: string;
  placeholder: string;
}> = [
  {
    key: "client",
    label: "Client Responsibilities",
    placeholder: "Add client responsibility...",
  },
  {
    key: "developer",
    label: "Developer Responsibilities",
    placeholder: "Add developer responsibility...",
  },
  {
    key: "shared",
    label: "Shared Responsibilities",
    placeholder: "Add shared responsibility...",
  },
  {
    key: "unassigned",
    label: "Unassigned / To Be Confirmed",
    placeholder: "Add unassigned responsibility...",
  },
];

export function LivingBriefEditor({
  brief,
  hasUnsavedChanges,
  lastSavedAt,
  projectId,
  projectStatus = "draft",
  briefVersion = 1,
  isAuthenticated = false,
  clientReviews = [],
  onRefreshReviews,
  onOpenAuth,
  onChange,
  onSave,
  onResetToAi,
  onGoToWorkspace,
}: LivingBriefEditorProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [newDeliverable, setNewDeliverable] = useState("");
  const [newCriterion, setNewCriterion] = useState("");
  const [newRespText, setNewRespText] = useState<
    Record<ResponsibilityBucket, string>
  >({
    client: "",
    developer: "",
    shared: "",
    unassigned: "",
  });
  const [newSectionTitle, setNewSectionTitle] = useState("");
  const [showOriginalRequest, setShowOriginalRequest] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareLinkData, setShareLinkData] = useState<{
    linkId: string;
    reviewUrl: string;
    briefVersion: number;
    expiresAt: string;
  } | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  async function handleCreateReviewLink() {
    if (!projectId) return;
    setShareLoading(true);
    setShareError(null);
    try {
      const res = await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/review-link`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expiresInDays: 14 }),
        }
      );
      const json = (await res.json()) as {
        ok: boolean;
        data?: {
          linkId: string;
          reviewPath: string;
          briefVersion: number;
          expiresAt: string;
        };
        error?: { message: string };
      };
      if (!res.ok || !json.ok || !json.data) {
        setShareError(json.error?.message ?? "Could not create review link.");
        return;
      }
      setShareLinkData({
        linkId: json.data.linkId,
        reviewUrl: `${window.location.origin}${json.data.reviewPath}`,
        briefVersion: json.data.briefVersion,
        expiresAt: json.data.expiresAt,
      });
    } catch {
      setShareError("Network error while creating review link.");
    } finally {
      setShareLoading(false);
    }
  }

  async function handleRevokeReviewLink() {
    if (!projectId || !shareLinkData) return;
    setShareLoading(true);
    try {
      await fetch(
        `/api/projects/${encodeURIComponent(projectId)}/review-link`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ linkId: shareLinkData.linkId }),
        }
      );
      setShareLinkData(null);
    } finally {
      setShareLoading(false);
    }
  }

  function updateBrief(updater: (prev: LivingBriefDocument) => LivingBriefDocument) {
    const next = updater(brief);
    onChange({
      ...next,
      updatedAt: new Date().toISOString(),
    });
  }

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(formatBriefAsPlainText(brief));
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  }

  async function handleDownloadPdf() {
    setExportingPdf(true);
    try {
      await downloadBriefAsPdf(brief);
    } finally {
      setExportingPdf(false);
    }
  }

  function handleAddDeliverable() {
    const title = newDeliverable.trim();
    if (!title) return;
    const item: DeliverableItem = {
      id: `deliv-manual-${Date.now()}`,
      title,
      completed: false,
      source: "manual",
      status: "confirmed",
      sourceQuote: null,
      sourceRequirementId: null,
    };
    updateBrief((prev) => ({
      ...prev,
      deliverables: [...prev.deliverables, item],
    }));
    setNewDeliverable("");
  }

  function handleAddCriterion() {
    const text = newCriterion.trim();
    if (!text) return;
    const item: AcceptanceCriterion = {
      id: `ac-manual-${Date.now()}`,
      text,
      source: "manual",
      status: "confirmed",
      sourceQuote: null,
    };
    updateBrief((prev) => ({
      ...prev,
      acceptanceCriteria: [...prev.acceptanceCriteria, item],
    }));
    setNewCriterion("");
  }

  function handleAddResponsibility(bucket: ResponsibilityBucket) {
    const text = newRespText[bucket].trim();
    if (!text) return;
    const item: ResponsibilityItem = {
      id: `resp-manual-${Date.now()}`,
      text,
      source: "manual",
      sourceQuote: null,
    };
    updateBrief((prev) => ({
      ...prev,
      responsibilities: {
        ...prev.responsibilities,
        [bucket]: [...prev.responsibilities[bucket], item],
      },
    }));
    setNewRespText((prev) => ({ ...prev, [bucket]: "" }));
  }

  function handleAddCustomSection() {
    const title = newSectionTitle.trim();
    if (!title) return;
    updateBrief((prev) => ({
      ...prev,
      customSections: [
        ...prev.customSections,
        {
          id: `sec-${Date.now()}`,
          title,
          content: "",
        },
      ],
    }));
    setNewSectionTitle("");
  }

  return (
    <div className="space-y-6">
      {/* Editor Toolbar */}
      <div className="sticky top-[65px] z-20 rounded-2xl border border-slate-800/90 bg-[#090e1f]/95 p-4 shadow-[0_14px_40px_-14px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Living Project Brief
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
              v{briefVersion}
            </span>
            {hasUnsavedChanges ? (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                Unsaved changes
              </span>
            ) : (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300"
              >
                <Check className="h-3 w-3" />
                {lastSavedAt ? "Saved to browser" : "Synced"}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>

            <button
              type="button"
              onClick={onResetToAi}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
              Reset to AI Version
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              {copiedText ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-cyan-400" />
                  Copy Text
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadMarkdownFile(brief)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <Download className="h-3.5 w-3.5 text-violet-400" />
              Markdown
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-colors hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 disabled:opacity-50"
            >
              <FileDown className="h-3.5 w-3.5" />
              {exportingPdf ? "Generating PDF…" : "Export PDF"}
            </button>
          </div>
        </div>
      </div>

      {/* Feature 1 — Project Overview */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-100">
            1. Project Overview
          </h2>
          <button
            type="button"
            onClick={() => setShowOriginalRequest((p) => !p)}
            className="inline-flex items-center gap-1.5 text-xs text-cyan-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded"
          >
            <FileText className="h-3.5 w-3.5" />
            {showOriginalRequest
              ? "Hide Original Request"
              : "View Original Request"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="brief-project-name"
              className="block text-xs font-medium text-slate-300"
            >
              Project Name
            </label>
            <input
              id="brief-project-name"
              type="text"
              value={brief.overview.projectName}
              onChange={(e) =>
                updateBrief((prev) => ({
                  ...prev,
                  overview: { ...prev.overview, projectName: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#050814] px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="brief-project-type"
              className="block text-xs font-medium text-slate-300"
            >
              Project Type
            </label>
            <input
              id="brief-project-type"
              type="text"
              value={brief.overview.projectType}
              onChange={(e) =>
                updateBrief((prev) => ({
                  ...prev,
                  overview: { ...prev.overview, projectType: e.target.value },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#050814] px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="brief-project-objective"
              className="block text-xs font-medium text-slate-300"
            >
              Project Objective
            </label>
            <textarea
              id="brief-project-objective"
              rows={2}
              value={brief.overview.projectObjective}
              onChange={(e) =>
                updateBrief((prev) => ({
                  ...prev,
                  overview: {
                    ...prev.overview,
                    projectObjective: e.target.value,
                  },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#050814] p-3 text-xs leading-relaxed text-slate-100 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="brief-project-summary"
              className="block text-xs font-medium text-slate-300"
            >
              Project Summary
            </label>
            <textarea
              id="brief-project-summary"
              rows={3}
              value={brief.overview.projectSummary}
              onChange={(e) =>
                updateBrief((prev) => ({
                  ...prev,
                  overview: {
                    ...prev.overview,
                    projectSummary: e.target.value,
                  },
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-800 bg-[#050814] p-3 text-xs leading-relaxed text-slate-100 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>
        </div>

        {showOriginalRequest && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-[#050814] p-3.5">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Original Client Request (Read-Only Verbatim)
            </div>
            <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
              {brief.originalRequest}
            </pre>
          </div>
        )}
      </section>

      {/* Feature 2 — Requirements */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-100">
          2. Requirements (Evidence-Preserved)
        </h2>

        {/* A. Confirmed Requirements */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>
              A. SAID — Confirmed Requirements (
              {brief.confirmedRequirements.length})
            </span>
          </div>
          {brief.confirmedRequirements.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
              No confirmed requirements passed verbatim and semantic
              verification.
            </p>
          ) : (
            brief.confirmedRequirements.map((req, idx) => (
              <div
                key={req.id}
                className="rounded-xl border border-emerald-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">
                    {req.title}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    <ShieldCheck className="h-2.5 w-2.5" />
                    Verified &middot; Line {req.evidenceLocation.lineNumber}
                  </span>
                </div>
                <label htmlFor={`conf-desc-${req.id}`} className="sr-only">
                  Edit confirmed requirement {req.title}
                </label>
                <textarea
                  id={`conf-desc-${req.id}`}
                  rows={2}
                  value={req.description}
                  onChange={(e) => {
                    const value = e.target.value;
                    updateBrief((prev) => ({
                      ...prev,
                      confirmedRequirements: prev.confirmedRequirements.map(
                        (item, i) =>
                          i === idx ? { ...item, description: value } : item
                      ),
                    }));
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-[#050814] p-2.5 text-xs text-slate-200 focus:border-cyan-400/70 focus:outline-none"
                />
                <blockquote className="mt-2 rounded-lg border border-slate-800/80 bg-[#050814]/80 px-2.5 py-1.5 text-[11px] italic text-cyan-200/85">
                  Original Quote: &ldquo;{req.supportingQuotation}&rdquo;
                </blockquote>
              </div>
            ))
          )}
        </div>

        {/* B. Unclear Requirements */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <HelpCircle className="h-4 w-4" />
            <span>
              B. UNCLEAR Requirements — TO BE CONFIRMED (
              {brief.unclearRequirements.length})
            </span>
          </div>
          {brief.unclearRequirements.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
              No unclear requirements.
            </p>
          ) : (
            brief.unclearRequirements.map((req, idx) => (
              <div
                key={req.id}
                className="rounded-xl border border-amber-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">
                    {req.title}
                  </span>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                    TO BE CONFIRMED
                  </span>
                </div>
                <label htmlFor={`unclear-desc-${req.id}`} className="sr-only">
                  Edit unclear requirement {req.title}
                </label>
                <textarea
                  id={`unclear-desc-${req.id}`}
                  rows={2}
                  value={req.description}
                  onChange={(e) => {
                    const value = e.target.value;
                    updateBrief((prev) => ({
                      ...prev,
                      unclearRequirements: prev.unclearRequirements.map(
                        (item, i) =>
                          i === idx ? { ...item, description: value } : item
                      ),
                    }));
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-[#050814] p-2.5 text-xs text-slate-200 focus:border-cyan-400/70 focus:outline-none"
                />
                <blockquote className="mt-2 rounded-lg border border-slate-800/80 bg-[#050814]/80 px-2.5 py-1.5 text-[11px] italic text-amber-200/85">
                  Original Quote: &ldquo;{req.supportingQuotation}&rdquo;
                </blockquote>
              </div>
            ))
          )}
        </div>

        {/* C. Missing Decisions */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            <span>
              C. MISSING Decisions ({brief.missingDecisions.length})
            </span>
          </div>
          {brief.missingDecisions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
              No missing decisions.
            </p>
          ) : (
            brief.missingDecisions.map((m, idx) => (
              <div
                key={m.id}
                className="rounded-xl border border-rose-500/20 bg-[#0d1428]/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-100">
                    {m.title}
                  </span>
                  <span className="rounded-full border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                    TO BE CONFIRMED
                  </span>
                </div>
                <label htmlFor={`miss-desc-${m.id}`} className="sr-only">
                  Edit missing decision {m.title}
                </label>
                <textarea
                  id={`miss-desc-${m.id}`}
                  rows={2}
                  value={m.description}
                  onChange={(e) => {
                    const value = e.target.value;
                    updateBrief((prev) => ({
                      ...prev,
                      missingDecisions: prev.missingDecisions.map((item, i) =>
                        i === idx ? { ...item, description: value } : item
                      ),
                    }));
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-800 bg-[#050814] p-2.5 text-xs text-slate-200 focus:border-cyan-400/70 focus:outline-none"
                />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Feature 3 — Deliverables Checklist */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              3. Deliverables Checklist
            </h2>
            <p className="text-xs text-slate-400">
              AI items are strictly derived from confirmed deliverables.
              Unresolved items stay separate.
            </p>
          </div>
          <span className="font-mono text-xs text-cyan-300">
            {brief.deliverables.filter((d) => d.completed).length}/
            {brief.deliverables.length} completed
          </span>
        </div>

        <div className="space-y-2">
          {brief.deliverables.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-800 bg-[#050814]/50 p-3 text-xs text-slate-500">
              No confirmed deliverables supported by the client request. Add
              manual deliverables below if needed.
            </p>
          ) : (
            brief.deliverables.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#0d1428]/70 p-3"
              >
                <button
                  type="button"
                  aria-label={`Toggle ${item.title}`}
                  onClick={() =>
                    updateBrief((prev) => ({
                      ...prev,
                      deliverables: prev.deliverables.map((d, i) =>
                        i === idx ? { ...d, completed: !d.completed } : d
                      ),
                    }))
                  }
                  className="mt-0.5 text-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded"
                >
                  {item.completed ? (
                    <CheckSquare className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-500" />
                  )}
                </button>
                <div className="flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      aria-label="Deliverable title"
                      value={item.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateBrief((prev) => ({
                          ...prev,
                          deliverables: prev.deliverables.map((d, i) =>
                            i === idx ? { ...d, title: val } : d
                          ),
                        }));
                      }}
                      className={cn(
                        "flex-1 bg-transparent text-xs font-medium text-slate-100 focus:outline-none border-b border-transparent focus:border-cyan-400/50",
                        item.completed && "line-through text-slate-500"
                      )}
                    />
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                        item.source === "manual"
                          ? "border-violet-500/35 bg-violet-500/15 text-violet-300"
                          : "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                      )}
                    >
                      {item.source === "manual"
                        ? "Manually Added"
                        : "AI Verified"}
                    </span>
                  </div>
                  {item.sourceQuote && (
                    <p className="text-[11px] italic text-slate-400">
                      Evidence: &ldquo;{item.sourceQuote}&rdquo;
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${item.title}`}
                  onClick={() =>
                    updateBrief((prev) => ({
                      ...prev,
                      deliverables: prev.deliverables.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                  className="text-slate-500 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70 rounded"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newDeliverable}
            onChange={(e) => setNewDeliverable(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddDeliverable();
              }
            }}
            placeholder="Add manual deliverable..."
            aria-label="New manual deliverable"
            className="flex-1 rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddDeliverable}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3.5 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>

        {brief.unresolvedDeliverables.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-4">
            <div className="text-xs font-semibold text-amber-300">
              Unresolved Deliverables (TO BE CONFIRMED)
            </div>
            {brief.unresolvedDeliverables.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-3"
              >
                <div className="flex-1 text-xs text-amber-100">
                  {item.title}
                  {item.sourceQuote && (
                    <p className="mt-1 text-[11px] italic text-slate-400">
                      Quote: &ldquo;{item.sourceQuote}&rdquo;
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={`Remove unresolved ${item.title}`}
                  onClick={() =>
                    updateBrief((prev) => ({
                      ...prev,
                      unresolvedDeliverables:
                        prev.unresolvedDeliverables.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Feature 4 — Acceptance Criteria */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-100">
          4. Acceptance Criteria
        </h2>

        <div className="space-y-2">
          {brief.acceptanceCriteria.map((ac, idx) => (
            <div
              key={ac.id}
              className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#0d1428]/70 p-3"
            >
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-mono text-[10px]",
                      ac.status === "to_be_confirmed"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        : "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                    )}
                  >
                    {ac.status === "to_be_confirmed"
                      ? "TO BE CONFIRMED"
                      : "Confirmed"}
                  </span>
                  {ac.source === "manual" && (
                    <span className="rounded-full border border-violet-500/35 bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-300">
                      Manually Added
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  aria-label="Acceptance criterion"
                  value={ac.text}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateBrief((prev) => ({
                      ...prev,
                      acceptanceCriteria: prev.acceptanceCriteria.map((c, i) =>
                        i === idx ? { ...c, text: val } : c
                      ),
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-[#050814] px-2.5 py-1.5 text-xs text-slate-200 focus:border-cyan-400/70 focus:outline-none"
                />
                {ac.sourceQuote && (
                  <p className="text-[11px] italic text-slate-400">
                    Evidence: &ldquo;{ac.sourceQuote}&rdquo;
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Delete criterion"
                onClick={() =>
                  updateBrief((prev) => ({
                    ...prev,
                    acceptanceCriteria: prev.acceptanceCriteria.filter(
                      (_, i) => i !== idx
                    ),
                  }))
                }
                className="text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newCriterion}
            onChange={(e) => setNewCriterion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCriterion();
              }
            }}
            placeholder="Add manually defined acceptance criterion..."
            aria-label="New acceptance criterion"
            className="flex-1 rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCriterion}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3.5 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </section>

      {/* Feature 5 — Responsibilities */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-semibold text-slate-100">
            5. Responsibilities
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {BUCKET_META.map(({ key, label, placeholder }) => {
            const items = brief.responsibilities[key];
            return (
              <div
                key={key}
                className="rounded-xl border border-slate-800 bg-[#0d1428]/60 p-4 space-y-2.5"
              >
                <h3 className="text-xs font-semibold text-slate-200">
                  {label}
                </h3>
                {items.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    None assigned from client evidence.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {items.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-2 rounded-lg border border-slate-800 bg-[#050814] p-2"
                      >
                        <input
                          type="text"
                          aria-label={`${label} item`}
                          value={item.text}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateBrief((prev) => ({
                              ...prev,
                              responsibilities: {
                                ...prev.responsibilities,
                                [key]: prev.responsibilities[key].map((r, i) =>
                                  i === idx ? { ...r, text: val } : r
                                ),
                              },
                            }));
                          }}
                          className="flex-1 bg-transparent text-xs text-slate-200 focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${item.text}`}
                          onClick={() =>
                            updateBrief((prev) => ({
                              ...prev,
                              responsibilities: {
                                ...prev.responsibilities,
                                [key]: prev.responsibilities[key].filter(
                                  (_, i) => i !== idx
                                ),
                              },
                            }))
                          }
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newRespText[key]}
                    onChange={(e) =>
                      setNewRespText((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddResponsibility(key);
                      }
                    }}
                    placeholder={placeholder}
                    aria-label={placeholder}
                    className="flex-1 rounded-lg border border-slate-800 bg-[#050814] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddResponsibility(key)}
                    aria-label={`Add to ${label}`}
                    className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Client Clarification Questions */}
      <ClarificationQuestionsPanel
        questions={brief.clarificationQuestions ?? []}
        projectName={brief.overview.projectName}
        projectType={brief.overview.projectType}
        onChange={(updated) =>
          updateBrief((prev) => ({
            ...prev,
            clarificationQuestions: updated,
          }))
        }
      />

      {/* Feature 6 — Custom Sections */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/95 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-100">
            6. Custom Brief Sections
          </h2>
          <button
            type="button"
            onClick={onGoToWorkspace}
            className="text-xs text-slate-400 hover:text-cyan-300"
          >
            Back to Workspace
          </button>
        </div>

        {brief.customSections.map((section, idx) => (
          <div
            key={section.id}
            className="rounded-xl border border-slate-800 bg-[#0d1428]/70 p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                aria-label="Custom section title"
                value={section.title}
                onChange={(e) => {
                  const val = e.target.value;
                  updateBrief((prev) => ({
                    ...prev,
                    customSections: prev.customSections.map((s, i) =>
                      i === idx ? { ...s, title: val } : s
                    ),
                  }));
                }}
                className="flex-1 bg-transparent text-sm font-semibold text-slate-100 focus:outline-none"
              />
              <button
                type="button"
                aria-label={`Remove section ${section.title}`}
                onClick={() =>
                  updateBrief((prev) => ({
                    ...prev,
                    customSections: prev.customSections.filter(
                      (_, i) => i !== idx
                    ),
                  }))
                }
                className="text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={3}
              aria-label={`Content for ${section.title}`}
              value={section.content}
              onChange={(e) => {
                const val = e.target.value;
                updateBrief((prev) => ({
                  ...prev,
                  customSections: prev.customSections.map((s, i) =>
                    i === idx ? { ...s, content: val } : s
                  ),
                }));
              }}
              placeholder="Write section notes..."
              className="w-full rounded-lg border border-slate-800 bg-[#050814] p-2.5 text-xs text-slate-200 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>
        ))}

        <div className="flex gap-2">
          <input
            type="text"
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddCustomSection();
              }
            }}
            placeholder="New custom section title (e.g., Milestones, Assumptions)..."
            aria-label="New custom section title"
            className="flex-1 rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCustomSection}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3.5 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Section
          </button>
        </div>
      </section>

      {/* Client Review & Approval Portal Link */}
      <section className="rounded-2xl border border-cyan-500/25 bg-[#090e1f]/95 p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Client Review &amp; Approval Portal
            </h2>
            <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
              v{briefVersion} &middot; {projectStatus.replace("_", " ")}
            </span>
          </div>
          {isAuthenticated ? (
            <div className="flex flex-wrap items-center gap-2">
              {onRefreshReviews && (
                <button
                  type="button"
                  onClick={() => void onRefreshReviews()}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Refresh Client Responses
                </button>
              )}
              <button
                type="button"
                onClick={handleCreateReviewLink}
                disabled={shareLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
              >
                <Link2 className="h-3.5 w-3.5" />
                {shareLoading ? "Generating Link…" : "Share for Client Review"}
              </button>
            </div>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20"
              >
                Sign In to Share Review Link
              </button>
            )
          )}
        </div>
        <p className="text-xs text-slate-400">
          Generates a versioned, token-gated snapshot link so your client can
          answer clarification questions and approve or request changes.
        </p>

        {shareError && (
          <p role="alert" className="text-xs text-rose-400">
            {shareError}
          </p>
        )}

        {shareLinkData && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-300">
              <span>
                Snapshot v{shareLinkData.briefVersion} ready &middot; Expires{" "}
                {new Date(shareLinkData.expiresAt).toLocaleDateString()}
              </span>
              <button
                type="button"
                onClick={handleRevokeReviewLink}
                className="text-rose-300 hover:underline"
              >
                Revoke Link
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                aria-label="Client review URL"
                value={shareLinkData.reviewUrl}
                className="flex-1 rounded-lg border border-slate-800 bg-[#050814] px-2.5 py-1.5 font-mono text-[11px] text-cyan-200"
              />
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(shareLinkData.reviewUrl);
                  setCopiedShareLink(true);
                  window.setTimeout(() => setCopiedShareLink(false), 1800);
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
              >
                {copiedShareLink ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        )}

        {isAuthenticated && (
          <div className="mt-3 space-y-2.5 border-t border-slate-800/80 pt-3">
            <div className="text-xs font-semibold text-slate-200">
              Client Responses &amp; Approvals ({clientReviews.length})
            </div>
            {clientReviews.length === 0 ? (
              <p className="text-xs text-slate-500">
                No client responses submitted yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {clientReviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-xl border border-slate-800 bg-[#0d1428]/70 p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">
                        {rev.reviewer_name}
                        {rev.reviewer_email ? ` (${rev.reviewer_email})` : ""}
                      </span>
                      <span
                        className={cn(
                          "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase",
                          rev.decision === "approved"
                            ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                            : "border-amber-500/35 bg-amber-500/15 text-amber-300"
                        )}
                      >
                        {rev.decision.replace("_", " ")} &middot; v
                        {rev.reviewed_brief_version}
                      </span>
                    </div>
                    {rev.question_answers.length > 0 && (
                      <div className="space-y-1.5">
                        {rev.question_answers.map((qa) => (
                          <div
                            key={qa.questionId}
                            className="rounded-lg border border-slate-800 bg-[#050814] p-2 text-[11px]"
                          >
                            <div className="text-slate-400">
                              Q: {qa.questionText}
                            </div>
                            <div className="mt-0.5 text-cyan-200">
                              A: {qa.answer}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {rev.general_notes && (
                      <p className="text-[11px] text-slate-300">
                        <strong>Notes:</strong> {rev.general_notes}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
