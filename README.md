# BriefReady

**Evidence-based project brief intelligence for freelancers, agencies, and small development teams.**

BriefReady transforms incomplete, ambiguous client project requests into structured, editable project briefs—strictly distinguishing **Confirmed Requirements** (backed by verbatim client quotations), **Unclear Requirements** (`TO BE CONFIRMED`), and **Missing Decisions**, without ever inventing scope.

## Core Capabilities

- **Gemini Requirement Intelligence Engine:** Server-side structured JSON extraction via `@google/genai` with automatic model fallback (`gemini-3.5-flash` default, configurable via `GEMINI_MODEL`).
- **Verbatim Evidence Verification & Scope Protection:** Deterministic server-side verification checks that every confirmed/unclear quote appears verbatim in the original request, validates semantic relevance, associates line/character offsets, and rejects invented pages, dates, budgets, payment providers, or technologies.
- **Vague Language & Contradiction Detection:** Flags subjective terms (`modern`, `simple`, `ASAP`, `fast`) and conflicting client statements side-by-side without choosing a winner.
- **Prioritised Client Clarification Questions:** Deduplicated `P0` (Blocking), `P1` (Important), and `P2` (Refinement) questions with inline editing, manual additions, and one-click copy.
- **Living Project Brief Editor & Export:** Editable project overview, evidence-preserved requirements, deliverables checklist (AI-verified vs. manual), acceptance criteria, responsibilities, `localStorage` persistence, and **Plain Text / Markdown / PDF** export.

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS v4 + Lucide React
- **Validation:** Zod
- **AI Engine:** Google Gemini API (`@google/genai`, server-only)
- **PDF Export:** `jspdf`

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your server-side Gemini API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Verification Commands

```bash
npm test            # Automated adversarial, API, clarification & brief tests
npm run lint        # ESLint
npx tsc --noEmit    # TypeScript typecheck
npm run build       # Production Next.js build
```

## Vercel Deployment

1. Import the GitHub repository into Vercel.
2. Add the required server-side Environment Variables in Vercel Project Settings:
   - `GEMINI_API_KEY` (required)
   - `GEMINI_MODEL` (optional, defaults to `gemini-3.5-flash`)
3. Deploy. Verify `/api/health` returns `"configured": true, "ready": true`.

> **Security Note:** Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_` and never commit `.env.local`.
