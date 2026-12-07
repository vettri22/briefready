import { z } from "zod";

export const REQUEST_CONSTRAINTS = {
  MIN_LENGTH: 1,
  MAX_LENGTH: 12000,
} as const;

export const projectRequestInputSchema = z.object({
  title: z
    .string()
    .trim()
    .max(120, "Project title must be 120 characters or fewer.")
    .optional(),
  rawRequest: z
    .string()
    .trim()
    .min(
      REQUEST_CONSTRAINTS.MIN_LENGTH,
      "Please enter a client project request before analyzing."
    )
    .max(
      REQUEST_CONSTRAINTS.MAX_LENGTH,
      `Request text cannot exceed ${REQUEST_CONSTRAINTS.MAX_LENGTH.toLocaleString()} characters.`
    ),
});

export const requirementCategorySchema = z.enum([
  "confirmed",
  "unclear",
  "missing",
]);

export const priorityLevelSchema = z.enum(["critical", "high", "medium", "low"]);

export const evidenceItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: requirementCategorySchema,
  priority: priorityLevelSchema,
  /** Verbatim quote or reference from the client's raw request. Null when missing. */
  evidenceQuote: z.string().nullable(),
  /** Clarifying question to ask the client when category is unclear or missing. */
  clarifyingQuestion: z.string().nullable(),
  /** Tracks whether a user has manually edited or resolved this item in the brief. */
  isEdited: z.boolean().default(false),
});

export const projectBriefSchema = z.object({
  id: z.string().min(1),
  projectName: z.string().min(1),
  summary: z.string().min(1),
  sourceCharacterCount: z.number().int().nonnegative(),
  generatedAt: z.string().datetime(),
  confirmedRequirements: z.array(evidenceItemSchema),
  unclearRequirements: z.array(evidenceItemSchema),
  missingDecisions: z.array(evidenceItemSchema),
  stakeholderNotes: z.string().default(""),
});

export type ProjectRequestInput = z.infer<typeof projectRequestInputSchema>;
export type RequirementCategory = z.infer<typeof requirementCategorySchema>;
export type PriorityLevel = z.infer<typeof priorityLevelSchema>;
export type EvidenceItem = z.infer<typeof evidenceItemSchema>;
export type ProjectBrief = z.infer<typeof projectBriefSchema>;
