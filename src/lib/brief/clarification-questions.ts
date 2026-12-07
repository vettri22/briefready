import { z } from "zod";
import { priorityTierSchema } from "@/lib/schemas/analysis";
import type { BriefAnalysisResult } from "@/types/brief";

export const clarificationQuestionSchema = z.object({
  id: z.string().min(1),
  questionText: z.string().trim().min(1, "Question text cannot be empty."),
  priority: priorityTierSchema,
  priorityReason: z.string().trim().min(1),
  reasonForAsking: z.string().trim().min(1),
  relatedRequirement: z.string().trim().min(1),
  supportingQuotation: z.string().nullable(),
  source: z.enum(["ai_evidence", "manual"]),
});

export type ClarificationQuestion = z.infer<typeof clarificationQuestionSchema>;
export type ClarificationPriority = "P0" | "P1" | "P2";

const PRIORITY_ORDER: Record<ClarificationPriority, number> = {
  P0: 0,
  P1: 1,
  P2: 2,
};

export function normalizeQuestionKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ");
}

export function sortClarificationQuestions(
  questions: ClarificationQuestion[]
): ClarificationQuestion[] {
  return [...questions].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  );
}

function classifyVaguePhrasePriority(phrase: string): {
  priority: ClarificationPriority;
  priorityReason: string;
} {
  const lower = phrase.toLowerCase();
  if (
    /\b(asap|urgent|immediately|quickly|soon|fast)\b/.test(lower) ||
    /\b(affordable|cheap|budget)\b/.test(lower)
  ) {
    return {
      priority: "P0",
      priorityReason:
        "P0 Blocking: Timeline or budget ambiguity directly prevents reliable estimation and delivery commitment.",
    };
  }
  if (
    /\b(modern|professional|sleek|clean|user-friendly|intuitive)\b/.test(lower)
  ) {
    return {
      priority: "P2",
      priorityReason:
        "P2 Refinement: Subjective visual or UX preference that refines design direction without blocking core scope.",
    };
  }
  return {
    priority: "P1",
    priorityReason:
      "P1 Important: Ambiguous scope phrasing that materially affects implementation and acceptance criteria.",
  };
}

/**
 * Deterministically generates a deduplicated, prioritised list of client
 * clarification questions from verified Phase 3 analysis outputs.
 * Never invents answers or assumes unconfirmed features exist.
 */
export function generateClarificationQuestions(
  analysis: BriefAnalysisResult
): ClarificationQuestion[] {
  const dedupMap = new Map<string, ClarificationQuestion>();

  function addQuestion(candidate: ClarificationQuestion) {
    const trimmed = candidate.questionText.trim();
    if (!trimmed) return;
    const key = normalizeQuestionKey(trimmed);
    if (!key) return;

    const existing = dedupMap.get(key);
    if (!existing) {
      dedupMap.set(key, { ...candidate, questionText: trimmed });
      return;
    }

    // Keep the higher-priority version (P0 < P1 < P2)
    if (
      PRIORITY_ORDER[candidate.priority] < PRIORITY_ORDER[existing.priority]
    ) {
      dedupMap.set(key, { ...candidate, questionText: trimmed });
    }
  }

  // 1. Contradictions -> Always P0 Blocking
  for (const conflict of analysis.contradictions) {
    addQuestion({
      id: `cq-con-${conflict.id}`,
      questionText: `Which expectation should take priority for "${conflict.title}": "${conflict.statementA}" or "${conflict.statementB}"?`,
      priority: "P0",
      priorityReason:
        "P0 Blocking: Conflicting client statements prevent an agreed scope or delivery plan until resolved.",
      reasonForAsking: conflict.conflictExplanation,
      relatedRequirement: `Contradiction: ${conflict.title}`,
      supportingQuotation: `"${conflict.statementA}" / "${conflict.statementB}"`,
      source: "ai_evidence",
    });
  }

  // 2. Missing Decisions -> P0 for scope/deadline/budget blockers, P1 for ownership/acceptance
  for (const missing of analysis.missingDecisions) {
    const isBlocker =
      missing.priority === "P0" ||
      missing.missingArea === "budget" ||
      missing.missingArea === "deadline" ||
      missing.missingArea === "pages" ||
      missing.missingArea === "features";

    const priority: ClarificationPriority = isBlocker ? "P0" : missing.priority;
    const priorityReason =
      priority === "P0"
        ? `P0 Blocking: Missing ${missing.missingArea.replace("_", " ")} decision blocks accurate scoping and estimation.`
        : priority === "P1"
          ? `P1 Important: Unresolved ${missing.missingArea.replace("_", " ")} decision affects implementation and delivery.`
          : "P2 Refinement: Optional detail that improves alignment.";

    addQuestion({
      id: `cq-miss-${missing.id}`,
      questionText: missing.clarifyingQuestion,
      priority,
      priorityReason,
      reasonForAsking: `${missing.explanation} Impact: ${missing.impactOfUncertainty}`,
      relatedRequirement: `Missing Decision: ${missing.title}`,
      supportingQuotation: null,
      source: "ai_evidence",
    });
  }

  // 3. Unclear Requirements -> Preserve priority and verbatim quote
  for (const unclear of analysis.unclearRequirements) {
    const priorityReason =
      unclear.priority === "P0"
        ? "P0 Blocking: Ambiguity in this core requirement prevents reliable scoping."
        : unclear.priority === "P1"
          ? "P1 Important: Clarification materially affects implementation and deliverables."
          : "P2 Refinement: Non-blocking preference that refines execution.";

    addQuestion({
      id: `cq-unc-${unclear.id}`,
      questionText: unclear.clarifyingQuestion,
      priority: unclear.priority,
      priorityReason,
      reasonForAsking: `${unclear.explanation} Impact: ${unclear.impactOfUncertainty}`,
      relatedRequirement: `Unclear: ${unclear.title}`,
      supportingQuotation: unclear.supportingQuotation,
      source: "ai_evidence",
    });
  }

  // 4. Vague Language -> Classified by impact on timeline/budget vs implementation vs style
  for (const vague of analysis.vagueLanguage) {
    const { priority, priorityReason } = classifyVaguePhrasePriority(
      vague.exactPhrase
    );
    addQuestion({
      id: `cq-vague-${vague.id}`,
      questionText: vague.suggestedClientQuestion,
      priority,
      priorityReason,
      reasonForAsking: `${vague.whyAmbiguous} Decision needed: ${vague.decisionNeeded}`,
      relatedRequirement: `Vague Term: "${vague.exactPhrase}"`,
      supportingQuotation: vague.exactPhrase,
      source: "ai_evidence",
    });
  }

  return sortClarificationQuestions(Array.from(dedupMap.values()));
}

export function formatQuestionsForCopy(
  questions: ClarificationQuestion[]
): string {
  const sorted = sortClarificationQuestions(questions);
  if (sorted.length === 0) {
    return "No client clarification questions needed.";
  }

  const lines: string[] = [
    "Client Clarification Questions (Prioritised)",
    "============================================",
    "",
  ];

  sorted.forEach((q, idx) => {
    lines.push(`${idx + 1}. [${q.priority}] ${q.questionText}`);
    lines.push(`   - Related: ${q.relatedRequirement}`);
    lines.push(`   - Reason: ${q.reasonForAsking}`);
    if (q.supportingQuotation) {
      lines.push(`   - Source Quote: "${q.supportingQuotation}"`);
    }
    lines.push("");
  });

  return lines.join("\n").trim();
}
