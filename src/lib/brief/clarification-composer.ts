import { z } from "zod";
import { detectInventedScopeViolation } from "@/lib/ai/scope-protection";
import {
  clarificationQuestionSchema,
  sortClarificationQuestions,
  type ClarificationQuestion,
} from "@/lib/brief/clarification-questions";

export const composerChannelSchema = z.enum(["email", "chat", "formal"]);
export type ComposerChannel = z.infer<typeof composerChannelSchema>;

export const composeClarificationBodySchema = z.object({
  projectName: z.string().trim().min(1).max(160),
  projectType: z.string().trim().max(120).optional().default("Project"),
  channel: composerChannelSchema,
  questions: z
    .array(clarificationQuestionSchema)
    .min(1, "Select at least one clarification question to compose a message."),
});

export interface ComposedClarificationMessage {
  channel: ComposerChannel;
  subject: string;
  body: string;
  usedFallback: boolean;
  mode: "gemini" | "deterministic";
  guardNote: string | null;
}

const UNSUPPORTED_COMMITMENT_PATTERN =
  /\b(we confirm|we guarantee|we commit to|we will deliver by|fixed price|50% upfront|100% upfront|milestone payment|net-30|net 30|retainer fee)\b/i;

/**
 * Verifies that an AI-composed client message does not introduce invented
 * deadlines, budgets, payment providers/terms, technologies, or unsupported
 * commitments beyond the selected verified clarification questions.
 */
export function verifyComposedMessageScope(
  draftSubject: string,
  draftBody: string,
  projectName: string,
  projectType: string,
  selectedQuestions: ClarificationQuestion[]
): { ok: true } | { ok: false; reason: string } {
  const combinedDraft = `${draftSubject}\n${draftBody}`;
  const baseline = [
    projectName,
    projectType,
    ...selectedQuestions.map(
      (q) =>
        `${q.questionText} ${q.reasonForAsking} ${q.relatedRequirement} ${q.supportingQuotation ?? ""}`
    ),
  ].join("\n");

  const scopeViolation = detectInventedScopeViolation(combinedDraft, baseline);
  if (scopeViolation) {
    return { ok: false, reason: scopeViolation.reason };
  }

  const commitmentMatch = combinedDraft.match(UNSUPPORTED_COMMITMENT_PATTERN);
  if (commitmentMatch) {
    const phrase = commitmentMatch[0];
    if (!baseline.toLowerCase().includes(phrase.toLowerCase())) {
      return {
        ok: false,
        reason: `Composer Scope Guard rejected unsupported commitment or payment term "${phrase}" not present in the selected questions.`,
      };
    }
  }

  return { ok: true };
}

export function composeDeterministicClarificationMessage(params: {
  projectName: string;
  projectType: string;
  channel: ComposerChannel;
  questions: ClarificationQuestion[];
  guardNote?: string | null;
}): ComposedClarificationMessage {
  const sorted = sortClarificationQuestions(params.questions);
  const subject =
    params.channel === "formal"
      ? `Scope Clarification Required: ${params.projectName}`
      : `Quick Questions to Finalize ${params.projectName} Scope`;

  const lines: string[] = [];

  if (params.channel === "chat") {
    lines.push(
      `Hi! Before we finalize the scope and estimate for *${params.projectName}*, could you clarify these items?`
    );
    lines.push("");
    sorted.forEach((q, idx) => {
      lines.push(`${idx + 1}. [${q.priority}] ${q.questionText}`);
      if (q.supportingQuotation) {
        lines.push(`   (Regarding: "${q.supportingQuotation}")`);
      }
    });
    lines.push("");
    lines.push("Once confirmed, we can lock in the next steps. Thanks!");
  } else if (params.channel === "formal") {
    lines.push("Dear Client,");
    lines.push("");
    lines.push(
      `Thank you for sharing the initial request for ${params.projectName}. To avoid assumptions and prepare an accurate project brief, please confirm the following unresolved items:`
    );
    lines.push("");
    sorted.forEach((q, idx) => {
      lines.push(`${idx + 1}. [${q.priority}] ${q.questionText}`);
      lines.push(`   - Context: ${q.reasonForAsking}`);
      if (q.supportingQuotation) {
        lines.push(`   - Reference from your request: "${q.supportingQuotation}"`);
      }
    });
    lines.push("");
    lines.push(
      "All items above remain marked TO BE CONFIRMED until your response. Please let us know your decisions at your convenience."
    );
    lines.push("");
    lines.push("Best regards,");
    lines.push("Project Team");
  } else {
    lines.push("Hi,");
    lines.push("");
    lines.push(
      `Thanks for sending over the details for ${params.projectName}. Before we finalize the project brief and timeline, we need your input on a few open points:`
    );
    lines.push("");
    sorted.forEach((q, idx) => {
      lines.push(`${idx + 1}. [${q.priority}] ${q.questionText}`);
      if (q.supportingQuotation) {
        lines.push(`   - From your note: "${q.supportingQuotation}"`);
      }
    });
    lines.push("");
    lines.push(
      "Once you confirm these details, we will update the brief accordingly."
    );
    lines.push("");
    lines.push("Best,");
    lines.push("Project Team");
  }

  return {
    channel: params.channel,
    subject,
    body: lines.join("\n"),
    usedFallback: true,
    mode: "deterministic",
    guardNote: params.guardNote ?? null,
  };
}
