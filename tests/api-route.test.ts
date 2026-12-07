import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../src/app/api/analyze/route";
import { analyzeRequestBodySchema } from "../src/lib/schemas/analysis";

test("POST /api/analyze rejects malformed JSON with 400", async () => {
  const req = new Request("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{not valid json",
  });

  const res = await POST(req);
  assert.equal(res.status, 400);
  const body = (await res.json()) as {
    ok: boolean;
    error: { code: string };
  };
  assert.equal(body.ok, false);
  assert.equal(body.error.code, "VALIDATION_ERROR");
});

test("POST /api/analyze rejects empty string with 400 VALIDATION_ERROR", async () => {
  const req = new Request("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawRequest: "" }),
  });

  const res = await POST(req);
  assert.equal(res.status, 400);
  const body = (await res.json()) as {
    ok: boolean;
    error: { code: string; fieldErrors?: Record<string, string> };
  };
  assert.equal(body.ok, false);
  assert.equal(body.error.code, "VALIDATION_ERROR");
  assert.ok(body.error.fieldErrors?.rawRequest);
});

test("POST /api/analyze rejects whitespace-only input with 400 VALIDATION_ERROR", async () => {
  const req = new Request("http://localhost:3000/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rawRequest: "   \n\t  " }),
  });

  const res = await POST(req);
  assert.equal(res.status, 400);
  const body = (await res.json()) as {
    ok: boolean;
    error: { code: string; fieldErrors?: Record<string, string> };
  };
  assert.equal(body.ok, false);
  assert.equal(body.error.code, "VALIDATION_ERROR");
  assert.ok(body.error.fieldErrors?.rawRequest);
});

test("Schema accepts short requests and enforces 12,000-char maximum", () => {
  for (const shortInput of [
    "Build a website.",
    "Create an online store.",
    "ASAP.",
  ]) {
    const parsed = analyzeRequestBodySchema.safeParse({
      rawRequest: shortInput,
    });
    assert.equal(parsed.success, true, `Expected "${shortInput}" to be valid`);
  }

  const tooLong = analyzeRequestBodySchema.safeParse({
    rawRequest: "a".repeat(12001),
  });
  assert.equal(tooLong.success, false);
});

test("POST /api/analyze returns 503 ENGINE_NOT_CONFIGURED when GEMINI_API_KEY is missing", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const req = new Request("http://localhost:3000/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawRequest: "Build a website.",
      }),
    });

    const res = await POST(req);
    assert.equal(res.status, 503);
    const body = (await res.json()) as {
      ok: boolean;
      error: { code: string };
    };
    assert.equal(body.ok, false);
    assert.equal(body.error.code, "ENGINE_NOT_CONFIGURED");
  } finally {
    if (previousKey !== undefined) {
      process.env.GEMINI_API_KEY = previousKey;
    }
  }
});
