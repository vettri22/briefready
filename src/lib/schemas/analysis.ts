import { z } from "zod";
import { REQUEST_CONSTRAINTS } from "@/lib/schemas/brief";

export const analyzeRequestBodySchema = z.object({
  title: z
    .string()
    .trim()
    .max(120, "Project title must be 120 characters or fewer.")
    .optional(),
  rawRequest: z
    .string()
    .trim()
    .min(
      REQUEST_CONSTRAINTS.MIN_LENGTH,
      "Please enter a client project request before analyzing."
    )
    .max(
      REQUEST_CONSTRAINTS.MAX_LENGTH,
      `Request text cannot exceed ${REQUEST_CONSTRAINTS.MAX_LENGTH.toLocaleString()} characters.`
    ),
});

export const confirmedRequirementTypeSchema = z.enum([
  "deliverable",
  "feature",
  "page_count",
  "tech_constraint",
  "budget",
  "deadline",
  "responsibility",
  "other",
]);

export const missingAreaSchema = z.enum([
  "pages",
  "features",
  "content_ownership",
  "deadline",
  "budget",
  "acceptance_criteria",
  "other",
]);

export const priorityTierSchema = z.enum(["P0", "P1", "P2"]);

export const evidenceStatusSchema = z.enum([
  "verified",
  "missing",
  "rejected",
]);

export const clarificationStatusSchema = z.enum([
  "confirmed",
  "needs_clarification",
  "to_be_confirmed",
]);

export const evidenceLocationSchema = z.object({
  startIndex: z.number().int().nonnegative(),
  endIndex: z.number().int().positive(),
  lineNumber: z.number().int().positive(),
  matchedText: z.string().min(1),
});

export const confirmedItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  classification: z.literal("confirmed"),
  requirementType: confirmedRequirementTypeSchema,
  supportingQuotation: z.string().min(1),
  explanation: z.string().min(1),
  impactOfUncertainty: z.string().min(1),
  priority: priorityTierSchema.optional(),
});

export const unclearItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  classification: z.literal("unclear"),
  supportingQuotation: z.string().min(1),
  explanation: z.string().min(1),
  impactOfUncertainty: z.string().min(1),
  clarifyingQuestion: z.string().min(1),
  priority: priorityTierSchema.optional(),
});

export const missingDecisionItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  classification: z.literal("missing"),
  missingArea: missingAreaSchema,
  explanation: z.string().min(1),
  impactOfUncertainty: z.string().min(1),
  clarifyingQuestion: z.string().min(1),
  priority: priorityTierSchema.optional(),
});

export const vagueLanguageItemSchema = z.object({
  id: z.string().min(1),
  exactPhrase: z.string().min(1),
  whyAmbiguous: z.string().min(1),
  decisionNeeded: z.string().min(1),
  suggestedClientQuestion: z.string().min(1),
});

export const contradictionItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  statementA: z.string().min(1),
  statementB: z.string().min(1),
  conflictExplanation: z.string().min(1),
});

export const riskPriorityItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  priority: priorityTierSchema,
  priorityReason: z.string().min(1),
  impactIfUnresolved: z.string().min(1),
});

export const projectOverviewSchema = z.object({
  projectName: z.string().min(1),
  summary: z.string().min(1),
  inferredDomain: z.string().min(1),
  hasMeaningfulRequirements: z.boolean(),
});

/**
 * Raw structured output expected from Gemini before server-side
 * originalRequest preservation, evidence verification, and scope protection.
 */
export const geminiRawAnalysisSchema = z.object({
  projectOverview: projectOverviewSchema,
  confirmedRequirements: z.array(confirmedItemSchema),
  unclearRequirements: z.array(unclearItemSchema),
  missingDecisions: z.array(missingDecisionItemSchema),
  vagueLanguage: z.array(vagueLanguageItemSchema),
  contradictions: z.array(contradictionItemSchema),
  riskAndPriorityAnalysis: z.array(riskPriorityItemSchema),
  analysisLimitations: z.array(z.string().min(1)),
});

export const verifiedConfirmedItemSchema = confirmedItemSchema.extend({
  priority: priorityTierSchema,
  evidenceStatus: z.literal("verified"),
  clarificationStatus: z.literal("confirmed"),
  evidenceLocation: evidenceLocationSchema,
});

export const verifiedUnclearItemSchema = unclearItemSchema.extend({
  priority: priorityTierSchema,
  evidenceStatus: z.literal("verified"),
  clarificationStatus: z.literal("needs_clarification"),
  evidenceLocation: evidenceLocationSchema,
});

export const verifiedMissingDecisionItemSchema = missingDecisionItemSchema.extend({
  priority: priorityTierSchema,
  originalQuotation: z.null(),
  evidenceStatus: z.literal("missing"),
  clarificationStatus: z.literal("to_be_confirmed"),
});

