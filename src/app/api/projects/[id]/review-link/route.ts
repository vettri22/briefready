import { NextResponse } from "next/server";
import { z } from "zod";
import { livingBriefDocumentSchema } from "@/lib/brief/living-brief";
import {
  buildSanitizedReviewSnapshot,
  generateReviewToken,
} from "@/lib/review/portal";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const createReviewLinkSchema = z.object({
  expiresInDays: z.number().int().min(1).max(60).optional().default(14),
});

const revokeReviewLinkSchema = z.object({
  linkId: z.string().uuid("Invalid review link ID."),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;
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
      { ok: false, error: { code: "UNAUTHORIZED", title: "Authentication required", message: "Sign in to share a client review link." } },
      { status: 401 }
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // optional body
  }
  const parsed = createReviewLinkSchema.safeParse(body);
  const expiresInDays = parsed.success ? parsed.data.expiresInDays : 14;

  const { data: project, error: projError } = await supabase
    .from("projects")
    .select("id, project_briefs(brief_version, brief_json)")
    .eq("id", projectId)
    .single();

  if (projError || !project) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Project not found", message: "Project not found or access denied." } },
      { status: 404 }
    );
  }

  const briefRow = Array.isArray(project.project_briefs)
    ? project.project_briefs[0]
    : project.project_briefs;

  const validatedBrief = livingBriefDocumentSchema.safeParse(
    briefRow?.brief_json
  );
  if (!validatedBrief.success || !briefRow) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", title: "Brief not ready", message: "Analyze and save a project brief before creating a review link." } },
      { status: 400 }
    );
  }

  const briefVersion = briefRow.brief_version ?? 1;
  const snapshot = buildSanitizedReviewSnapshot(
    validatedBrief.data,
    briefVersion
  );
  const { token, tokenHash } = generateReviewToken();
  const expiresAt = new Date(
    Date.now() + expiresInDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: inserted, error: insertError } = await supabase
    .from("review_links")
    .insert({
      project_id: projectId,
      token_hash: tokenHash,
      brief_version: briefVersion,
      snapshot_json: snapshot,
      expires_at: expiresAt,
    })
    .select("id, brief_version, expires_at, created_at")
    .single();

  if (insertError || !inserted) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_ERROR", title: "Failed to create review link", message: insertError?.message ?? "Insert failed." } },
      { status: 500 }
    );
  }

  await supabase
    .from("projects")
    .update({ status: "in_review", updated_at: new Date().toISOString() })
    .eq("id", projectId);

  return NextResponse.json(
    {
      ok: true,
      data: {
        linkId: inserted.id,
        reviewPath: `/review/${token}`,
        briefVersion: inserted.brief_version,
        expiresAt: inserted.expires_at,
      },
    },
    { status: 201 }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await context.params;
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", title: "Invalid JSON", message: "Valid JSON required." } },
      { status: 400 }
    );
  }

  const parsed = revokeReviewLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", title: "Invalid linkId", message: parsed.error.issues[0]?.message ?? "Invalid linkId." } },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("review_links")
    .update({ is_revoked: true, revoked_at: new Date().toISOString() })
    .eq("id", parsed.data.linkId)
    .eq("project_id", projectId);

  if (error) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_ERROR", title: "Revoke failed", message: error.message } },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, revokedLinkId: parsed.data.linkId });
}
