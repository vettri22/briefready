"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Loader2,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  ComposedClarificationMessage,
  ComposerChannel,
} from "@/lib/brief/clarification-composer";
import type { ClarificationQuestion } from "@/lib/brief/clarification-questions";
import { cn } from "@/lib/utils/cn";

interface ClarificationComposerPanelProps {
  projectName: string;
  projectType: string;
  questions: ClarificationQuestion[];
}

export function ClarificationComposerPanel({
  projectName,
  projectType,
  questions,
}: ClarificationComposerPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [channel, setChannel] = useState<ComposerChannel>("email");
  const [priorityScope, setPriorityScope] = useState<"all" | "blockers">("all");
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<ComposedClarificationMessage | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedQuestions =
    priorityScope === "blockers"
      ? questions.filter((q) => q.priority === "P0" || q.priority === "P1")
      : questions;

  async function handleCompose() {
    if (selectedQuestions.length === 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/compose-clarification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName,
          projectType,
          channel,
          questions: selectedQuestions,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: ComposedClarificationMessage;
      };
      if (json.ok && json.data) {
        setDraft(json.data);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!draft) return;
    const fullText =
      draft.channel === "chat"
        ? draft.body
        : `Subject: ${draft.subject}\n\n${draft.body}`;
    await navigator.clipboard.writeText(fullText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  if (questions.length === 0) return null;

  return (
    <div className="rounded-xl border border-cyan-500/25 bg-[#050814]/80 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-cyan-400" />
            <span className="text-xs font-semibold text-slate-100">
              Intelligent Client Clarification Composer
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Drafts messages strictly from selected unresolved questions to
            resolve uncertainty — never invents scope or sends automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsOpen((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/25"
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          {isOpen ? "Hide Composer" : "Compose Client Message"}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "email", label: "Email" },
                  { id: "chat", label: "Slack / WhatsApp" },
                  { id: "formal", label: "Formal Follow-Up" },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setChannel(c.id)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-[11px] font-medium",
                    channel === c.id
                      ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200"
                      : "border-slate-800 bg-[#090e1f] text-slate-400 hover:text-slate-200"
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPriorityScope("all")}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px]",
                  priorityScope === "all"
                    ? "border-violet-400/60 bg-violet-500/15 text-violet-200"
                    : "border-slate-800 bg-[#090e1f] text-slate-400"
                )}
              >
                All ({questions.length})
              </button>
              <button
                type="button"
                onClick={() => setPriorityScope("blockers")}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px]",
                  priorityScope === "blockers"
                    ? "border-violet-400/60 bg-violet-500/15 text-violet-200"
                    : "border-slate-800 bg-[#090e1f] text-slate-400"
                )}
              >
                P0 + P1 Only
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCompose}
            disabled={loading || selectedQuestions.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Drafting Safe Message…
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Client Draft ({selectedQuestions.length} questions)
              </>
            )}
          </button>

          {draft && (
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#090e1f] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {draft.mode === "gemini"
                    ? "Gemini Draft (Scope-Verified)"
                    : "Deterministic Scope-Safe Template"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-cyan-400" />
                        Copy Draft
                      </>
                    )}
                  </button>
                  <a
                    href={`mailto:?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <Mail className="h-3 w-3" />
                    Open Email
                  </a>
                </div>
              </div>

              {draft.guardNote && (
                <p className="text-[11px] text-amber-300">{draft.guardNote}</p>
              )}

              {draft.channel !== "chat" && (
                <div>
                  <label
                    htmlFor="composer-subject"
                    className="block text-[10px] uppercase tracking-wider text-slate-400"
                  >
                    Subject
                  </label>
                  <input
                    id="composer-subject"
                    type="text"
                    value={draft.subject}
                    onChange={(e) =>
                      setDraft({ ...draft, subject: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-[#050814] px-2.5 py-1.5 text-xs text-slate-100 focus:border-cyan-400/70 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="composer-body"
                  className="block text-[10px] uppercase tracking-wider text-slate-400"
                >
                  Editable Client Message
                </label>
                <textarea
                  id="composer-body"
                  rows={8}
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-[#050814] p-2.5 text-xs leading-relaxed text-slate-200 focus:border-cyan-400/70 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
