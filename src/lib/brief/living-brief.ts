import { z } from "zod";
import {
  clarificationQuestionSchema,
  generateClarificationQuestions,
} from "@/lib/brief/clarification-questions";
import {
  verifiedConfirmedItemSchema,
  verifiedMissingDecisionItemSchema,
  verifiedUnclearItemSchema,
} from "@/lib/schemas/analysis";
import type { BriefAnalysisResult } from "@/types/brief";

export const LIVING_BRIEF_STORAGE_KEY = "briefready.living-brief.v1";

export const deliverableItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  completed: z.boolean(),
  source: z.enum(["ai_verified", "manual"]),
  status: z.enum(["confirmed", "to_be_confirmed"]),
  sourceQuote: z.string().nullable(),
  sourceRequirementId: z.string().nullable(),
});

export const acceptanceCriterionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  source: z.enum(["ai_verified", "manual"]),
  status: z.enum(["confirmed", "to_be_confirmed"]),
  sourceQuote: z.string().nullable(),
});

export const responsibilityItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  source: z.enum(["ai_verified", "manual"]),
  sourceQuote: z.string().nullable(),
});

export const customBriefSectionSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  content: z.string(),
});

export const livingBriefDocumentSchema = z.object({
  version: z.literal(1),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  modelUsed: z.string().min(1),
  originalRequest: z.string().min(1),
  overview: z.object({
    projectName: z.string().min(1),
    projectObjective: z.string(),
    projectSummary: z.string(),
    projectType: z.string(),
  }),
  confirmedRequirements: z.array(verifiedConfirmedItemSchema),
  unclearRequirements: z.array(
    verifiedUnclearItemSchema.extend({
      briefStatus: z.literal("TO BE CONFIRMED"),
    })
  ),
  missingDecisions: z.array(verifiedMissingDecisionItemSchema),
  deliverables: z.array(deliverableItemSchema),
  unresolvedDeliverables: z.array(deliverableItemSchema),
  acceptanceCriteria: z.array(acceptanceCriterionSchema),
  responsibilities: z.object({
    client: z.array(responsibilityItemSchema),
    developer: z.array(responsibilityItemSchema),
    shared: z.array(responsibilityItemSchema),
    unassigned: z.array(responsibilityItemSchema),
  }),
  customSections: z.array(customBriefSectionSchema),
  clarificationQuestions: z.array(clarificationQuestionSchema).default([]),
  evidenceMetadata: z.object({
    verifiedEvidencePercentage: z.number(),
    rejectedUnsupportedClaimsCount: z.number(),
    contradictionsCount: z.number(),
    locationCount: z.number().optional(),
  }),
});

export type DeliverableItem = z.infer<typeof deliverableItemSchema>;
export type AcceptanceCriterion = z.infer<typeof acceptanceCriterionSchema>;
export type ResponsibilityItem = z.infer<typeof responsibilityItemSchema>;
export type CustomBriefSection = z.infer<typeof customBriefSectionSchema>;
export type LivingBriefDocument = z.infer<typeof livingBriefDocumentSchema>;

/**
 * Deterministically maps a verified Phase 3 BriefAnalysisResult into an
 * editable Phase 4 LivingBriefDocument without inventing any deliverables,
 * acceptance criteria, or responsibilities.
 */
