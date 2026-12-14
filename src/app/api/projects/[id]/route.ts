import { NextResponse } from "next/server";
import { z } from "zod";
import { livingBriefDocumentSchema } from "@/lib/brief/living-brief";
import { projectStatusSchema } from "@/lib/projects/project-store";
import { briefAnalysisResultSchema } from "@/lib/schemas/analysis";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const updateProjectBodySchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  clientName: z.string().trim().max(120).optional(),
  status: projectStatusSchema.optional(),
  analysis: briefAnalysisResultSchema.optional(),
  livingBrief: livingBriefDocumentSchema.optional(),
  incrementBriefVersion: z.boolean().optional().default(true),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_NOT_CONFIGURED", title: "Database unavailable", message: "Supabase is not configured." } },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", title: "Authentication required", message: "Sign in required." } },
      { status: 401 }
    );
  }

  const { data: project, error } = await supabase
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
      ),
      client_reviews (
        id,
        reviewed_brief_version,
        reviewer_name,
        reviewer_email,
        decision,
        question_answers,
        general_notes,
        created_at
      )
    `
    )
    .eq("id", id)
    .single();

  if (error || !project) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Project not found", message: "Project does not exist or access is denied." } },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, data: project });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_NOT_CONFIGURED", title: "Database unavailable", message: "Supabase is not configured." } },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", title: "Authentication required", message: "Sign in required." } },
      { status: 401 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", title: "Invalid JSON", message: "Request body must be valid JSON." } },
      { status: 400 }
    );
  }

  const parsed = updateProjectBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", title: "Invalid project update", message: parsed.error.issues[0]?.message ?? "Invalid payload." } },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("projects")
    .select("id, status, project_briefs(brief_version, approved_brief_version)")
    .eq("id", id)
    .single();

  if (fetchError || !existing) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Project not found", message: "Project does not exist or access is denied." } },
      { status: 404 }
    );
  }

  let latestAnalysisId: string | undefined;
  if (parsed.data.analysis) {
    const { data: analysisRow } = await supabase
      .from("project_analyses")
      .insert({
        project_id: id,
        original_request: parsed.data.analysis.originalRequest,
        analysis_json: parsed.data.analysis,
        model_used: parsed.data.analysis.modelUsed,
        scope_integrity_pct:
          parsed.data.analysis.scopeIntegrity.verifiedEvidencePercentage,
      })
      .select("id")
      .single();
    latestAnalysisId = analysisRow?.id;
  }

  const existingBrief = Array.isArray(existing.project_briefs)
    ? existing.project_briefs[0]
    : existing.project_briefs;
  const currentVersion = existingBrief?.brief_version ?? 0;
  const approvedVersion = existingBrief?.approved_brief_version ?? null;
  let nextVersion = currentVersion || 1;

  if (parsed.data.livingBrief) {
    nextVersion =
      currentVersion === 0
        ? 1
        : parsed.data.incrementBriefVersion
          ? currentVersion + 1
          : currentVersion;

    await supabase.from("project_briefs").upsert(
      {
        project_id: id,
        ...(latestAnalysisId ? { latest_analysis_id: latestAnalysisId } : {}),
        brief_version: nextVersion,
        brief_json: parsed.data.livingBrief,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "project_id" }
    );
  }

  // Post-approval invalidation: editing a brief after approval resets status to draft
  const shouldInvalidateApproval =
    existing.status === "approved" &&
    approvedVersion !== null &&
    nextVersion > approvedVersion;

  const projectUpdates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.title !== undefined) projectUpdates.title = parsed.data.title;
  if (parsed.data.clientName !== undefined) {
    projectUpdates.client_name = parsed.data.clientName;
  }
  if (shouldInvalidateApproval) {
    projectUpdates.status = "draft";
  } else if (parsed.data.status !== undefined) {
    projectUpdates.status = parsed.data.status;
  }

  const { data: updated, error: updateError } = await supabase
    .from("projects")
    .update(projectUpdates)
    .eq("id", id)
    .select("id, title, client_name, status, updated_at")
    .single();

  if (updateError) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_ERROR", title: "Update failed", message: updateError.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    data: {
      ...updated,
      brief_version: nextVersion,
      approval_invalidated: shouldInvalidateApproval,
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_NOT_CONFIGURED", title: "Database unavailable", message: "Supabase is not configured." } },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { ok: false, error: { code: "UNAUTHORIZED", title: "Authentication required", message: "Sign in required." } },
      { status: 401 }
    );
  }

  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_ERROR", title: "Delete failed", message: error.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, deletedId: id });
}
