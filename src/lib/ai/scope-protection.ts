import type { ConfirmedItem, ScopeViolationType } from "@/types/brief";

export interface ScopeViolation {
  violationType: ScopeViolationType;
  reason: string;
}

const PAYMENT_PROVIDERS = [
  "razorpay",
  "stripe",
  "paypal",
  "square",
  "adyen",
  "braintree",
  "cashfree",
  "paytm",
  "phonepe",
  "checkout.com",
  "paddle",
  "lemonsqueezy",
];

const TECHNOLOGIES = [
  "next.js",
  "nextjs",
  "react",
  "vue",
  "angular",
  "svelte",
  "typescript",
  "node.js",
  "nodejs",
  "postgresql",
  "postgres",
  "mysql",
  "mongodb",
  "firebase",
  "supabase",
  "auth0",
  "clerk",
  "aws",
  "vercel",
  "shopify",
  "wordpress",
  "webflow",
  "tailwind",
  "graphql",
  "docker",
  "kubernetes",
  "python",
  "django",
  "laravel",
];

const VAGUE_DESIGN_OR_SCOPE_TERMS = [
  "modern",
  "professional",
  "user-friendly",
  "simple",
  "fast",
  "asap",
  "affordable",
  "complete",
  "fully functional",
  "sleek",
  "intuitive",
  "world-class",
  "best-in-class",
];

const PAGE_COUNT_PATTERN =
  /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*[-]?\s*(page|pages|screen|screens|view|views)\b/gi;

const EXACT_DATE_PATTERN =
  /\b(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b|\bQ[1-4]\b/gi;

const CURRENCY_AMOUNT_PATTERN =
  /(?:[₹$€£]\s*\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?|\b(?:INR|USD|EUR|GBP)\s*\d[\d,]*(?:\.\d+)?(?:\s*[kKmM])?\b)/gi;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholeTerm(haystackLower: string, termLower: string): boolean {
  const escaped = escapeRegExp(termLower);
  const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
  return pattern.test(haystackLower);
}

/**
 * Scope Protection Engine:
 * Detects when an AI-extracted requirement introduces specific pages, dates,
 * payment providers, technologies, or budgets that are NOT present in the
 * original client request.
 */
export function detectInventedScopeViolation(
  claimText: string,
  originalRequest: string
): ScopeViolation | null {
  const claimLower = claimText.toLowerCase();
  const sourceLower = originalRequest.toLowerCase();

  // 1. Invented page / screen counts (e.g. "five pages" when source only says "website")
  const pageMatches = claimText.match(PAGE_COUNT_PATTERN) ?? [];
  for (const match of pageMatches) {
    const normalizedMatch = match.toLowerCase().replace(/\s+/g, " ").trim();
    const countToken = normalizedMatch.split(/[\s-]+/)[0];
    if (
      !sourceLower.includes(normalizedMatch) &&
      !containsWholeTerm(sourceLower, countToken)
    ) {
      return {
        violationType: "invented_pages",
        reason: `Scope Protection rejected invented page/screen count "${match}" because it does not appear in the original client request.`,
      };
    }
  }

  // 2. Invented exact dates / quarters (e.g. "December 15" when source only says "December")
  const dateMatches = claimText.match(EXACT_DATE_PATTERN) ?? [];
  for (const match of dateMatches) {
    const normalized = match.toLowerCase().trim();
    if (!sourceLower.includes(normalized)) {
      return {
        violationType: "invented_deadline",
        reason: `Scope Protection rejected invented exact date "${match}" because it does not appear in the original client request.`,
      };
    }
  }

  // 3. Invented budgets / currency amounts (e.g. "₹50,000" when source says "₹30,000")
  const budgetMatches = claimText.match(CURRENCY_AMOUNT_PATTERN) ?? [];
  for (const match of budgetMatches) {
    const normalized = match.replace(/\s+/g, "").toLowerCase();
    const sourceCompact = sourceLower.replace(/\s+/g, "");
    if (!sourceCompact.includes(normalized)) {
      return {
        violationType: "invented_budget",
        reason: `Scope Protection rejected unsupported budget amount "${match}" because it does not match the original client request.`,
      };
    }
  }

  // 4. Invented payment providers (e.g. "Razorpay" when source only says "payment integration")
  for (const provider of PAYMENT_PROVIDERS) {
    if (
      containsWholeTerm(claimLower, provider) &&
      !containsWholeTerm(sourceLower, provider)
    ) {
      return {
        violationType: "invented_payment_provider",
        reason: `Scope Protection rejected invented payment provider "${provider}" because it was not specified by the client.`,
      };
    }
  }

  // 5. Invented technologies
  for (const tech of TECHNOLOGIES) {
    if (
      containsWholeTerm(claimLower, tech) &&
      !containsWholeTerm(sourceLower, tech)
    ) {
      return {
        violationType: "invented_technology",
        reason: `Scope Protection rejected invented technology "${tech}" because it was not specified by the client.`,
      };
    }
  }

  return null;
}

/**
 * Deterministic Classification Guard:
 * If a requirement classified as "confirmed" relies on undefined vague terms
 * (e.g., "modern", "professional", "ASAP") without concrete measurable criteria,
 * downgrade it to "unclear" so subjective wishes never become firm commitments.
 */
export function shouldDowngradeToUnclear(
  item: ConfirmedItem
): { matchedPhrase: string; reason: string } | null {
  if (
    item.requirementType === "budget" ||
    item.requirementType === "deadline" ||
    item.requirementType === "page_count" ||
    item.requirementType === "tech_constraint"
  ) {
    return null;
  }

  const quoteLower = item.supportingQuotation.toLowerCase();
  const hasNumericMeasurement = /\d/.test(item.supportingQuotation);
  if (hasNumericMeasurement) {
    return null;
  }

  for (const term of VAGUE_DESIGN_OR_SCOPE_TERMS) {
    if (containsWholeTerm(quoteLower, term)) {
      return {
        matchedPhrase: term,
        reason: `Classification Guard downgraded this item from Confirmed to Unclear because "${term}" is subjective and lacks measurable acceptance criteria in the quote.`,
      };
    }
  }

  return null;
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "are",
  "was",
  "were",
  "will",
  "must",
  "need",
  "needs",
  "should",
  "have",
  "has",
  "had",
  "project",
  "client",
  "requires",
  "required",
  "requested",
  "application",
  "system",
  "website",
  "build",
  "add",
  "make",
  "create",
]);