export function createLivingBriefFromAnalysis(
  analysis: BriefAnalysisResult
): LivingBriefDocument {
  const now = new Date().toISOString();

  // Deliverables: ONLY from confirmed requirements of deliverable/page_count/feature types
  const deliverables: DeliverableItem[] = analysis.confirmedRequirements
    .filter(
      (req) =>
        req.requirementType === "deliverable" ||
        req.requirementType === "page_count" ||
        req.requirementType === "feature"
    )
    .map((req) => ({
      id: `deliv-${req.id}`,
      title: req.title,
      completed: false,
      source: "ai_verified" as const,
      status: "confirmed" as const,
      sourceQuote: req.supportingQuotation,
      sourceRequirementId: req.id,
    }));

  // Unresolved deliverables kept separate (from unclear requirements)
  const unresolvedDeliverables: DeliverableItem[] =
    analysis.unclearRequirements.map((req) => ({
      id: `unres-deliv-${req.id}`,
      title: `${req.title} (TO BE CONFIRMED)`,
      completed: false,
      source: "ai_verified" as const,
      status: "to_be_confirmed" as const,
      sourceQuote: req.supportingQuotation,
      sourceRequirementId: req.id,
    }));

  // Acceptance criteria: only explicitly supported criteria, else TO BE CONFIRMED
  const hasExplicitCriteria = analysis.missingDecisions.every(
    (m) => m.missingArea !== "acceptance_criteria"
  );
  const acceptanceCriteria: AcceptanceCriterion[] = hasExplicitCriteria
    ? analysis.confirmedRequirements
        .filter((req) => req.requirementType === "tech_constraint")
        .map((req) => ({
          id: `ac-${req.id}`,
          text: req.description,
          source: "ai_verified" as const,
          status: "confirmed" as const,
          sourceQuote: req.supportingQuotation,
        }))
    : [
        {
          id: "ac-tbc-1",
          text: "Acceptance criteria not specified in client request — TO BE CONFIRMED with stakeholder.",
          source: "ai_verified" as const,
          status: "to_be_confirmed" as const,
          sourceQuote: null,
        },
      ];

  // Responsibilities: only assign when explicitly supported by verified quotes
  const clientResp: ResponsibilityItem[] = [];
  const developerResp: ResponsibilityItem[] = [];
  const sharedResp: ResponsibilityItem[] = [];
  const unassignedResp: ResponsibilityItem[] = [];

  for (const req of analysis.confirmedRequirements) {
    if (req.requirementType !== "responsibility") continue;
    const textLower = `${req.title} ${req.supportingQuotation}`.toLowerCase();
    const item: ResponsibilityItem = {
      id: `resp-${req.id}`,
      text: req.description,
      source: "ai_verified",
      sourceQuote: req.supportingQuotation,
    };

    if (/\bclient\b|\bcustomer\b|\bwe will supply\b|\bwe provide\b/.test(textLower)) {
      clientResp.push(item);
    } else if (/\bdeveloper\b|\bagency\b|\bteam will build\b/.test(textLower)) {
      developerResp.push(item);
    } else if (/\bshared\b|\bboth\b|\btogether\b/.test(textLower)) {
      sharedResp.push(item);
    } else {
      unassignedResp.push(item);
    }
  }

  // Flag missing content ownership as unassigned if present
  for (const missing of analysis.missingDecisions) {
    if (missing.missingArea === "content_ownership") {
      unassignedResp.push({
        id: `resp-missing-${missing.id}`,
        text: `${missing.title} — TO BE CONFIRMED`,
        source: "ai_verified",
        sourceQuote: null,
      });
    }
  }

  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    modelUsed: analysis.modelUsed,
    originalRequest: analysis.originalRequest,
    overview: {
      projectName: analysis.projectOverview.projectName,
      projectObjective: analysis.projectOverview.summary,
      projectSummary: analysis.projectOverview.summary,
      projectType: analysis.projectOverview.inferredDomain,
    },
    confirmedRequirements: analysis.confirmedRequirements,
    unclearRequirements: analysis.unclearRequirements.map((u) => ({
      ...u,
      briefStatus: "TO BE CONFIRMED" as const,
    })),
    missingDecisions: analysis.missingDecisions,
    deliverables,
    unresolvedDeliverables,
    acceptanceCriteria,
    responsibilities: {
      client: clientResp,
      developer: developerResp,
      shared: sharedResp,
      unassigned: unassignedResp,
    },
    customSections: [],
    clarificationQuestions: generateClarificationQuestions(analysis),
    evidenceMetadata: {
      verifiedEvidencePercentage:
        analysis.scopeIntegrity.verifiedEvidencePercentage,
      rejectedUnsupportedClaimsCount:
        analysis.scopeIntegrity.rejectedUnsupportedClaimsCount,
      contradictionsCount: analysis.scopeIntegrity.contradictionsCount,
    },
  };
}

export interface PersistedBriefState {
  analysisResult: BriefAnalysisResult;
  livingBrief: LivingBriefDocument;
  savedAt: string;
}

export function saveBriefStateToStorage(state: PersistedBriefState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      LIVING_BRIEF_STORAGE_KEY,
      JSON.stringify(state)
    );
    return true;
  } catch {
    return false;
  }
}

export function loadBriefStateFromStorage(): PersistedBriefState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LIVING_BRIEF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedBriefState;
    const validatedBrief = livingBriefDocumentSchema.safeParse(
      parsed.livingBrief
    );
    if (!validatedBrief.success || !parsed.analysisResult) {
      return null;
    }
    return {
      analysisResult: parsed.analysisResult,
      livingBrief: validatedBrief.data,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function clearBriefStateFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LIVING_BRIEF_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
