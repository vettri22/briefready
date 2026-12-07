import assert from "node:assert/strict";
import test from "node:test";
import { verifyAnalysisEvidence } from "../src/lib/ai/evidence-verifier";
import {
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
} from "../src/lib/brief/exporters";
import { createLivingBriefFromAnalysis } from "../src/lib/brief/living-brief";
import type { GeminiRawAnalysis } from "../src/types/brief";

test("createLivingBriefFromAnalysis maps verified deliverables, preserves evidence, and never invents unsupported items", () => {
  const original =
    "Build three pages.\nClient will supply all copy.\nMake it modern.";
  const raw: GeminiRawAnalysis = {
    projectOverview: {
      projectName: "Three-Page Studio Site",
      summary: "Build a three-page website.",
      inferredDomain: "Marketing Website",
      hasMeaningfulRequirements: true,
    },
    confirmedRequirements: [
      {
        id: "c1",
        title: "Build three pages",
        description: "Build three web pages.",
        classification: "confirmed",
        requirementType: "page_count",
        supportingQuotation: "Build three pages.",
        explanation: "Explicit page count.",
        impactOfUncertainty: "Low.",
      },
      {
        id: "c2",
        title: "Client supplies copy",
        description: "Client will supply all copy.",
        classification: "confirmed",
        requirementType: "responsibility",
        supportingQuotation: "Client will supply all copy.",
        explanation: "Explicitly assigned to client.",
        impactOfUncertainty: "Low.",
      },
    ],
    unclearRequirements: [
      {
        id: "u1",
        title: "Modern design aesthetic",
        description: "Make it modern.",
        classification: "unclear",
        supportingQuotation: "Make it modern.",
        explanation: "Subjective term.",
        impactOfUncertainty: "Design ambiguity.",
        clarifyingQuestion: "Share reference sites.",
      },
    ],
    missingDecisions: [
      {
        id: "m1",
        title: "Acceptance Criteria Missing",
        description: "No acceptance criteria specified.",
        classification: "missing",
        missingArea: "acceptance_criteria",
        explanation: "Not mentioned.",
        impactOfUncertainty: "QA ambiguity.",
        clarifyingQuestion: "What defines sign-off?",
      },
    ],
    vagueLanguage: [],
    contradictions: [],
    riskAndPriorityAnalysis: [],
    analysisLimitations: [],
  };

  const analysis = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  const brief = createLivingBriefFromAnalysis(analysis);

  assert.equal(brief.originalRequest, original);
  assert.equal(brief.deliverables.length, 1);
  assert.equal(brief.deliverables[0]?.title, "Build three pages");
  assert.equal(brief.deliverables[0]?.source, "ai_verified");
  assert.equal(brief.deliverables[0]?.sourceQuote, "Build three pages.");

  // Unclear items stay in unresolvedDeliverables
  assert.equal(brief.unresolvedDeliverables.length, 1);
  assert.equal(brief.unresolvedDeliverables[0]?.status, "to_be_confirmed");

  // Unspecified acceptance criteria marked TO BE CONFIRMED
  assert.equal(brief.acceptanceCriteria.length, 1);
  assert.equal(brief.acceptanceCriteria[0]?.status, "to_be_confirmed");

  // Responsibility assigned only when supported
  assert.equal(brief.responsibilities.client.length, 1);
  assert.equal(brief.responsibilities.developer.length, 0);
});

test("formatBriefAsMarkdown and formatBriefAsPlainText include confirmed, unresolved, and source quotations", () => {
  const original = "Build three pages.";
  const analysis = verifyAnalysisEvidence(
    {
      projectOverview: {
        projectName: "Sample Brief",
        summary: "Three-page build.",
        inferredDomain: "Web",
        hasMeaningfulRequirements: true,
      },
      confirmedRequirements: [
        {
          id: "c1",
          title: "Three pages",
          description: "Build three pages.",
          classification: "confirmed",
          requirementType: "page_count",
          supportingQuotation: "Build three pages.",
          explanation: "Explicit.",
          impactOfUncertainty: "Low.",
        },
      ],
      unclearRequirements: [],
      missingDecisions: [
        {
          id: "m1",
          title: "Budget Missing",
          description: "No budget provided.",
          classification: "missing",
          missingArea: "budget",
          explanation: "Missing.",
          impactOfUncertainty: "High.",
          clarifyingQuestion: "What is the budget?",
        },
      ],
      vagueLanguage: [],
      contradictions: [],
      riskAndPriorityAnalysis: [],
      analysisLimitations: [],
    },
    original,
    "gemini-3.5-flash"
  );

  const brief = createLivingBriefFromAnalysis(analysis);
  const md = formatBriefAsMarkdown(brief);
  const txt = formatBriefAsPlainText(brief);

  assert.ok(md.includes("# Sample Brief"));
  assert.ok(md.includes('Evidence (Line 1): "Build three pages."'));
  assert.ok(md.includes("Budget Missing"));
  assert.ok(md.includes("TO BE CONFIRMED"));
  assert.ok(txt.includes("Sample Brief"));
  assert.ok(txt.includes("Build three pages."));
});
