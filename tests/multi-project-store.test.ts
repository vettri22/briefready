import assert from "node:assert/strict";
import test from "node:test";
import { verifyAnalysisEvidence } from "../src/lib/ai/evidence-verifier";
import { createLivingBriefFromAnalysis } from "../src/lib/brief/living-brief";
import {
  appendAnalysisToProject,
  createEmptyProjectRecord,
  updateProjectBriefInRecord,
} from "../src/lib/projects/project-store";

test("Multi-project records isolate state and track analysis history", () => {
  const projA = createEmptyProjectRecord("Alpha Portal");
  const projB = createEmptyProjectRecord("Beta Store");

  assert.notEqual(projA.id, projB.id);
  assert.equal(projA.briefVersion, 1);
  assert.equal(projA.status, "draft");

  const analysisA = verifyAnalysisEvidence(
    {
      projectOverview: {
        projectName: "Alpha Portal",
        summary: "Three-page portal.",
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

  const briefA = createLivingBriefFromAnalysis(analysisA);
  const updatedA = appendAnalysisToProject(projA, analysisA, briefA);

  assert.equal(updatedA.analysisHistory.length, 1);
  assert.equal(updatedA.latestAnalysis?.projectOverview.projectName, "Alpha Portal");
  // Project B remains untouched
  assert.equal(projB.analysisHistory.length, 0);
  assert.equal(projB.latestAnalysis, null);
});

test("Editing a brief after approval increments briefVersion and resets approved status to draft", () => {
  const proj = createEmptyProjectRecord("Approved Site");
  const analysis = verifyAnalysisEvidence(
    {
      projectOverview: {
        projectName: "Approved Site",
        summary: "Three-page site.",
        inferredDomain: "Web",
        hasMeaningfulRequirements: true,
      },
      confirmedRequirements: [],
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
  const withBrief = appendAnalysisToProject(proj, analysis, brief);

  const approvedProj = {
    ...withBrief,
    status: "approved" as const,
    approvedBriefVersion: withBrief.briefVersion,
  };

  const editedBrief = {
    ...brief,
    overview: { ...brief.overview, projectName: "Approved Site v2" },
  };
  const afterEdit = updateProjectBriefInRecord(approvedProj, editedBrief, true);

  assert.equal(afterEdit.briefVersion, 2);
  assert.equal(afterEdit.status, "draft");
});
