import { NextResponse } from "next/server";
import {
  clientReviewSubmissionSchema,
  hashReviewToken,
  validateReviewLinkState,
} from "@/lib/review/portal";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Review link not found", message: "Invalid review link." } },
      { status: 404 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: { code: "PORTAL_UNAVAILABLE", title: "Review portal unavailable", message: "Server review credentials are not configured." } },
      { status: 503 }
    );
  }

  const tokenHash = hashReviewToken(token);
  const { data: link, error } = await admin
    .from("review_links")
    .select("id, brief_version, snapshot_json, expires_at, is_revoked")
    .eq("token_hash", tokenHash)
    .single();

  if (error || !link) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Review link not found", message: "This review link does not exist." } },
      { status: 404 }
    );
  }

  const state = validateReviewLinkState(link);
  if (!state.valid) {
    return NextResponse.json(
      { ok: false, error: { code: state.code, title: "Review link unavailable", message: state.message } },
      { status: state.status }
    );
  }

  // Return ONLY sanitized snapshot fields — never owner_id or reviewer PII
  return NextResponse.json({
    ok: true,
    data: {
      briefVersion: link.brief_version,
      expiresAt: link.expires_at,
      snapshot: link.snapshot_json,
    },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 16) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Review link not found", message: "Invalid review link." } },
      { status: 404 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: { code: "PORTAL_UNAVAILABLE", title: "Review portal unavailable", message: "Server review credentials are not configured." } },
      { status: 503 }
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

  const parsed = clientReviewSubmissionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION_ERROR", title: "Invalid review submission", message: parsed.error.issues[0]?.message ?? "Check review fields." } },
      { status: 400 }
    );
  }

  const tokenHash = hashReviewToken(token);
  const { data: link, error } = await admin
    .from("review_links")
    .select("id, project_id, brief_version, expires_at, is_revoked")
    .eq("token_hash", tokenHash)
    .single();

  if (error || !link) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", title: "Review link not found", message: "This review link does not exist." } },
      { status: 404 }
    );
  }

  const state = validateReviewLinkState(link);
  if (!state.valid) {
    return NextResponse.json(
      { ok: false, error: { code: state.code, title: "Review link unavailable", message: state.message } },
      { status: state.status }
    );
  }

  const { error: insertError } = await admin.from("client_reviews").insert({
    review_link_id: link.id,
    project_id: link.project_id,
    reviewed_brief_version: link.brief_version,
    reviewer_name: parsed.data.reviewerName,
    reviewer_email: parsed.data.reviewerEmail ?? "",
    decision: parsed.data.decision,
    question_answers: parsed.data.questionAnswers,
    general_notes: parsed.data.generalNotes,
  });

  if (insertError) {
    return NextResponse.json(
      { ok: false, error: { code: "DATABASE_ERROR", title: "Failed to record review", message: insertError.message } },
      { status: 500 }
    );
  }

  if (parsed.data.decision === "approved") {
    await admin
      .from("projects")
      .update({ status: "approved", updated_at: new Date().toISOString() })
      .eq("id", link.project_id);

    await admin
      .from("project_briefs")
      .update({
        approved_brief_version: link.brief_version,
        updated_at: new Date().toISOString(),
      })
      .eq("project_id", link.project_id);
  } else if (parsed.data.decision === "changes_requested") {
    await admin
      .from("projects")
      .update({
        status: "changes_requested",
        updated_at: new Date().toISOString(),
      })
      .eq("id", link.project_id);
  }

  return NextResponse.json(
    {
      ok: true,
      data: {
        decision: parsed.data.decision,
        reviewedBriefVersion: link.brief_version,
        submittedAt: new Date().toISOString(),
      },
    },
    { status: 201 }
  );
}
