import {
  detectInventedScopeViolation,
  hasSemanticQuoteRelevance,
  shouldDowngradeToUnclear,
} from "@/lib/ai/scope-protection";
import type {
  BriefAnalysisResult,
  EvidenceLocation,
  GeminiRawAnalysis,
  RejectedClaim,
  ScopeIntegritySummary,
  VerifiedConfirmedItem,
  VerifiedContradictionItem,
  VerifiedMissingDecisionItem,
  VerifiedUnclearItem,
  VerifiedVagueLanguageItem,
  VerificationStats,
} from "@/types/brief";

/**
 * Locates a verbatim quotation inside `source` and returns its character span
 * and 1-based line number, or `null` if it does not exist verbatim.
 */
export function locateVerbatimEvidence(
  quote: string,
  source: string
): EvidenceLocation | null {
  const trimmed = quote.trim();
  if (!trimmed || !source) {
    return null;
  }
  const startIndex = source.indexOf(trimmed);
  if (startIndex === -1) {
    return null;
  }
  const endIndex = startIndex + trimmed.length;
  const lineNumber = source.slice(0, startIndex).split("\n").length;
  return {
    startIndex,
    endIndex,
    lineNumber,
    matchedText: trimmed,
  };
}

/**
 * Backward-compatible boolean helper for verbatim quote verification.
 */
export function isVerbatimQuoteInSource(quote: string, source: string): boolean {
  return locateVerbatimEvidence(quote, source) !== null;
}

/**
 * Locates a flagged vague phrase inside `source` (case-insensitive allowed
 * while still requiring the exact phrase characters).
 */
export function locatePhraseEvidence(
  phrase: string,
  source: string
): EvidenceLocation | null {
  const trimmed = phrase.trim();
  if (!trimmed || !source) {
    return null;
  }
  let startIndex = source.indexOf(trimmed);
  if (startIndex === -1) {
    startIndex = source.toLowerCase().indexOf(trimmed.toLowerCase());
  }
  if (startIndex === -1) {
    return null;
  }
  const matchedText = source.slice(startIndex, startIndex + trimmed.length);
  const endIndex = startIndex + trimmed.length;
  const lineNumber = source.slice(0, startIndex).split("\n").length;
  return {
    startIndex,
    endIndex,
    lineNumber,
    matchedText,
  };
}

export function isPhraseInSource(phrase: string, source: string): boolean {
  return locatePhraseEvidence(phrase, source) !== null;
}

/**
 * Server-side Evidence Verification & Scope Protection Engine:
 * 1. Preserves `originalRequest` character-for-character.
 * 2. Verifies every quotation verbatim and attaches its source position.
 * 3. Rejects unverified quotations and invented scope claims (pages, dates,
 *    payment providers, technologies, budgets).
 * 4. Applies deterministic Classification Guard (downgrading vague confirmed
 *    claims to Unclear).
 * 5. Attaches full Requirement Traceability and Scope Integrity Summary.
 */
