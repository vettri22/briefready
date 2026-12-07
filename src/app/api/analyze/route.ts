import { NextResponse } from "next/server";
import { verifyAnalysisEvidence } from "@/lib/ai/evidence-verifier";
import {
  analyzeRequestWithGemini,
  GeminiConfigurationError,
  GeminiOutputValidationError,
  GeminiProviderError,
} from "@/lib/ai/gemini-client";
import {
  analyzeRequestBodySchema,
  briefAnalysisResultSchema,
} from "@/lib/schemas/analysis";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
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

  const parsed = analyzeRequestBodySchema.safeParse(body);
  if (!parsed.success) {
    const flattened = parsed.error.flatten().fieldErrors;
    const fieldErrors: Record<string, string> = {};
    if (flattened.title?.[0]) fieldErrors.title = flattened.title[0];
    if (flattened.rawRequest?.[0]) {
      fieldErrors.rawRequest = flattened.rawRequest[0];
    }

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          title: "Request needs more detail before analysis",
          message:
            flattened.rawRequest?.[0] ??
            flattened.title?.[0] ??
            "Please review the highlighted fields.",
          fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  try {
    const { rawAnalysis, modelUsed } = await analyzeRequestWithGemini({
      title: parsed.data.title,
      rawRequest: parsed.data.rawRequest,
    });

    const verified = verifyAnalysisEvidence(
      rawAnalysis,
      parsed.data.rawRequest,
      modelUsed
    );

    const validatedResult = briefAnalysisResultSchema.parse(verified);

    return NextResponse.json({
      ok: true,
      data: validatedResult,
    });
  } catch (err: unknown) {
    if (err instanceof GeminiConfigurationError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "ENGINE_NOT_CONFIGURED",
            title: "Gemini engine is not configured",
            message: err.message,
          },
        },
        { status: 503 }
      );
    }

    if (err instanceof GeminiProviderError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "AI_PROVIDER_ERROR",
            title: "Gemini API request failed",
            message: err.message,
          },
        },
        { status: err.statusCode }
      );
    }

    if (err instanceof GeminiOutputValidationError) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "INVALID_AI_OUTPUT",
            title: "Structured output validation failed",
            message: err.message,
          },
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNKNOWN_ERROR",
          title: "Unexpected analysis error",
          message:
            "An unexpected server error occurred while analyzing the request.",
        },
      },
      { status: 500 }
    );
  }
}
