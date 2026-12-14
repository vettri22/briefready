import { NextResponse } from "next/server";
import { z } from "zod";
import { livingBriefDocumentSchema } from "@/lib/brief/living-brief";
import { briefAnalysisResultSchema } from "@/lib/schemas/analysis";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const createProjectBodySchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Project title is required.").max(120),
  clientName: z.string().trim().max(120).optional().default(""),
  analysis: briefAnalysisResultSchema.optional(),
  livingBrief: livingBriefDocumentSchema.optional(),
});

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DATABASE_NOT_CONFIGURED",
          title: "Cloud database is not configured",
          message: "Supabase environment variables are missing on the server.",
        },
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          title: "Authentication required",
          message: "Sign in to access cloud-synced projects.",
        },
      },
      { status: 401 }
    );
  }

  const { data: projects, error } = await supabase
    .from("projects")
    .select(
      `
      id,
      title,
      client_name,
      status,
      created_at,
      updated_at,
      project_briefs (
        brief_version,
        approved_brief_version,
        brief_json,
        updated_at
      ),
      project_analyses (
        id,
        original_request,
        analysis_json,
        model_used,
        scope_integrity_pct,
        created_at
      )
    `
    )
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DATABASE_ERROR",
          title: "Failed to load projects",
          message: error.message,
        },
      },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    data: projects ?? [],
  });
}

export async function POST(request: Request) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DATABASE_NOT_CONFIGURED",
          title: "Cloud database is not configured",
          message: "Supabase environment variables are missing on the server.",
        },
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "UNAUTHORIZED",
          title: "Authentication required",
          message: "Sign in to create cloud-synced projects.",
        },
      },
      { status: 401 }
    );
  }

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

  const parsed = createProjectBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          title: "Invalid project payload",
          message:
            parsed.error.issues[0]?.message ?? "Check project fields.",
        },
      },
      { status: 400 }
    );
  }

  const { data: createdProject, error: insertError } = await supabase
    .from("projects")
    .insert({
      ...(parsed.data.id ? { id: parsed.data.id } : {}),
      owner_id: user.id,
      title: parsed.data.title,
      client_name: parsed.data.clientName,
      status: "draft",
    })
    .select("id, title, client_name, status, created_at, updated_at")
    .single();

  if (insertError || !createdProject) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "DATABASE_ERROR",
          title: "Failed to create project",
          message: insertError?.message ?? "Insert failed.",
        },
      },
      { status: 500 }
    );
  }

  let latestAnalysisId: string | null = null;
  if (parsed.data.analysis) {
    const { data: analysisRow } = await supabase
      .from("project_analyses")
      .insert({
        project_id: createdProject.id,
        original_request: parsed.data.analysis.originalRequest,
        analysis_json: parsed.data.analysis,
        model_used: parsed.data.analysis.modelUsed,
        scope_integrity_pct:
          parsed.data.analysis.scopeIntegrity.verifiedEvidencePercentage,
      })
      .select("id")
      .single();
    latestAnalysisId = analysisRow?.id ?? null;
  }

  if (parsed.data.livingBrief) {
    await supabase.from("project_briefs").insert({
      project_id: createdProject.id,
      latest_analysis_id: latestAnalysisId,
      brief_version: 1,
      brief_json: parsed.data.livingBrief,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      data: createdProject,
    },
    { status: 201 }
  );
}