export function verifyAnalysisEvidence(
  raw: GeminiRawAnalysis,
  originalRequest: string,
  modelUsed: string
): BriefAnalysisResult {
  const rejectedClaims: RejectedClaim[] = [];
  const verifiedConfirmed: VerifiedConfirmedItem[] = [];
  const verifiedUnclear: VerifiedUnclearItem[] = [];

  let rejectedConfirmedCount = 0;
  let downgradedToUnclearCount = 0;
  let rejectedUnclearCount = 0;

  // 1. Verify Confirmed Requirements + Scope Protection + Classification Guard
  for (const item of raw.confirmedRequirements) {
    const location = locateVerbatimEvidence(
      item.supportingQuotation,
      originalRequest
    );

    if (!location) {
      rejectedConfirmedCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: item.title,
        originalClassification: "confirmed",
        violationType: "unverified_quotation",
        reason:
          "Supporting quotation did not appear verbatim in the original client request.",
        attemptedQuotation: item.supportingQuotation,
      });
      continue;
    }

    if (
      !hasSemanticQuoteRelevance(
        `${item.title} ${item.description}`,
        item.supportingQuotation
      )
    ) {
      rejectedConfirmedCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: item.title,
        originalClassification: "confirmed",
        violationType: "unverified_quotation",
        reason:
          "Supporting quotation exists in the source text but is not semantically relevant to the claimed requirement.",
        attemptedQuotation: item.supportingQuotation,
      });
      continue;
    }

    const scopeViolation = detectInventedScopeViolation(
      `${item.title} ${item.description}`,
      originalRequest
    );

    if (scopeViolation) {
      rejectedConfirmedCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: item.title,
        originalClassification: "confirmed",
        violationType: scopeViolation.violationType,
        reason: scopeViolation.reason,
        attemptedQuotation: item.supportingQuotation,
      });
      continue;
    }

    const downgrade = shouldDowngradeToUnclear(item);
    if (downgrade) {
      downgradedToUnclearCount++;
      verifiedUnclear.push({
        id: item.id,
        title: item.title,
        description: item.description,
        classification: "unclear",
        supportingQuotation: location.matchedText,
        explanation: `${item.explanation} ${downgrade.reason}`,
        impactOfUncertainty: item.impactOfUncertainty,
        clarifyingQuestion: `What specific, measurable criteria define "${downgrade.matchedPhrase}" for "${item.title}"?`,
        priority: item.priority ?? "P1",
        evidenceStatus: "verified",
        clarificationStatus: "needs_clarification",
        evidenceLocation: location,
      });
      continue;
    }

    verifiedConfirmed.push({
      ...item,
      supportingQuotation: location.matchedText,
      priority: item.priority ?? "P1",
      evidenceStatus: "verified",
      clarificationStatus: "confirmed",
      evidenceLocation: location,
    });
  }

  // 2. Verify Unclear Requirements + Scope Protection
  for (const item of raw.unclearRequirements) {
    const location = locateVerbatimEvidence(
      item.supportingQuotation,
      originalRequest
    );

    if (!location) {
      rejectedUnclearCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: item.title,
        originalClassification: "unclear",
        violationType: "unverified_quotation",
        reason:
          "Supporting quotation for unclear requirement did not appear verbatim in the original client request.",
        attemptedQuotation: item.supportingQuotation,
      });
      continue;
    }

    const scopeViolation = detectInventedScopeViolation(
      `${item.title} ${item.description}`,
      originalRequest
    );

    if (scopeViolation) {
      rejectedUnclearCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: item.title,
        originalClassification: "unclear",
        violationType: scopeViolation.violationType,
        reason: scopeViolation.reason,
        attemptedQuotation: item.supportingQuotation,
      });
      continue;
    }

    verifiedUnclear.push({
      ...item,
      supportingQuotation: location.matchedText,
      priority: item.priority ?? "P1",
      evidenceStatus: "verified",
      clarificationStatus: "needs_clarification",
      evidenceLocation: location,
    });
  }

  // 3. Missing Decisions (never contain fabricated quotations, always TO BE CONFIRMED)
  const verifiedMissing: VerifiedMissingDecisionItem[] =
    raw.missingDecisions.map((item) => ({
      ...item,
      priority:
        item.priority ??
        (item.missingArea === "budget" || item.missingArea === "deadline"
          ? "P0"
          : "P1"),
      originalQuotation: null,
      evidenceStatus: "missing",
      clarificationStatus: "to_be_confirmed",
    }));

  // 4. Verify Vague Language Phrases
  const verifiedVague: VerifiedVagueLanguageItem[] = [];
  let rejectedVagueLanguageCount = 0;

  for (const item of raw.vagueLanguage) {
    const location = locatePhraseEvidence(item.exactPhrase, originalRequest);
    if (!location) {
      rejectedVagueLanguageCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: `Vague phrase: "${item.exactPhrase}"`,
        originalClassification: "vague_language",
        violationType: "unverified_quotation",
        reason:
          "Flagged vague phrase did not appear in the original client request.",
        attemptedQuotation: item.exactPhrase,
      });
      continue;
    }

    verifiedVague.push({
      ...item,
      exactPhrase: location.matchedText,
      evidenceStatus: "verified",
      evidenceLocation: location,
    });
  }

  // 5. Verify Contradictions (both statements must be verbatim)
  const verifiedContradictions: VerifiedContradictionItem[] = [];
  let rejectedContradictionsCount = 0;

  for (const item of raw.contradictions) {
    const locationA = locateVerbatimEvidence(item.statementA, originalRequest);
    const locationB = locateVerbatimEvidence(item.statementB, originalRequest);

    if (!locationA || !locationB) {
      rejectedContradictionsCount++;
      rejectedClaims.push({
        id: `rej-${item.id}`,
        originalClaimTitle: item.title,
        originalClassification: "contradiction",
        violationType: "unverified_quotation",
        reason:
          "One or both conflicting statements could not be verified verbatim in the original client request.",
        attemptedQuotation: !locationA ? item.statementA : item.statementB,
      });
      continue;
    }

    verifiedContradictions.push({
      ...item,
      statementA: locationA.matchedText,
      statementB: locationB.matchedText,
      evidenceStatus: "verified",
      clarificationStatus: "needs_clarification",
      locationA,
      locationB,
    });
  }

  const limitations = [...raw.analysisLimitations];
  const totalRejected = rejectedClaims.length;

  if (totalRejected > 0) {
    limitations.push(
      `Scope Protection & Evidence Verification rejected ${totalRejected} unsupported claim(s) (confirmed: ${rejectedConfirmedCount}, unclear: ${rejectedUnclearCount}, vague phrases: ${rejectedVagueLanguageCount}, contradictions: ${rejectedContradictionsCount}).`
    );
  }

  if (downgradedToUnclearCount > 0) {
    limitations.push(
      `Classification Guard downgraded ${downgradedToUnclearCount} subjective requirement(s) from Confirmed to Unclear due to undefined vague terminology.`
    );
  }

  const verificationStats: VerificationStats = {
    verifiedConfirmedCount: verifiedConfirmed.length,
    rejectedConfirmedCount,
    downgradedToUnclearCount,
    verifiedUnclearCount: verifiedUnclear.length,
    rejectedUnclearCount,
    verifiedVagueLanguageCount: verifiedVague.length,
    rejectedVagueLanguageCount,
    verifiedContradictionsCount: verifiedContradictions.length,
    rejectedContradictionsCount,
  };

  // 6. Compute Honest Scope Integrity Indicator
  const verifiedClaimsCount = verifiedConfirmed.length + verifiedUnclear.length;
  const totalEvaluatedClaims =
    verifiedClaimsCount + rejectedConfirmedCount + rejectedUnclearCount;
  const verifiedEvidencePercentage =
    totalEvaluatedClaims > 0
      ? Math.round((verifiedClaimsCount / totalEvaluatedClaims) * 100)
      : verifiedMissing.length > 0
        ? 100
        : 0;

  const scopeIntegrity: ScopeIntegritySummary = {
    verifiedEvidencePercentage,
    verifiedClaimsCount,
    rejectedUnsupportedClaimsCount: totalRejected,
    unresolvedDecisionsCount: verifiedUnclear.length + verifiedMissing.length,
    contradictionsCount: verifiedContradictions.length,
    rejectedClaims,
  };

  return {
    projectOverview: raw.projectOverview,
    originalRequest,
    confirmedRequirements: verifiedConfirmed,
    unclearRequirements: verifiedUnclear,
    missingDecisions: verifiedMissing,
    vagueLanguage: verifiedVague,
    contradictions: verifiedContradictions,
    riskAndPriorityAnalysis: raw.riskAndPriorityAnalysis,
    analysisLimitations: limitations,
    modelUsed,
    analyzedAt: new Date().toISOString(),
    verificationStats,
    scopeIntegrity,
  };
}
