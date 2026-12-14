import assert from "node:assert/strict";
import test from "node:test";
import {
  composeDeterministicClarificationMessage,
  verifyComposedMessageScope,
} from "../src/lib/brief/clarification-composer";
import type { ClarificationQuestion } from "../src/lib/brief/clarification-questions";

const SAMPLE_QUESTIONS: ClarificationQuestion[] = [
  {
    id: "q1",
    questionText: "What is the target launch date for the portal?",
    priority: "P0",
    priorityReason: "P0 Blocking: Deadline missing.",
    reasonForAsking: "Needed for scheduling.",
    relatedRequirement: "Missing Decision: Deadline",
    supportingQuotation: null,
    source: "ai_evidence",
  },
  {
    id: "q2",
    questionText: "Which payment functionality or provider do you prefer?",
    priority: "P1",
    priorityReason: "P1 Important: Affects integration.",
    reasonForAsking: "Client requested payment integration without naming gateway.",
    relatedRequirement: "Unclear: Payment",
    supportingQuotation: "Add payment integration.",
    source: "ai_evidence",
  },
];

test("Composer Scope Guard accepts faithful message preserving questions and quotes", () => {
  const result = verifyComposedMessageScope(
    "Quick Questions to Finalize Client Portal Scope",
    'Hi, could you clarify:\n1. [P0] What is the target launch date for the portal?\n2. [P1] Which payment functionality or provider do you prefer? (Regarding "Add payment integration.")',
    "Client Portal",
    "Web App",
    SAMPLE_QUESTIONS
  );
  assert.equal(result.ok, true);
});

test("Composer Scope Guard rejects invented deadline, budget, technology, payment provider, and unsupported commitment", () => {
  const inventedCases = [
    {
      label: "invented deadline",
      body: "We can launch by December 15 once you reply to Q1.",
    },
    {
      label: "invented budget",
      body: "Based on a ₹50,000 budget, please answer these questions.",
    },
    {
      label: "invented technology",
      body: "We will build this with Next.js once you confirm.",
    },
    {
      label: "invented payment provider",
      body: "Should we configure Razorpay for your checkout?",
    },
    {
      label: "invented payment terms",
      body: "We require 50% upfront before starting.",
    },
    {
      label: "unsupported commitment",
      body: "We confirm your portal will include all requested features.",
    },
  ];

  for (const c of inventedCases) {
    const check = verifyComposedMessageScope(
      "Scope Questions",
      c.body,
      "Client Portal",
      "Web App",
      SAMPLE_QUESTIONS
    );
    assert.equal(
      check.ok,
      false,
      `Expected Composer Scope Guard to reject ${c.label}`
    );
  }
});

test("Deterministic fallback composes valid email, chat, and formal messages", () => {
  for (const channel of ["email", "chat", "formal"] as const) {
    const msg = composeDeterministicClarificationMessage({
      projectName: "Client Portal",
      projectType: "Web App",
      channel,
      questions: SAMPLE_QUESTIONS,
    });
    assert.equal(msg.usedFallback, true);
    assert.equal(msg.mode, "deterministic");
    assert.ok(msg.subject.length > 0);
    assert.ok(msg.body.includes("[P0] What is the target launch date"));
    assert.ok(msg.body.includes("[P1] Which payment functionality"));
    assert.ok(msg.body.includes("Add payment integration."));
  }
});
