import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { geminiRawAnalysisSchema } from "@/lib/schemas/analysis";
import type { GeminiRawAnalysis } from "@/types/brief";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash";

const FALLBACK_GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
] as const;

export class GeminiConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigurationError";
  }
}

export class GeminiProviderError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "GeminiProviderError";
    this.statusCode = statusCode;
  }
}

export class GeminiOutputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiOutputValidationError";
  }
}

const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projectOverview: {
      type: Type.OBJECT,
      properties: {
        projectName: { type: Type.STRING },
        summary: { type: Type.STRING },
        inferredDomain: { type: Type.STRING },
        hasMeaningfulRequirements: { type: Type.BOOLEAN },
      },
      required: [
        "projectName",
        "summary",
        "inferredDomain",
        "hasMeaningfulRequirements",
      ],
    },
    confirmedRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          classification: { type: Type.STRING, enum: ["confirmed"] },
          requirementType: {
            type: Type.STRING,
            enum: [
              "deliverable",
              "feature",
              "page_count",
              "tech_constraint",
              "budget",
              "deadline",
              "responsibility",
              "other",
            ],
          },
          supportingQuotation: { type: Type.STRING },
          explanation: { type: Type.STRING },
          impactOfUncertainty: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "description",
          "classification",
          "requirementType",
          "supportingQuotation",
          "explanation",
          "impactOfUncertainty",
        ],
      },
    },
    unclearRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          classification: { type: Type.STRING, enum: ["unclear"] },
          supportingQuotation: { type: Type.STRING },
          explanation: { type: Type.STRING },
          impactOfUncertainty: { type: Type.STRING },
          clarifyingQuestion: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "description",
          "classification",
          "supportingQuotation",
          "explanation",
          "impactOfUncertainty",
          "clarifyingQuestion",
        ],
      },
    },
    missingDecisions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          classification: { type: Type.STRING, enum: ["missing"] },
          missingArea: {
            type: Type.STRING,
            enum: [
              "pages",
              "features",
              "content_ownership",
              "deadline",
              "budget",
              "acceptance_criteria",
              "other",
            ],
          },
          explanation: { type: Type.STRING },
          impactOfUncertainty: { type: Type.STRING },
          clarifyingQuestion: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "description",
          "classification",
          "missingArea",
          "explanation",
          "impactOfUncertainty",
          "clarifyingQuestion",
        ],
      },
    },
    vagueLanguage: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          exactPhrase: { type: Type.STRING },
          whyAmbiguous: { type: Type.STRING },
          decisionNeeded: { type: Type.STRING },
          suggestedClientQuestion: { type: Type.STRING },
        },
        required: [
          "id",
          "exactPhrase",
          "whyAmbiguous",
          "decisionNeeded",
          "suggestedClientQuestion",
        ],
      },
    },
    contradictions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          statementA: { type: Type.STRING },
          statementB: { type: Type.STRING },
          conflictExplanation: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "description",
          "statementA",
          "statementB",
          "conflictExplanation",
        ],
      },
    },
    riskAndPriorityAnalysis: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ["P0", "P1", "P2"] },
          priorityReason: { type: Type.STRING },
          impactIfUnresolved: { type: Type.STRING },
        },
        required: [
          "id",
          "title",
          "priority",
          "priorityReason",
          "impactIfUnresolved",
        ],
      },
    },
    analysisLimitations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    "projectOverview",
    "confirmedRequirements",
    "unclearRequirements",
    "missingDecisions",
    "vagueLanguage",
    "contradictions",
    "riskAndPriorityAnalysis",
    "analysisLimitations",
  ],
};

