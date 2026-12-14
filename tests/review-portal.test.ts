import assert from "node:assert/strict";
import test from "node:test";
import { GET as getReview, POST as postReview } from "../src/app/api/review/[token]/route";
import { verifyAnalysisEvidence } from "../src/lib/ai/evidence-verifier";
import { createLivingBriefFromAnalysis } from "../src/lib/brief/living-brief";
import {
  buildSanitizedReviewSnapshot,
  generateReviewToken,
  hashReviewToken,
  validateReviewLinkState,
} from "../src/lib/review/portal";

test("generateReviewToken produces high-entropy token and matching SHA-256 hash", () => {
  const { token, tokenHash } = generateReviewToken();
  assert.ok(token.length >= 32);
  assert.equal(tokenHash.length, 64);
  assert.equal(hashReviewToken(token), tokenHash);
});

test("validateReviewLinkState rejects revoked and expired links with 410", () => {
  const future = new Date(Date.now() + 86_400_000).toISOString();
  const past = new Date(Date.now() - 86_400_000).toISOString();

  assert.deepEqual(
    validateReviewLinkState({ is_revoked: false, expires_at: future }),
    { valid: true }
  );

  const revoked = validateReviewLinkState({
    is_revoked: true,
    expires_at: future,
  });
  assert.equal(revoked.valid, false);
  if (!revoked.valid) {
    assert.equal(revoked.status, 410);
    assert.equal(revoked.code, "LINK_REVOKED");
  }

  const expired = validateReviewLinkState({
    is_revoked: false,
    expires_at: past,
  });
  assert.equal(expired.valid, false);
  if (!expired.valid) {
    assert.equal(expired.status, 410);
    assert.equal(expired.code, "LINK_EXPIRED");
  }
});

test("buildSanitizedReviewSnapshot preserves briefVersion and excludes owner/reviewer PII", () => {
  const analysis = verifyAnalysisEvidence(
    {
      projectOverview: {
        projectName: "Portal Test",
        summary: "Three-page site.",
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
      missingDecisions: [],
      vagueLanguage: [],
      contradictions: [],
      riskAndPriorityAnalysis: [],
      analysisLimitations: [],
    },
    "Build three pages.",
    "gemini-3.5-flash"
  );

  const brief = createLivingBriefFromAnalysis(analysis);
  const snapshot = buildSanitizedReviewSnapshot(brief, 3);

  assert.equal(snapshot.briefVersion, 3);
  assert.equal(snapshot.projectName, "Portal Test");
  assert.equal(snapshot.confirmedRequirements.length, 1);
  assert.equal("owner_id" in snapshot, false);
  assert.equal("reviewer_email" in snapshot, false);
});

test("GET /api/review/[token] rejects malformed short tokens with 404", async () => {
  const res = await getReview(new Request("http://localhost:3000/api/review/bad"), {
    params: Promise.resolve({ token: "bad" }),
  });
  assert.equal(res.status, 404);
});

test("POST /api/review/[token] returns 503 when SUPABASE_SERVICE_ROLE_KEY is missing", async () => {
  const prev = process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;

  try {
    const res = await postReview(
      new Request("http://localhost:3000/api/review/valid-length-token-123456", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerName: "Client",
          decision: "approved",
        }),
      }),
      { params: Promise.resolve({ token: "valid-length-token-123456" }) }
    );
    assert.equal(res.status, 503);
  } finally {
    if (prev !== undefined) {
      process.env.SUPABASE_SERVICE_ROLE_KEY = prev;
    }
  }
});
