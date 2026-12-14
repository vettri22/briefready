import { z } from "zod";
import {
  loadBriefStateFromStorage,
  livingBriefDocumentSchema,
  type LivingBriefDocument,
} from "@/lib/brief/living-brief";
import { briefAnalysisResultSchema } from "@/lib/schemas/analysis";
import type { BriefAnalysisResult } from "@/types/brief";

export const PROJECTS_STORAGE_KEY = "briefready.projects.v1";

export const projectStatusSchema = z.enum([
  "draft",
  "in_review",
  "changes_requested",
  "approved",
]);

export type ProjectStatus = z.infer<typeof projectStatusSchema>;

export const analysisHistoryEntrySchema = z.object({
  id: z.string().min(1),
  originalRequest: z.string(),
  analysis: briefAnalysisResultSchema,
  modelUsed: z.string(),
  scopeIntegrityPct: z.number().min(0).max(100),
  createdAt: z.string().datetime(),
});

export type AnalysisHistoryEntry = z.infer<typeof analysisHistoryEntrySchema>;

export const projectRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  clientName: z.string().default(""),
  status: projectStatusSchema,
  briefVersion: z.number().int().min(1).default(1),
  approvedBriefVersion: z.number().int().min(1).nullable().default(null),
  projectTitleInput: z.string().default(""),
  rawRequestInput: z.string().default(""),
  latestAnalysis: briefAnalysisResultSchema.nullable().default(null),
  livingBrief: livingBriefDocumentSchema.nullable().default(null),
  analysisHistory: z.array(analysisHistoryEntrySchema).default([]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ProjectRecord = z.infer<typeof projectRecordSchema>;

export const localProjectsStoreSchema = z.object({
  version: z.literal(1),
  activeProjectId: z.string().min(1),
  projects: z.array(projectRecordSchema).min(1),
});

export type LocalProjectsStore = z.infer<typeof localProjectsStoreSchema>;

export function createEmptyProjectRecord(
  title = "Untitled Project"
): ProjectRecord {
  const now = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    title: title.trim() || "Untitled Project",
    clientName: "",
    status: "draft",
    briefVersion: 1,
    approvedBriefVersion: null,
    projectTitleInput: "",
    rawRequestInput: "",
    latestAnalysis: null,
    livingBrief: null,
    analysisHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function appendAnalysisToProject(
  project: ProjectRecord,
  analysis: BriefAnalysisResult,
  nextBrief: LivingBriefDocument
): ProjectRecord {
  const now = new Date().toISOString();
  const entryId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `ana-${Date.now()}`;

  const historyEntry: AnalysisHistoryEntry = {
    id: entryId,
    originalRequest: analysis.originalRequest,
    analysis,
    modelUsed: analysis.modelUsed,
    scopeIntegrityPct: analysis.scopeIntegrity.verifiedEvidencePercentage,
    createdAt: analysis.analyzedAt || now,
  };

  const nextVersion = project.livingBrief ? project.briefVersion + 1 : 1;
  const shouldInvalidateApproval =
    project.status === "approved" &&
    project.approvedBriefVersion !== null &&
    nextVersion > project.approvedBriefVersion;

  return {
    ...project,
    title:
      nextBrief.overview.projectName ||
      project.projectTitleInput ||
      project.title,
    status: shouldInvalidateApproval ? "draft" : project.status,
    briefVersion: nextVersion,
    projectTitleInput:
      project.projectTitleInput || nextBrief.overview.projectName,
    rawRequestInput: analysis.originalRequest,
    latestAnalysis: analysis,
    livingBrief: nextBrief,
    analysisHistory: [historyEntry, ...project.analysisHistory].slice(0, 20),
    updatedAt: now,
  };
}

export function updateProjectBriefInRecord(
  project: ProjectRecord,
  updatedBrief: LivingBriefDocument,
  incrementVersion: boolean
): ProjectRecord {
  const now = new Date().toISOString();
  const nextVersion = incrementVersion
    ? project.briefVersion + 1
    : project.briefVersion;
  const shouldInvalidateApproval =
    project.status === "approved" &&
    (incrementVersion ||
      (project.approvedBriefVersion !== null &&
        nextVersion > project.approvedBriefVersion));

  return {
    ...project,
    title: updatedBrief.overview.projectName || project.title,
    status: shouldInvalidateApproval ? "draft" : project.status,
    approvedBriefVersion: shouldInvalidateApproval
      ? null
      : project.approvedBriefVersion,
    briefVersion: nextVersion,
    livingBrief: updatedBrief,
    updatedAt: now,
  };
}

export function loadProjectsWorkspaceFromStorage(): LocalProjectsStore {
  if (typeof window === "undefined") {
    const initial = createEmptyProjectRecord();
    return {
      version: 1,
      activeProjectId: initial.id,
      projects: [initial],
    };
  }

  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = localProjectsStoreSchema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        return parsed.data;
      }
    }

    // Migrate legacy Round 2 single-project storage if present
    const legacy = loadBriefStateFromStorage();
    if (legacy) {
      const now = legacy.savedAt || new Date().toISOString();
      const migrated: ProjectRecord = {
        id:
          typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `proj-migrated-${Date.now()}`,
        title: legacy.livingBrief.overview.projectName || "Migrated Project",
        clientName: "",
        status: "draft",
        briefVersion: 1,
        approvedBriefVersion: null,
        projectTitleInput: legacy.livingBrief.overview.projectName,
        rawRequestInput: legacy.analysisResult.originalRequest,
        latestAnalysis: legacy.analysisResult,
        livingBrief: legacy.livingBrief,
        analysisHistory: [
          {
            id: `ana-migrated-${Date.now()}`,
            originalRequest: legacy.analysisResult.originalRequest,
            analysis: legacy.analysisResult,
            modelUsed: legacy.analysisResult.modelUsed,
            scopeIntegrityPct:
              legacy.analysisResult.scopeIntegrity.verifiedEvidencePercentage,
            createdAt: legacy.analysisResult.analyzedAt || now,
          },
        ],
        createdAt: now,
        updatedAt: now,
      };

      const store: LocalProjectsStore = {
        version: 1,
        activeProjectId: migrated.id,
        projects: [migrated],
      };
      saveProjectsWorkspaceToStorage(store);
      return store;
    }
  } catch {
    // ignore corrupted storage and fall back to fresh store
  }

  const fresh = createEmptyProjectRecord();
  return {
    version: 1,
    activeProjectId: fresh.id,
    projects: [fresh],
  };
}

export function saveProjectsWorkspaceToStorage(
  store: LocalProjectsStore
): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}
