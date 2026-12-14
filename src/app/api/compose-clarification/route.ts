import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { NextResponse } from "next/server";
import { getConfiguredGeminiModel } from "@/lib/ai/gemini-client";
import {
  composeClarificationBodySchema,
  composeDeterministicClarificationMessage,
  verifyComposedMessageScope,
} from "@/lib/brief/clarification-composer";

const COMPOSER_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    subject: { type: Type.STRING },
    body: { type: Type.STRING },
  },
  required: ["subject", "body"],
};

const COMPOSER_SYSTEM_INSTRUCTION = `You are BriefReady's Client Clarification Composer.
Draft a polite, clear, client-ready message using ONLY the provided verified clarification questions.

STRICT RULES:
1. NEVER invent deadlines, dates, budgets, payment terms, payment providers, technologies, or features.
2. NEVER convert an unanswered question into a confirmed commitment.
3. Preserve every provided question's meaning and its priority tag ([P0], [P1], [P2]).
4. Include any provided supporting quotation accurately without altering it.
5. Keep tone appropriate for the requested channel:
   - "email": warm, structured professional email
   - "chat": concise, friendly Slack/WhatsApp message
   - "formal": formal scope-clarification follow-up`;

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          title: "Invalid JSON payload",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 }
    );
  }

  const parsed = composeClarificationBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          title: "Invalid clarification composer input",
          message:
            parsed.error.issues[0]?.message ??
            "Select at least one valid clarification question.",
        },
      },
      { status: 400 }
    );
  }

  const { projectName, projectType, channel, questions } = parsed.data;
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      data: composeDeterministicClarificationMessage({
        projectName,
        projectType,
        channel,
        questions,
        guardNote:
          "GEMINI_API_KEY not configured; generated via deterministic fallback.",
      }),
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = getConfiguredGeminiModel();
    const prompt = JSON.stringify({
      projectName,
      projectType,
      channel,
      questions: questions.map((q) => ({
        priority: q.priority,
        questionText: q.questionText,
        reasonForAsking: q.reasonForAsking,
        supportingQuotation: q.supportingQuotation,
      })),
    });

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: COMPOSER_SYSTEM_INSTRUCTION,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: COMPOSER_SCHEMA,
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini.");
    }

    const drafted = JSON.parse(text) as { subject?: string; body?: string };
    if (!drafted.subject?.trim() || !drafted.body?.trim()) {
      throw new Error("Incomplete drafted message.");
    }

    const guard = verifyComposedMessageScope(
      drafted.subject,
      drafted.body,
      projectName,
      projectType,
      questions
    );

    if (!guard.ok) {
      return NextResponse.json({
        ok: true,
        data: composeDeterministicClarificationMessage({
          projectName,
          projectType,
          channel,
          questions,
          guardNote: `${guard.reason} Switched to deterministic template.`,
        }),
      });
    }

    return NextResponse.json({
      ok: true,
      data: {
        channel,
        subject: drafted.subject.trim(),
        body: drafted.body.trim(),
        usedFallback: false,
        mode: "gemini",
        guardNote: null,
      },
    });
  } catch {
    return NextResponse.json({
      ok: true,
      data: composeDeterministicClarificationMessage({
        projectName,
        projectType,
        channel,
        questions,
        guardNote:
          "Gemini composer unavailable; generated via deterministic fallback.",
      }),
    });
  }
}
