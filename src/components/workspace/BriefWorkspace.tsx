"use client";

import { useEffect, useState } from "react";
import { FileEdit, LineChart } from "lucide-react";
import { AnalysisResultsView } from "@/components/dashboard/AnalysisResultsView";
import { LivingBriefEditor } from "@/components/editor/LivingBriefEditor";
import { AppShell, type ActiveNavTab } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { RequestInputPanel } from "@/components/workspace/RequestInputPanel";
import {
  clearBriefStateFromStorage,
  createLivingBriefFromAnalysis,
  loadBriefStateFromStorage,
  saveBriefStateToStorage,
  type LivingBriefDocument,
} from "@/lib/brief/living-brief";
import { SAMPLE_CLIENT_REQUESTS } from "@/lib/constants/samples";
import { analyzeRequestBodySchema } from "@/lib/schemas/analysis";
import type {
  AnalysisStatus,
  BriefAnalysisResult,
  SampleClientRequest,
  WorkspaceError,
} from "@/types/brief";

export function BriefWorkspace() {
  const [activeTab, setActiveTab] = useState<ActiveNavTab>("workspace");
  const [projectTitle, setProjectTitle] = useState("");
  const [rawRequest, setRawRequest] = useState("");
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [error, setError] = useState<WorkspaceError | null>(null);
  const [analysisResult, setAnalysisResult] =
    useState<BriefAnalysisResult | null>(null);
  const [livingBrief, setLivingBrief] = useState<LivingBriefDocument | null>(
    null
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  // Hydrate saved brief from browser localStorage after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const persisted = loadBriefStateFromStorage();
      if (persisted) {
        setAnalysisResult(persisted.analysisResult);
        setLivingBrief(persisted.livingBrief);
        setProjectTitle(persisted.livingBrief.overview.projectName);
        setRawRequest(persisted.analysisResult.originalRequest);
        setStatus("ready");
        setLastSavedAt(persisted.savedAt);
        setHasUnsavedChanges(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function handleSelectSample(sample: SampleClientRequest) {
    setProjectTitle(sample.title);
    setRawRequest(sample.rawRequest);
    setSelectedSampleId(sample.id);
    setError(null);
    setAnalysisResult(null);
    setLivingBrief(null);
    setHasUnsavedChanges(false);
    setStatus("idle");
  }

  function handleLoadDefaultSample() {
    const firstSample = SAMPLE_CLIENT_REQUESTS[0];
    if (firstSample) {
      handleSelectSample(firstSample);
    }
  }

  function handleClear() {
    setProjectTitle("");
    setRawRequest("");
    setSelectedSampleId(null);
    setError(null);
    setAnalysisResult(null);
    setLivingBrief(null);
    setHasUnsavedChanges(false);
    setLastSavedAt(null);
    setStatus("idle");
    clearBriefStateFromStorage();
  }

  async function handleAnalyze() {
    const parsed = analyzeRequestBodySchema.safeParse({
      title: projectTitle || undefined,
      rawRequest,
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const fieldErrors: Record<string, string> = {};
      if (flattened.title?.[0]) fieldErrors.title = flattened.title[0];
      if (flattened.rawRequest?.[0]) {
        fieldErrors.rawRequest = flattened.rawRequest[0];
      }

      setError({
        code: "VALIDATION_ERROR",
        title: "Request needs more detail before analysis",
        message:
          flattened.rawRequest?.[0] ??
          flattened.title?.[0] ??
          "Please review the highlighted fields.",
        fieldErrors,
      });
      setStatus("error");
      return;
    }

    setError(null);
    setStatus("loading");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: parsed.data.title,
          rawRequest: parsed.data.rawRequest,
        }),
      });

      const payload = (await response.json()) as
        | { ok: true; data: BriefAnalysisResult }
        | { ok: false; error: WorkspaceError };

      if (!response.ok || !payload.ok) {
        const apiError: WorkspaceError =
          "error" in payload && payload.error
            ? payload.error
            : {
                code: "AI_PROVIDER_ERROR",
                title: "Analysis request failed",
                message: `Server returned status ${response.status}.`,
              };
        setError(apiError);
        setStatus("error");
        return;
      }

      const nextBrief = createLivingBriefFromAnalysis(payload.data);
      const savedAt = new Date().toISOString();
      setAnalysisResult(payload.data);
      setLivingBrief(nextBrief);
      setHasUnsavedChanges(false);
      setLastSavedAt(savedAt);
      setStatus("ready");
      saveBriefStateToStorage({
        analysisResult: payload.data,
        livingBrief: nextBrief,
        savedAt,
      });
    } catch {
      setError({
        code: "NETWORK_ERROR",
        title: "Unable to reach analysis service",
        message:
          "A network error occurred while contacting /api/analyze. Check your connection and retry.",
      });
      setStatus("error");
    }
  }

  function handleSaveBrief() {
    if (!analysisResult || !livingBrief) return;
    const savedAt = new Date().toISOString();
    const ok = saveBriefStateToStorage({
      analysisResult,
      livingBrief,
      savedAt,
    });
    if (ok) {
      setHasUnsavedChanges(false);
      setLastSavedAt(savedAt);
    }
  }

  function handleResetBriefToAi() {
    if (!analysisResult) return;
    const resetBrief = createLivingBriefFromAnalysis(analysisResult);
    const savedAt = new Date().toISOString();
    setLivingBrief(resetBrief);
    setHasUnsavedChanges(false);
    setLastSavedAt(savedAt);
    saveBriefStateToStorage({
      analysisResult,
      livingBrief: resetBrief,
      savedAt,
    });
  }

  function handleClarificationQuestionsChange(
    updated: LivingBriefDocument["clarificationQuestions"]
  ) {
    setLivingBrief((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        clarificationQuestions: updated,
        updatedAt: new Date().toISOString(),
      };
    });
    setHasUnsavedChanges(true);
  }

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      hasAnalysis={Boolean(analysisResult)}
      hasUnsavedBriefChanges={hasUnsavedChanges}
    >
      {activeTab === "analysis" && (
        <div>
          {analysisResult ? (
            <AnalysisResultsView
              result={analysisResult}
              onReanalyze={handleAnalyze}
              onOpenEditor={() => setActiveTab("editor")}
              clarificationQuestions={livingBrief?.clarificationQuestions ?? []}
              onClarificationQuestionsChange={handleClarificationQuestionsChange}
            />
          ) : (
            <div className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-8 text-center">
              <LineChart className="mx-auto h-8 w-8 text-violet-400" />
              <h2 className="mt-3 text-base font-semibold text-slate-100">
                No analysis run yet
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Submit a client request in Workspace to view verified
                requirements, contradictions, and scope integrity metrics.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("workspace")}
                className="mt-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Go to Workspace
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "editor" && (
        <div>
          {livingBrief ? (
            <LivingBriefEditor
              brief={livingBrief}
              hasUnsavedChanges={hasUnsavedChanges}
              lastSavedAt={lastSavedAt}
              onChange={(updated) => {
                setLivingBrief(updated);
                setHasUnsavedChanges(true);
              }}
              onSave={handleSaveBrief}
              onResetToAi={handleResetBriefToAi}
              onGoToWorkspace={() => setActiveTab("workspace")}
            />
          ) : (
            <div className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-8 text-center">
              <FileEdit className="mx-auto h-8 w-8 text-cyan-400" />
              <h2 className="mt-3 text-base font-semibold text-slate-100">
                Living Brief Editor is awaiting analysis
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Analyze a client request in Workspace first to generate an
                evidence-backed, editable project brief.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("workspace")}
                className="mt-4 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white"
              >
                Go to Workspace
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === "workspace" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <RequestInputPanel
              projectTitle={projectTitle}
              rawRequest={rawRequest}
              selectedSampleId={selectedSampleId}
              isAnalyzing={status === "loading"}
              fieldError={error?.fieldErrors?.rawRequest}
              onProjectTitleChange={(val) => {
                setProjectTitle(val);
                if (error) setError(null);
              }}
              onRawRequestChange={(val) => {
                setRawRequest(val);
                setSelectedSampleId(null);
                if (error) {
                  setError(null);
                  setStatus("idle");
                }
              }}
              onSelectSample={handleSelectSample}
              onClear={handleClear}
              onAnalyze={handleAnalyze}
            />
          </div>

          <div className="lg:col-span-7">
            {status === "loading" && <LoadingState />}

            {status === "error" && error && (
              <ErrorState
                error={error}
                onReset={() => {
                  setError(null);
                  setStatus("idle");
                }}
                onRetry={handleAnalyze}
              />
            )}

            {status === "ready" && analysisResult && (
              <AnalysisResultsView
                result={analysisResult}
                onReanalyze={handleAnalyze}
                onOpenEditor={() => setActiveTab("editor")}
                clarificationQuestions={
                  livingBrief?.clarificationQuestions ?? []
                }
                onClarificationQuestionsChange={
                  handleClarificationQuestionsChange
                }
              />
            )}

            {status === "idle" && (
              <EmptyState onLoadSample={handleLoadDefaultSample} />
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
