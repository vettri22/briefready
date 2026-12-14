import { NextResponse } from "next/server";
import { getConfiguredGeminiModel } from "@/lib/ai/gemini-client";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const supabaseConfigured = isSupabaseServerConfigured();

  return NextResponse.json({
    status: "ok",
    service: "briefready",
    phase: "phase-3a-multi-project-workspace",
    engine: {
      provider: "gemini",
      model: getConfiguredGeminiModel(),
      configured: geminiConfigured,
      ready: geminiConfigured,
    },
    database: {
      provider: "supabase",
      configured: supabaseConfigured,
    },
    timestamp: new Date().toISOString(),
  });
}
