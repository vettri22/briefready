import assert from "node:assert/strict";
import test from "node:test";
import {
  locateVerbatimEvidence,
  verifyAnalysisEvidence,
} from "../src/lib/ai/evidence-verifier";
import type { GeminiRawAnalysis } from "../src/types/brief";

function makeBaseRaw(
  overrides: Partial<GeminiRawAnalysis> = {}
): GeminiRawAnalysis {
  return {
    projectOverview: {
      projectName: "Test Project",
      summary: "Test summary",
      inferredDomain: "Web Application",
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

test("TEST A: Reject invented five-page claim when original only says 'Build a website.'", () => {
  const original = "Build a website.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-a1",
        title: "Build a website with five pages",
        description: "Build a website with five pages including home and about.",
        classification: "confirmed",
        requirementType: "page_count",
        supportingQuotation: "Build a website.",
        explanation: "Website requested.",
        impactOfUncertainty: "High.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(result.scopeIntegrity.rejectedUnsupportedClaimsCount, 1);
  assert.equal(
    result.scopeIntegrity.rejectedClaims[0]?.violationType,
    "invented_pages"
  );
});

test("TEST B: Reject invented exact date 'December 15' when original only says 'Launch by December.'", () => {
  const original = "Launch by December.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-b1",
        title: "Launch by December 15",
        description: "Target launch date is December 15.",
        classification: "confirmed",
        requirementType: "deadline",
        supportingQuotation: "Launch by December.",
        explanation: "Deadline mentioned.",
        impactOfUncertainty: "Schedule risk.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(
    result.scopeIntegrity.rejectedClaims[0]?.violationType,
    "invented_deadline"
  );
});

test("TEST C: Reject invented payment provider 'Razorpay' when original says 'Add payment integration.'", () => {
  const original = "Add payment integration.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-c1",
        title: "Integrate Razorpay",
        description: "Integrate Razorpay checkout for online payments.",
        classification: "confirmed",
        requirementType: "feature",
        supportingQuotation: "Add payment integration.",
        explanation: "Payment integration requested.",
        impactOfUncertainty: "Provider not chosen.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(
    result.scopeIntegrity.rejectedClaims[0]?.violationType,
    "invented_payment_provider"
  );
});

test("TEST D: Verify quotation for 'Make it modern and professional.' but classify design meaning as Unclear", () => {
  const original = "Make it modern and professional.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-d1",
        title: "Design should be modern and professional",
        description: "Visual design should be modern and professional.",
        classification: "confirmed",
        requirementType: "deliverable",
        supportingQuotation: "Make it modern and professional.",
        explanation: "Client requested modern and professional look.",
        impactOfUncertainty: "Subjective design expectations.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(result.unclearRequirements.length, 1);
  assert.equal(result.unclearRequirements[0]?.classification, "unclear");
  assert.equal(result.unclearRequirements[0]?.evidenceStatus, "verified");
  assert.equal(
    result.unclearRequirements[0]?.supportingQuotation,
    "Make it modern and professional."
  );
  assert.equal(result.verificationStats.downgradedToUnclearCount, 1);
});

test("TEST E: Accept 'Build three pages.' as Confirmed with verified evidence location", () => {
  const original = "Scope:\nBuild three pages.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-e1",
        title: "Build three pages",
        description: "Build three pages as explicitly requested.",
        classification: "confirmed",
        requirementType: "page_count",
        supportingQuotation: "Build three pages.",
        explanation: "Exact page count stated.",
        impactOfUncertainty: "Low.",
        priority: "P1",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 1);
  const item = result.confirmedRequirements[0];
  assert.equal(item?.classification, "confirmed");
  assert.equal(item?.evidenceStatus, "verified");
  assert.equal(item?.clarificationStatus, "confirmed");
  assert.equal(item?.evidenceLocation.lineNumber, 2);
  assert.equal(item?.evidenceLocation.startIndex, 7);
});

test("TEST F: Reject invented budget amount '₹50,000' when original says 'Budget is ₹30,000.'", () => {
  const original = "Budget is ₹30,000.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-f1",
        title: "Project budget",
        description: "Budget is ₹50,000.",
        classification: "confirmed",
        requirementType: "budget",
        supportingQuotation: "Budget is ₹30,000.",
        explanation: "Budget stated.",
        impactOfUncertainty: "Financial mismatch.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(
    result.scopeIntegrity.rejectedClaims[0]?.violationType,
    "invented_budget"
  );
});

test("TEST G: Detect contradiction and preserve both statements verbatim without choosing a winner", () => {
  const original =
    "Launch in January.\n\nLater statement: Launch in March.";
  const raw = makeBaseRaw({
    contradictions: [
      {
        id: "con-g1",
        title: "Conflicting launch months",
        description: "Two different launch months are stated.",
        statementA: "Launch in January.",
        statementB: "Launch in March.",
        conflictExplanation:
          "Request states both January and March as launch targets.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.contradictions.length, 1);
  const c = result.contradictions[0];
  assert.equal(c?.statementA, "Launch in January.");
  assert.equal(c?.statementB, "Launch in March.");
  assert.equal(c?.locationA.lineNumber, 1);
  assert.equal(c?.locationB.lineNumber, 3);
  assert.equal(c?.clarificationStatus, "needs_clarification");
  assert.equal(result.scopeIntegrity.contradictionsCount, 1);
});

test("TEST H: Missing deadline is reported as Missing with TO BE CONFIRMED and null quotation", () => {
  const original = "Build a simple contact form for our office.";
  const raw = makeBaseRaw({
    missingDecisions: [
      {
        id: "miss-h1",
        title: "Target launch deadline",
        description: "No deadline was specified in the request.",
        classification: "missing",
        missingArea: "deadline",
        explanation: "Client did not mention any timeline or launch date.",
        impactOfUncertainty: "Cannot plan sprint capacity or delivery dates.",
        clarifyingQuestion: "What is your target launch date?",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(result.missingDecisions.length, 1);
  const m = result.missingDecisions[0];
  assert.equal(m?.classification, "missing");
  assert.equal(m?.originalQuotation, null);
  assert.equal(m?.evidenceStatus, "missing");
  assert.equal(m?.clarificationStatus, "to_be_confirmed");
  assert.equal(m?.priority, "P0");
});

test("locateVerbatimEvidence returns exact character offsets and rejects non-verbatim text", () => {
  const source = "Line one\nBuild three pages.\nLine three";
  const loc = locateVerbatimEvidence("Build three pages.", source);
  assert.deepEqual(loc, {
    startIndex: 9,
    endIndex: 27,
    lineNumber: 2,
    matchedText: "Build three pages.",
  });
  assert.equal(locateVerbatimEvidence("Build 3 pages.", source), null);
});

test("Rejects verbatim quotation that is semantically unrelated to the claimed requirement", () => {
  const original = "Build three pages.";
  const raw = makeBaseRaw({
    confirmedRequirements: [
      {
        id: "req-sem-1",
        title: "Enterprise SSO Authentication",
        description: "Configure SAML 2.0 single sign-on for employees.",
        classification: "confirmed",
        requirementType: "feature",
        supportingQuotation: "Build three pages.",
        explanation: "Quoted from request.",
        impactOfUncertainty: "High.",
      },
    ],
  });

  const result = verifyAnalysisEvidence(raw, original, "gemini-3.5-flash");
  assert.equal(result.confirmedRequirements.length, 0);
  assert.equal(result.scopeIntegrity.rejectedUnsupportedClaimsCount, 1);
  assert.equal(
    result.scopeIntegrity.rejectedClaims[0]?.violationType,
    "unverified_quotation"
  );
});