const SYSTEM_INSTRUCTION = `You are BriefReady, a strict evidence-based project requirement intelligence engine.
Your job is to analyze an incomplete client project request and return structured JSON.

CRITICAL RULES:
1. NEVER invent requirements, deadlines, budgets, page counts, or technical decisions that are not explicitly stated.
2. NEVER classify an unstated or implied requirement as "confirmed".
3. EVERY "supportingQuotation" in confirmedRequirements and unclearRequirements, EVERY "exactPhrase" in vagueLanguage, and BOTH "statementA" and "statementB" in contradictions MUST be copied CHARACTER-FOR-CHARACTER VERBATIM from the client's original request. Do not paraphrase, fix typos, or alter punctuation in quotations.
4. "missingDecisions" represent things NOT stated in the request (pages, features, content ownership, deadline, budget, acceptance criteria, or other critical gaps). Do not fabricate quotations for missing decisions.
5. VAGUE LANGUAGE DETECTOR: Flag subjective or ambiguous terms such as "modern", "user-friendly", "professional", "ASAP", "simple", "fast", "affordable", "complete", "fully functional" ONLY when they are not explicitly defined elsewhere in the request.
6. CONTRADICTION DETECTION: If the client states conflicting expectations (e.g., tight timeline vs large scope/approvals, or conflicting technical choices), flag both verbatim statements and explain the conflict WITHOUT deciding which statement takes priority.
7. PRIORITY ENGINE: Prioritize unresolved decisions as:
   - P0: Critical blockers affecting scope, feasibility, or estimation
   - P1: Important decisions affecting development or delivery
   - P2: Lower-priority details
   Explain the reason for every priority. Never invent deadlines or financial values.
8. If the input contains no meaningful project requirements (e.g., gibberish, greeting only, or off-topic text), set projectOverview.hasMeaningfulRequirements = false, leave confirmedRequirements empty, and state the limitation clearly in analysisLimitations.`;

export function getConfiguredGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export async function analyzeRequestWithGemini(params: {
  title?: string;
  rawRequest: string;
}): Promise<{ rawAnalysis: GeminiRawAnalysis; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigurationError(
      "GEMINI_API_KEY is not configured on the server. Add it to .env.local to enable analysis."
    );
  }

  const primaryModel = getConfiguredGeminiModel();
  const modelCandidates = Array.from(
    new Set([primaryModel, ...FALLBACK_GEMINI_MODELS])
  );
  const ai = new GoogleGenAI({ apiKey });

  const userPrompt = [
    params.title ? `Optional Project Name: ${params.title}` : null,
    "Original Client Request (copy quotations verbatim from inside the triple quotes):",
    '"""',
    params.rawRequest,
    '"""',
  ]
    .filter(Boolean)
    .join("\n");

  let responseText: string | undefined;
  let modelUsed = primaryModel;
  let lastStatus = 502;
  let lastMessage = "Unknown Gemini API failure.";

  for (const candidateModel of modelCandidates) {
    try {
      const response = await ai.models.generateContent({
        model: candidateModel,
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.1,
          responseMimeType: "application/json",
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      });
      responseText = response.text;
      modelUsed = candidateModel;
      break;
    } catch (err: unknown) {
      lastMessage =
        err instanceof Error ? err.message : "Unknown Gemini API failure.";
      lastStatus =
        typeof (err as { status?: unknown })?.status === "number"
          ? (err as { status: number }).status
          : 502;

      if (
        lastStatus === 401 ||
        lastStatus === 403 ||
        lastMessage.toLowerCase().includes("api key") ||
        lastMessage.toLowerCase().includes("permission")
      ) {
        throw new GeminiProviderError(
          "Gemini API authentication failed. Verify the server GEMINI_API_KEY configuration.",
          401
        );
      }

      const canFallback =
        lastStatus === 503 || lastStatus === 429 || lastStatus === 404;
      if (canFallback) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }

      throw new GeminiProviderError(
        `Gemini API request failed: ${lastMessage}`,
        lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502
      );
    }
  }

  if (!responseText && lastStatus !== 200) {
    if (lastStatus === 429) {
      throw new GeminiProviderError(
        "Gemini API rate limit exceeded across available models. Please wait a moment and retry.",
        429
      );
    }
    if (lastStatus === 503 || lastStatus === 404) {
      throw new GeminiProviderError(
        `Gemini API is temporarily unavailable (${lastMessage}). Please retry.`,
        lastStatus
      );
    }
  }

  if (!responseText) {
    throw new GeminiOutputValidationError(
      "Gemini returned an empty response."
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(responseText);
  } catch {
    throw new GeminiOutputValidationError(
      "Gemini returned malformed JSON that could not be parsed."
    );
  }

  const validated = geminiRawAnalysisSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new GeminiOutputValidationError(
      "Gemini response did not match the required BriefReady output schema."
    );
  }

  return {
    rawAnalysis: validated.data,
    modelUsed,
  };
}