const SEMANTIC_EQUIVALENTS: Record<string, string[]> = {
  three: ["3", "three"],
  two: ["2", "two"],
  four: ["4", "four"],
  five: ["5", "five"],
  six: ["6", "six"],
  december: ["december", "dec", "deadline", "launch", "timeframe", "timeline"],
  january: ["january", "jan", "deadline", "launch", "timeframe", "timeline"],
  march: ["march", "mar", "deadline", "launch", "timeframe", "timeline"],
  budget: ["budget", "cost", "price", "cap", "fixed", "inr", "usd"],
  payment: ["payment", "payments", "checkout", "billing", "transaction"],
  pages: ["page", "pages", "screen", "screens", "deliverable"],
};

function tokenizeMeaningful(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

/**
 * Verifies that a verbatim quotation is semantically relevant to the
 * requirement claim rather than an unrelated sentence copied from the source.
 */
export function hasSemanticQuoteRelevance(
  claimText: string,
  supportingQuotation: string
): boolean {
  const quoteTokens = tokenizeMeaningful(supportingQuotation);
  if (quoteTokens.length === 0) {
    return true;
  }

  const claimTokens = new Set(tokenizeMeaningful(claimText));
  const claimCompact = claimText.toLowerCase().replace(/[\s,]+/g, "");

  for (const qToken of quoteTokens) {
    if (claimTokens.has(qToken) || claimCompact.includes(qToken)) {
      return true;
    }
    const equivalents = SEMANTIC_EQUIVALENTS[qToken];
    if (equivalents?.some((eq) => claimTokens.has(eq) || claimCompact.includes(eq))) {
      return true;
    }
  }

  return false;
}
