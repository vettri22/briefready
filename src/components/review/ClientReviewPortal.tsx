"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Loader2,
  Send,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import type { SanitizedReviewSnapshot } from "@/lib/review/portal";
import { cn } from "@/lib/utils/cn";

interface ClientReviewPortalProps {
  token: string;
}

export function ClientReviewPortal({ token }: ClientReviewPortalProps) {
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const [snapshot, setSnapshot] = useState<SanitizedReviewSnapshot | null>(
    null
  );
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const [reviewerName, setReviewerName] = useState("");
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [generalNotes, setGeneralNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedDecision, setSubmittedDecision] = useState<{
    decision: string;
    reviewedBriefVersion: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/review/${encodeURIComponent(token)}`);
        const json = (await res.json()) as {
          ok: boolean;
          data?: {
            briefVersion: number;
            expiresAt: string;
            snapshot: SanitizedReviewSnapshot;
          };
          error?: { title: string; message: string };
        };
        if (!active) return;
        if (!res.ok || !json.ok || !json.data) {
          setErrorState({
            title: json.error?.title ?? "Review link unavailable",
            message:
              json.error?.message ??
              "This review link is invalid, expired, or has been revoked.",
          });
          return;
        }
        setSnapshot(json.data.snapshot);
        setExpiresAt(json.data.expiresAt);
      } catch {
        if (active) {
          setErrorState({
            title: "Unable to load review",
            message: "Network error while loading the project brief.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [token]);

  async function handleSubmit(
    decision: "approved" | "changes_requested" | "commented"
  ) {
    if (!snapshot) return;
    if (!reviewerName.trim()) {
      setSubmitError("Please enter your name before submitting your review.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const questionAnswers = snapshot.clarificationQuestions
        .filter((q) => (answers[q.id] ?? "").trim().length > 0)
        .map((q) => ({
          questionId: q.id,
          questionText: q.questionText,
          answer: (answers[q.id] ?? "").trim(),
        }));

      const res = await fetch(`/api/review/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName: reviewerName.trim(),
          reviewerEmail: reviewerEmail.trim(),
          decision,
          questionAnswers,
          generalNotes: generalNotes.trim(),
        }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        data?: { decision: string; reviewedBriefVersion: number };
        error?: { message: string };
      };

      if (!res.ok || !json.ok || !json.data) {
        setSubmitError(
          json.error?.message ?? "Failed to submit review decision."
        );
        return;
      }

      setSubmittedDecision(json.data);
    } catch {
      setSubmitError("Network error while submitting your review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/80 bg-[#050814]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo showTagline />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] text-cyan-300">
            <FileCheck2 className="h-3.5 w-3.5" />
            Client Review Portal
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {loading && (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-800 bg-[#090e1f] p-12 text-sm text-slate-300">
            <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
            <span>Loading evidence-verified brief…</span>
          </div>
        )}

        {!loading && errorState && (
          <div className="rounded-2xl border border-rose-500/30 bg-[#090e1f] p-8 text-center">
            <XCircle className="mx-auto h-10 w-10 text-rose-400" />
            <h1 className="mt-3 text-lg font-semibold text-slate-100">
              {errorState.title}
            </h1>
            <p className="mt-2 text-sm text-slate-400">{errorState.message}</p>
          </div>
        )}

        {!loading && snapshot && (
          <div className="space-y-6">
            {/* Client Guidance Banner */}
            <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/[0.08] via-violet-500/[0.06] to-transparent p-4 text-xs leading-relaxed text-slate-300">
              <strong className="font-semibold text-cyan-200">
                Welcome to your Project Brief Review:
              </strong>{" "}
              Please review the confirmed requirements below, answer any open
              clarification questions at the bottom, and choose{" "}
              <span className="font-medium text-emerald-300">
                Approve Scope
              </span>{" "}
              or{" "}
              <span className="font-medium text-amber-300">
                Request Changes
              </span>
              .
            </div>

            {/* Overview */}
            <section className="rounded-2xl border border-slate-800 bg-[#090e1f] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-400">
                  Brief Version v{snapshot.briefVersion}
                </span>
                {expiresAt && (
                  <span className="font-mono text-[11px] text-slate-500">
                    Expires {new Date(expiresAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <h1 className="mt-1 text-2xl font-semibold text-slate-100">
                {snapshot.projectName}
              </h1>
              <p className="mt-2 text-xs text-violet-300">
                {snapshot.projectType}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {snapshot.projectSummary}
              </p>
            </section>

            {/* Confirmed Requirements */}
            <section className="rounded-2xl border border-slate-800 bg-[#090e1f] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  SAID — Confirmed Requirements (
                  {snapshot.confirmedRequirements.length})
                </span>
              </div>
              {snapshot.confirmedRequirements.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No confirmed requirements yet.
                </p>
              ) : (
                snapshot.confirmedRequirements.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-emerald-500/20 bg-[#0d1428]/70 p-3.5"
                  >
                    <h3 className="text-xs font-semibold text-slate-100">
                      {r.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300">
                      {r.description}
                    </p>
                    <blockquote className="mt-2 rounded-lg border border-slate-800 bg-[#050814] px-3 py-1.5 text-[11px] italic text-cyan-200/85">
                      Quote (Line {r.lineNumber}): &ldquo;{r.supportingQuotation}
                      &rdquo;
                    </blockquote>
                  </div>
                ))
              )}
            </section>

            {/* Unclear & Missing (TO BE CONFIRMED) */}
            {(snapshot.unclearRequirements.length > 0 ||
              snapshot.missingDecisions.length > 0) && (
              <section className="rounded-2xl border border-amber-500/25 bg-[#090e1f] p-6 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <AlertTriangle className="h-4 w-4" />
                  <span>
                    UNCLEAR &amp; MISSING — Open Decisions (TO BE CONFIRMED)
                  </span>
                </div>
                {snapshot.unclearRequirements.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl border border-amber-500/20 bg-[#0d1428]/70 p-3 text-xs"
                  >
                    <div className="font-semibold text-slate-100">
                      {u.title}
                    </div>
                    <p className="mt-1 text-slate-300">{u.description}</p>
                    <p className="mt-1 italic text-amber-200/80">
                      &ldquo;{u.supportingQuotation}&rdquo;
                    </p>
                  </div>
                ))}
                {snapshot.missingDecisions.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-rose-500/20 bg-[#0d1428]/70 p-3 text-xs"
                  >
                    <div className="font-semibold text-slate-100">
                      {m.title}
                    </div>
                    <p className="mt-1 text-slate-300">{m.description}</p>
                  </div>
                ))}
              </section>
            )}

            {/* Interactive Client Response & Approval */}
            <section className="rounded-2xl border border-violet-500/30 bg-[#090e1f] p-6 space-y-4">
              {submittedDecision ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
                  <h2 className="mt-2 text-base font-semibold text-slate-100">
                    Review Recorded ({submittedDecision.decision.replace("_", " ")})
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Your response for Brief v
                    {submittedDecision.reviewedBriefVersion} has been saved for
                    the project team.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-cyan-400" />
                    <h2 className="text-base font-semibold text-slate-100">
                      Respond to Clarification Questions &amp; Approve Scope
                    </h2>
                  </div>

                  {snapshot.clarificationQuestions.length > 0 && (
                    <div className="space-y-3">
                      {snapshot.clarificationQuestions.map((q) => (
                        <div
                          key={q.id}
                          className="rounded-xl border border-slate-800 bg-[#0d1428]/70 p-3.5 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                                q.priority === "P0"
                                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                                  : q.priority === "P1"
                                    ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                    : "border-cyan-500/40 bg-cyan-500/15 text-cyan-300"
                              )}
                            >
                              {q.priority}
                            </span>
                            <span className="text-xs font-medium text-slate-100">
                              {q.questionText}
                            </span>
                          </div>
                          <textarea
                            rows={2}
                            value={answers[q.id] ?? ""}
                            onChange={(e) =>
                              setAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder="Your answer..."
                            aria-label={`Answer to ${q.questionText}`}
                            className="w-full rounded-lg border border-slate-800 bg-[#050814] p-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="reviewer-name"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Your Name *
                      </label>
                      <input
                        id="reviewer-name"
                        type="text"
                        required
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        placeholder="Jane Doe"
                        className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/70 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reviewer-email"
                        className="block text-xs font-medium text-slate-300"
                      >
                        Your Email (optional)
                      </label>
                      <input
                        id="reviewer-email"
                        type="email"
                        value={reviewerEmail}
                        onChange={(e) => setReviewerEmail(e.target.value)}
                        placeholder="jane@client.com"
                        className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/70 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reviewer-notes"
                      className="block text-xs font-medium text-slate-300"
                    >
                      Additional Notes (optional)
                    </label>
                    <textarea
                      id="reviewer-notes"
                      rows={3}
                      value={generalNotes}
                      onChange={(e) => setGeneralNotes(e.target.value)}
                      placeholder="Any additional feedback or scope notes..."
                      className="mt-1 w-full rounded-xl border border-slate-800 bg-[#050814] p-2.5 text-xs text-slate-100 focus:border-cyan-400/70 focus:outline-none"
                    />
                  </div>

                  {submitError && (
                    <p role="alert" className="text-xs text-rose-400">
                      {submitError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSubmit("approved")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve Scope (v{snapshot.briefVersion})
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSubmit("changes_requested")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Request Changes
                    </button>
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
