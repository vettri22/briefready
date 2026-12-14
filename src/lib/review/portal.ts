import crypto from "node:crypto";
import { z } from "zod";
import type { LivingBriefDocument } from "@/lib/brief/living-brief";

export const reviewDecisionSchema = z.enum([
  "approved",
  "changes_requested",
  "commented",
]);

export const clientReviewSubmissionSchema = z.object({
  reviewerName: z
    .string()
    .trim()
    .min(1, "Please enter your name before submitting.")
    .max(120),
  reviewerEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .or(z.literal(""))
    .optional()
    .default(""),
  decision: reviewDecisionSchema,
  questionAnswers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        questionText: z.string().min(1),
        answer: z.string().trim().max(2000),
      })
    )
    .optional()
    .default([]),
  generalNotes: z.string().trim().max(4000).optional().default(""),
});

export type ClientReviewSubmission = z.infer<
  typeof clientReviewSubmissionSchema
>;

export interface SanitizedReviewSnapshot {
  briefVersion: number;
  projectName: string;
  projectType: string;
  projectObjective: string;
  projectSummary: string;
  confirmedRequirements: Array<{
    id: string;
    title: string;
    description: string;
    supportingQuotation: string;
    lineNumber: number;
  }>;
  unclearRequirements: Array<{
    id: string;
    title: string;
    description: string;
    supportingQuotation: string;
    clarifyingQuestion: string;
  }>;
  missingDecisions: Array<{
    id: string;
    title: string;
    description: string;
    clarifyingQuestion: string;
  }>;
  deliverables: Array<{
    id: string;
    title: string;
    completed: boolean;
    source: "ai_verified" | "manual";
  }>;
  unresolvedDeliverables: Array<{
    id: string;
    title: string;
  }>;
  acceptanceCriteria: Array<{
    id: string;
    text: string;
    status: "confirmed" | "to_be_confirmed";
  }>;
  clarificationQuestions: Array<{
    id: string;
    priority: "P0" | "P1" | "P2";
    questionText: string;
    reasonForAsking: string;
    supportingQuotation: string | null;
  }>;
  originalRequest: string;
}

export function hashReviewToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateReviewToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashReviewToken(token),
  };
}

export function buildSanitizedReviewSnapshot(
  brief: LivingBriefDocument,
  briefVersion: number
): SanitizedReviewSnapshot {
  return {
    briefVersion,
    projectName: brief.overview.projectName,
    projectType: brief.overview.projectType,
    projectObjective: brief.overview.projectObjective,
    projectSummary: brief.overview.projectSummary,
    confirmedRequirements: brief.confirmedRequirements.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      supportingQuotation: r.supportingQuotation,
      lineNumber: r.evidenceLocation.lineNumber,
    })),
    unclearRequirements: brief.unclearRequirements.map((u) => ({
      id: u.id,
      title: u.title,
      description: u.description,
      supportingQuotation: u.supportingQuotation,
      clarifyingQuestion: u.clarifyingQuestion,
    })),
    missingDecisions: brief.missingDecisions.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      clarifyingQuestion: m.clarifyingQuestion,
    })),
    deliverables: brief.deliverables.map((d) => ({
      id: d.id,
      title: d.title,
      completed: d.completed,
      source: d.source,
    })),
    unresolvedDeliverables: brief.unresolvedDeliverables.map((d) => ({
      id: d.id,
      title: d.title,
    })),
    acceptanceCriteria: brief.acceptanceCriteria.map((ac) => ({
      id: ac.id,
      text: ac.text,
      status: ac.status,
    })),
    clarificationQuestions: (brief.clarificationQuestions ?? []).map((q) => ({
      id: q.id,
      priority: q.priority,
      questionText: q.questionText,
      reasonForAsking: q.reasonForAsking,
      supportingQuotation: q.supportingQuotation,
    })),
    originalRequest: brief.originalRequest,
  };
}

export function validateReviewLinkState(
  link: { is_revoked: boolean; expires_at: string },
  now: Date = new Date()
):
  | { valid: true }
  | {
      valid: false;
      status: 410;
      code: "LINK_REVOKED" | "LINK_EXPIRED";
      message: string;
    } {
  if (link.is_revoked) {
    return {
      valid: false,
      status: 410,
      code: "LINK_REVOKED",
      message: "This client review link has been revoked by the project owner.",
    };
  }

  const expiresAt = new Date(link.expires_at);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime()) {
    return {
      valid: false,
      status: 410,
      code: "LINK_EXPIRED",
      message: "This client review link has expired.",
    };
  }

  return { valid: true };
}
