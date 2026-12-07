export type {
  EvidenceItem,
  PriorityLevel,
  ProjectBrief,
  ProjectRequestInput,
  RequirementCategory,
} from "@/lib/schemas/brief";

export type {
  AnalyzeRequestBody,
  BriefAnalysisResult,
  ConfirmedItem,
  ContradictionItem,
  EvidenceLocation,
  GeminiRawAnalysis,
  MissingDecisionItem,
  RejectedClaim,
  RiskPriorityItem,
  ScopeIntegritySummary,
  ScopeViolationType,
  UnclearItem,
  VagueLanguageItem,
  VerifiedConfirmedItem,
  VerifiedContradictionItem,
  VerifiedMissingDecisionItem,
  VerifiedUnclearItem,
  VerifiedVagueLanguageItem,
  VerificationStats,
} from "@/lib/schemas/analysis";

export type AnalysisStatus =
  | "idle"
  | "validating"
  | "loading"
  | "error"
  | "ready";

export interface SampleClientRequest {
  id: string;
  label: string;
  industry: string;
  title: string;
  summary: string;
  rawRequest: string;
}

export interface WorkspaceError {
  code:
    | "VALIDATION_ERROR"
    | "ENGINE_NOT_CONFIGURED"
    | "AI_PROVIDER_ERROR"
    | "INVALID_AI_OUTPUT"
    | "NETWORK_ERROR"
    | "UNKNOWN_ERROR";
  title: string;
  message: string;
  fieldErrors?: Record<string, string>;
}
