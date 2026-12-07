import { NextResponse } from "next/server";
import { getConfiguredGeminiModel } from "@/lib/ai/gemini-client";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

  return NextResponse.json({
    status: "ok",
    service: "briefready",
    phase: "phase-2-intelligence-engine",
    engine: {
      provider: "gemini",
      model: getConfiguredGeminiModel(),
      configured: geminiConfigured,
      ready: geminiConfigured,
    },
    timestamp: new Date().toISOString(),
  });
}
