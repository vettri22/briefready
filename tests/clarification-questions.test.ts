import assert from "node:assert/strict";
import test from "node:test";
import { verifyAnalysisEvidence } from "../src/lib/ai/evidence-verifier";
import {
  formatQuestionsForCopy,
  generateClarificationQuestions,
} from "../src/lib/brief/clarification-questions";
import {
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
} from "../src/lib/brief/exporters";
import { createLivingBriefFromAnalysis } from "../src/lib/brief/living-brief";
import type { GeminiRawAnalysis } from "../src/types/brief";

function makeRaw(overrides: Partial<GeminiRawAnalysis> = {}): GeminiRawAnalysis {
  return {
    projectOverview: {
      projectName: "Clarification Test",
      summary: "Test summary",
      inferredDomain: "Web App",
      hasMeaningfulRequirements: true,
    },
    confirmedRequirements: [],
    unclearRequirements: [],
    missingDecisions: [],
    vagueLanguage: [],
    contradictions: [],
    riskAndPriorityAnalysis: [],
    analysisLimitations: [],
    ...overrides,
  };
}

test("Generates P0 questions for missing deadline, missing budget, and contradictions", () => {
  const original =
    "Launch in January.\nLater statement: Launch in March.\nIntegrate payment functionality.";
  const raw = makeRaw({
    unclearRequirements: [
      {
        id: "u-pay",
        title: "Payment provider unspecified",
        description: "Payment functionality requested without provider.",
        classification: "unclear",
        supportingQuotation: "Integrate payment functionality.",
        explanation: "Gateway not named.",
        impactOfUncertainty: "Affects SDK and fees.",
        clarifyingQuestion: "Which payment gateway should be integrated?",
        priority: "P1",
      },
    ],
    missingDecisions: [
      {
        id: "m-budget",
        title: "Project Budget Missing",
        description: "No budget provided.",
        classification: "missing",
        missingArea: "budget",
        explanation: "Budget absent.",
        impactOfUncertainty: "Cannot scope.",
        clarifyingQuestion: "What is the approved budget range?",
      },
      {
        id: "m-deadline",
        title: "Target Deadline Missing",
        description: "No final launch date.",
        classification: "missing",
        missingArea: "deadline",
        explanation: "Deadline absent.",
        impactOfUncertainty: "Cannot schedule.",
        clarifyingQuestion: "What is the target launch date?",
      },
    ],
    contradictions: [
      {
        id: "con-1",
        title: "Conflicting launch months",
        description: "January vs March",
        statementA: "Launch in January.",
        statementB: "Launch in March.",
        conflictExplanation: "Two launch dates stated.",
      },
    ],
  });

  const analysis = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  const questions = generateClarificationQuestions(analysis);

  assert.equal(questions.length, 4);
  // First 3 should be P0 (contradiction + missing budget + missing deadline), last should be P1 (payment gateway)
  assert.equal(questions[0]?.priority, "P0");
  assert.equal(questions[1]?.priority, "P0");
  assert.equal(questions[2]?.priority, "P0");
  assert.equal(questions[3]?.priority, "P1");
  assert.equal(
    questions[3]?.supportingQuotation,
    "Integrate payment functionality."
  );

  // Missing budget & deadline must have null supportingQuotation
  const budgetQ = questions.find((q) =>
    q.questionText.includes("approved budget")
  );
  assert.equal(budgetQ?.supportingQuotation, null);
});

test("Classifies vague terminology priorities (ASAP -> P0, modern -> P2) and deduplicates identical questions", () => {
  const original = "Make it modern and launch ASAP.";
  const raw = makeRaw({
    unclearRequirements: [
      {
        id: "u1",
        title: "Timeline ASAP",
        description: "ASAP launch requested.",
        classification: "unclear",
        supportingQuotation: "launch ASAP",
        explanation: "No date.",
        impactOfUncertainty: "Schedule risk.",
        clarifyingQuestion: "What exact calendar date does ASAP mean?",
        priority: "P0",
      },
    ],
    vagueLanguage: [
      {
        id: "v1",
        exactPhrase: "ASAP",
        whyAmbiguous: "No calendar date.",
        decisionNeeded: "Target launch date.",
        // Duplicate question text (differing only in punctuation/case)
        suggestedClientQuestion: "  what exact calendar date does asap mean  ",
      },
      {
        id: "v2",
        exactPhrase: "modern",
        whyAmbiguous: "Subjective design preference.",
        decisionNeeded: "Reference examples.",
        suggestedClientQuestion: "Can you share 2-3 reference websites?",
      },
    ],
  });

  const analysis = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  const questions = generateClarificationQuestions(analysis);

  // Deduplicated from 3 down to 2, keeping P0 over P1/P2
  assert.equal(questions.length, 2);
  assert.equal(questions[0]?.priority, "P0");
  assert.equal(questions[1]?.priority, "P2");
  assert.equal(questions[1]?.supportingQuotation, "modern");
});

test("Returns empty list when no unresolved decisions exist and handles empty copy formatting", () => {
  const original = "Build three pages.";
  const raw = makeRaw({
    confirmedRequirements: [
      {
        id: "c1",
        title: "Three pages",
        description: "Build three pages.",
        classification: "confirmed",
        requirementType: "page_count",
        supportingQuotation: "Build three pages.",
        explanation: "Explicit.",
        impactOfUncertainty: "None.",
      },
    ],
  });

  const analysis = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  const questions = generateClarificationQuestions(analysis);

  assert.equal(questions.length, 0);
  assert.equal(
    formatQuestionsForCopy(questions),
    "No client clarification questions needed."
  );
});

test("Markdown, Plain Text, and Copy exports include prioritised clarification questions", () => {
  const original = "Integrate payment functionality.";
  const raw = makeRaw({
    unclearRequirements: [
      {
        id: "u1",
        title: "Payment gateway",
        description: "Provider unspecified.",
        classification: "unclear",
        supportingQuotation: "Integrate payment functionality.",
        explanation: "No provider named.",
        impactOfUncertainty: "Integration scope.",
        clarifyingQuestion: "Which payment provider should we integrate?",
        priority: "P0",
      },
    ],
  });

  const analysis = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  const brief = createLivingBriefFromAnalysis(analysis);

  const md = formatBriefAsMarkdown(brief);
  const txt = formatBriefAsPlainText(brief);
  const copyBlock = formatQuestionsForCopy(brief.clarificationQuestions);

  assert.ok(md.includes("## 8. Client Clarification Questions (Prioritised)"));
  assert.ok(
    md.includes("**[P0]** Which payment provider should we integrate?")
  );
  assert.ok(txt.includes("[P0] Which payment provider should we integrate?"));
  assert.ok(
    copyBlock.includes("1. [P0] Which payment provider should we integrate?")
  );
});