export const verifiedVagueLanguageItemSchema = vagueLanguageItemSchema.extend({
  evidenceStatus: z.literal("verified"),
  evidenceLocation: evidenceLocationSchema,
});

export const verifiedContradictionItemSchema = contradictionItemSchema.extend({
  evidenceStatus: z.literal("verified"),
  clarificationStatus: z.literal("needs_clarification"),
  locationA: evidenceLocationSchema,
  locationB: evidenceLocationSchema,
});

export const scopeViolationTypeSchema = z.enum([
  "unverified_quotation",
  "invented_pages",
  "invented_deadline",
  "invented_payment_provider",
  "invented_technology",
  "invented_budget",
  "invented_feature_or_criteria",
]);

export const rejectedClaimSchema = z.object({
  id: z.string().min(1),
  originalClaimTitle: z.string().min(1),
  originalClassification: z.enum([
    "confirmed",
    "unclear",
    "vague_language",
    "contradiction",
  ]),
  violationType: scopeViolationTypeSchema,
  reason: z.string().min(1),
  attemptedQuotation: z.string().nullable(),
});

export const verificationStatsSchema = z.object({
  verifiedConfirmedCount: z.number().int().nonnegative(),
  rejectedConfirmedCount: z.number().int().nonnegative(),
  downgradedToUnclearCount: z.number().int().nonnegative(),
  verifiedUnclearCount: z.number().int().nonnegative(),
  rejectedUnclearCount: z.number().int().nonnegative(),
  verifiedVagueLanguageCount: z.number().int().nonnegative(),
  rejectedVagueLanguageCount: z.number().int().nonnegative(),
  verifiedContradictionsCount: z.number().int().nonnegative(),
  rejectedContradictionsCount: z.number().int().nonnegative(),
});

export const scopeIntegritySummarySchema = z.object({
  verifiedEvidencePercentage: z.number().min(0).max(100),
  verifiedClaimsCount: z.number().int().nonnegative(),
  rejectedUnsupportedClaimsCount: z.number().int().nonnegative(),
  unresolvedDecisionsCount: z.number().int().nonnegative(),
  contradictionsCount: z.number().int().nonnegative(),
  rejectedClaims: z.array(rejectedClaimSchema),
});

export const briefAnalysisResultSchema = z.object({
  projectOverview: projectOverviewSchema,
  originalRequest: z.string().min(1),
  confirmedRequirements: z.array(verifiedConfirmedItemSchema),
  unclearRequirements: z.array(verifiedUnclearItemSchema),
  missingDecisions: z.array(verifiedMissingDecisionItemSchema),
  vagueLanguage: z.array(verifiedVagueLanguageItemSchema),
  contradictions: z.array(verifiedContradictionItemSchema),
  riskAndPriorityAnalysis: z.array(riskPriorityItemSchema),
  analysisLimitations: z.array(z.string().min(1)),
  modelUsed: z.string().min(1),
  analyzedAt: z.string().datetime(),
  verificationStats: verificationStatsSchema,
  scopeIntegrity: scopeIntegritySummarySchema,
});

export type AnalyzeRequestBody = z.infer<typeof analyzeRequestBodySchema>;
export type ConfirmedItem = z.infer<typeof confirmedItemSchema>;
export type UnclearItem = z.infer<typeof unclearItemSchema>;
export type MissingDecisionItem = z.infer<typeof missingDecisionItemSchema>;
export type VagueLanguageItem = z.infer<typeof vagueLanguageItemSchema>;
export type ContradictionItem = z.infer<typeof contradictionItemSchema>;
export type RiskPriorityItem = z.infer<typeof riskPriorityItemSchema>;
export type GeminiRawAnalysis = z.infer<typeof geminiRawAnalysisSchema>;
export type EvidenceLocation = z.infer<typeof evidenceLocationSchema>;
export type VerifiedConfirmedItem = z.infer<typeof verifiedConfirmedItemSchema>;
export type VerifiedUnclearItem = z.infer<typeof verifiedUnclearItemSchema>;
export type VerifiedMissingDecisionItem = z.infer<
  typeof verifiedMissingDecisionItemSchema
>;
export type VerifiedVagueLanguageItem = z.infer<
  typeof verifiedVagueLanguageItemSchema
>;
export type VerifiedContradictionItem = z.infer<
  typeof verifiedContradictionItemSchema
>;
export type RejectedClaim = z.infer<typeof rejectedClaimSchema>;
export type ScopeViolationType = z.infer<typeof scopeViolationTypeSchema>;
export type ScopeIntegritySummary = z.infer<typeof scopeIntegritySummarySchema>;
export type VerificationStats = z.infer<typeof verificationStatsSchema>;
export type BriefAnalysisResult = z.infer<typeof briefAnalysisResultSchema>;
