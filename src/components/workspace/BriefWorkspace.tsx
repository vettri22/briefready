"use client";

import { useEffect, useState } from "react";
import { FileEdit, LineChart } from "lucide-react";
import { AuthModal } from "@/components/auth/AuthModal";
import { LoginGate } from "@/components/auth/LoginGate";
import { AnalysisResultsView } from "@/components/dashboard/AnalysisResultsView";
import {
  LivingBriefEditor,
  type ClientReviewRecord,
} from "@/components/editor/LivingBriefEditor";
import { AppShell, type ActiveNavTab } from "@/components/layout/AppShell";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { AnalysisHistoryDrawer } from "@/components/workspace/AnalysisHistoryDrawer";
import { ProjectSwitcher } from "@/components/workspace/ProjectSwitcher";
import { RequestInputPanel } from "@/components/workspace/RequestInputPanel";
import {
  createLivingBriefFromAnalysis,
  type LivingBriefDocument,
} from "@/lib/brief/living-brief";
import { SAMPLE_CLIENT_REQUESTS } from "@/lib/constants/samples";
import {
  appendAnalysisToProject,
  createEmptyProjectRecord,
  loadProjectsWorkspaceFromStorage,
  saveProjectsWorkspaceToStorage,
  updateProjectBriefInRecord,
  type AnalysisHistoryEntry,
  type LocalProjectsStore,
  type ProjectRecord,
} from "@/lib/projects/project-store";
import { analyzeRequestBodySchema } from "@/lib/schemas/analysis";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  AnalysisStatus,
  BriefAnalysisResult,
  SampleClientRequest,
  WorkspaceError,
} from "@/types/brief";

export function BriefWorkspace() {
  const [activeTab, setActiveTab] = useState<ActiveNavTab>("workspace");
  const [store, setStore] = useState<LocalProjectsStore>({
    version: 1,
    activeProjectId: "initial-project",
    projects: [
      {
        id: "initial-project",
        title: "Untitled Project",
        clientName: "",
        status: "draft",
        briefVersion: 1,
        approvedBriefVersion: null,
        projectTitleInput: "",
        rawRequestInput: "",
        latestAnalysis: null,
        livingBrief: null,
        analysisHistory: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ],
  });
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [error, setError] = useState<WorkspaceError | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);
  const [clientReviews, setClientReviews] = useState<ClientReviewRecord[]>([]);

  const activeProject: ProjectRecord =
    store.projects.find((p) => p.id === store.activeProjectId) ??
    store.projects[0];

  // Hydrate multi-project localStorage store + Supabase auth session after mount
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const loaded = loadProjectsWorkspaceFromStorage();
      setStore(loaded);
      const current =
        loaded.projects.find((p) => p.id === loaded.activeProjectId) ??
        loaded.projects[0];
      if (current?.latestAnalysis) {
        setStatus("ready");
        setLastSavedAt(current.updatedAt);
      }

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        void supabase.auth.getUser().then(({ data }) => {
          if (!active) return;
          if (data.user?.email) {
            setUserEmail(data.user.email);
          }
          setAuthChecked(true);
        });
      } else {
        setAuthChecked(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  function commitStore(nextStore: LocalProjectsStore) {
    setStore(nextStore);
    saveProjectsWorkspaceToStorage(nextStore);
  }

  function updateActiveProject(
    updater: (proj: ProjectRecord) => ProjectRecord,
    persistNow = true
  ) {
    const nextProjects = store.projects.map((p) =>
      p.id === activeProject.id ? updater(p) : p
    );
    const nextStore: LocalProjectsStore = {
      ...store,
      projects: nextProjects,
    };
    setStore(nextStore);
    if (persistNow) {
      saveProjectsWorkspaceToStorage(nextStore);
    }
  }

  async function syncProjectToCloud(
    project: ProjectRecord,
    analysis?: BriefAnalysisResult
  ) {
    if (!userEmail) return;
    setIsCloudSyncing(true);
    try {
      const patchRes = await fetch(
        `/api/projects/${encodeURIComponent(project.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: project.title,
            clientName: project.clientName,
            analysis,
            livingBrief: project.livingBrief ?? undefined,
            incrementBriefVersion: !analysis,
          }),
        }
      );

      if (patchRes.status === 404) {
        await fetch("/api/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: project.id,
            title: project.title,
            clientName: project.clientName,
            analysis,
            livingBrief: project.livingBrief ?? undefined,
          }),
        });
      }
    } catch {
      // keep local persistence intact if offline
    } finally {
      setIsCloudSyncing(false);
    }
  }

  async function refreshActiveProjectReviews() {
    if (!userEmail) return;
    try {
      const res = await fetch(
        `/api/projects/${encodeURIComponent(activeProject.id)}`
      );
      if (!res.ok) {
        if (res.status === 404 && activeProject.livingBrief) {
          await syncProjectToCloud(
            activeProject,
            activeProject.latestAnalysis ?? undefined
          );
        }
        return;
      }
      const json = (await res.json()) as {
        ok: boolean;
        data?: {
          status: ProjectRecord["status"];
          client_reviews?: ClientReviewRecord[];
        };
      };
      if (json.ok && json.data) {
        setClientReviews(json.data.client_reviews ?? []);
        if (json.data.status) {
          updateActiveProject((p) => ({
            ...p,
            status: json.data!.status,
            approvedBriefVersion:
              json.data!.status === "approved"
                ? p.briefVersion
                : json.data!.status === "draft"
                  ? null
                  : p.approvedBriefVersion,
          }));
        }
      }
    } catch {
      // ignore offline errors
    }
  }

  function handleSelectProject(projectId: string) {
    const target = store.projects.find((p) => p.id === projectId);
    if (!target) return;
    commitStore({
      ...store,
      activeProjectId: target.id,
    });
    setError(null);
    setSelectedSampleId(null);
    setHasUnsavedChanges(false);
    setLastSavedAt(target.updatedAt);
    setStatus(target.latestAnalysis ? "ready" : "idle");
  }

  function handleCreateProject(title: string) {
    const created = createEmptyProjectRecord(title);
    commitStore({
      ...store,
      activeProjectId: created.id,
      projects: [created, ...store.projects],
    });
    setError(null);
    setSelectedSampleId(null);
    setHasUnsavedChanges(false);
    setLastSavedAt(null);
    setStatus("idle");
    setActiveTab("workspace");
  }

  function handleDeleteProject(projectId: string) {
    if (store.projects.length <= 1) return;
    const remaining = store.projects.filter((p) => p.id !== projectId);
    const nextActive =
      store.activeProjectId === projectId ? remaining[0] : activeProject;
    commitStore({
      ...store,
      activeProjectId: nextActive.id,
      projects: remaining,
    });
    setStatus(nextActive.latestAnalysis ? "ready" : "idle");
  }

  function handleSelectSample(sample: SampleClientRequest) {
    updateActiveProject((p) => ({
      ...p,
      title: sample.title,
      projectTitleInput: sample.title,
      rawRequestInput: sample.rawRequest,
      latestAnalysis: null,
      livingBrief: null,
      updatedAt: new Date().toISOString(),
    }));
    setSelectedSampleId(sample.id);
    setError(null);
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
    updateActiveProject((p) => ({
      ...p,
      projectTitleInput: "",
      rawRequestInput: "",
      latestAnalysis: null,
      livingBrief: null,
      updatedAt: new Date().toISOString(),
    }));
    setSelectedSampleId(null);
    setError(null);
    setHasUnsavedChanges(false);
    setStatus("idle");
  }

  async function handleAnalyze() {
    const parsed = analyzeRequestBodySchema.safeParse({
      title: activeProject.projectTitleInput || undefined,
      rawRequest: activeProject.rawRequestInput,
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
      const updatedProject = appendAnalysisToProject(
        activeProject,
        payload.data,
        nextBrief
      );
      const nextStore: LocalProjectsStore = {
        ...store,
        projects: store.projects.map((p) =>
          p.id === activeProject.id ? updatedProject : p
        ),
      };
      commitStore(nextStore);
      setHasUnsavedChanges(false);
      setLastSavedAt(updatedProject.updatedAt);
      setStatus("ready");
      void syncProjectToCloud(updatedProject, payload.data);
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
    if (!activeProject.livingBrief) return;
    const updatedProj = updateProjectBriefInRecord(
      activeProject,
      activeProject.livingBrief,
      true
    );
    commitStore({
      ...store,
      projects: store.projects.map((p) =>
        p.id === activeProject.id ? updatedProj : p
      ),
    });
    setHasUnsavedChanges(false);
    setLastSavedAt(updatedProj.updatedAt);
    void syncProjectToCloud(updatedProj);
  }

  function handleResetBriefToAi() {
    if (!activeProject.latestAnalysis) return;
    const resetBrief = createLivingBriefFromAnalysis(
      activeProject.latestAnalysis
    );
    const updatedProj = updateProjectBriefInRecord(
      activeProject,
      resetBrief,
      true
    );
    commitStore({
      ...store,
      projects: store.projects.map((p) =>
        p.id === activeProject.id ? updatedProj : p
      ),
    });
    setHasUnsavedChanges(false);
    setLastSavedAt(updatedProj.updatedAt);
  }

  function handleClarificationQuestionsChange(
    updated: LivingBriefDocument["clarificationQuestions"]
  ) {
    if (!activeProject.livingBrief) return;
    const nextBrief: LivingBriefDocument = {
      ...activeProject.livingBrief,
      clarificationQuestions: updated,
      updatedAt: new Date().toISOString(),
    };
    updateActiveProject(
      (p) => ({
        ...p,
        livingBrief: nextBrief,
      }),
      false
    );
    setHasUnsavedChanges(true);
  }

  function handleRestoreHistory(entry: AnalysisHistoryEntry) {
    const restoredBrief = createLivingBriefFromAnalysis(entry.analysis);
    updateActiveProject((p) => ({
      ...p,
      projectTitleInput: restoredBrief.overview.projectName,
      rawRequestInput: entry.originalRequest,
      latestAnalysis: entry.analysis,
      livingBrief: restoredBrief,
      updatedAt: new Date().toISOString(),
    }));
    setStatus("ready");
    setHasUnsavedChanges(false);
    setShowHistory(false);
  }

  async function handleDemoSignIn() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthModalOpen(true);
      return;
    }
    setIsCloudSyncing(true);
    try {
      const { data, error: signInErr } =
        await supabase.auth.signInWithPassword({
          email: "demo@briefready.app",
          password: "BriefReadyDemo2026!",
        });
      if (!signInErr && data.user?.email) {
        setUserEmail(data.user.email);
      } else {
        setAuthModalOpen(true);
      }
    } finally {
      setIsCloudSyncing(false);
    }
  }

  async function handleSignOut() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserEmail(null);
    setGuestMode(false);
  }

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center text-xs text-slate-400">
        Loading BriefReady…
      </div>
    );
  }

  if (!userEmail && !guestMode) {
    return (
      <LoginGate
        onAuthenticated={(email) => {
          setUserEmail(email);
          if (activeProject.livingBrief) {
            void syncProjectToCloud(
              activeProject,
              activeProject.latestAnalysis ?? undefined
            );
          }
        }}
        onContinueAsGuest={() => setGuestMode(true)}
      />
    );
  }

  const analysisResult = activeProject.latestAnalysis;
  const livingBrief = activeProject.livingBrief;

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      hasAnalysis={Boolean(analysisResult)}
      hasUnsavedBriefChanges={hasUnsavedChanges}
    >
      <ProjectSwitcher
        projects={store.projects}
        activeProject={activeProject}
        userEmail={userEmail}
        isCloudSyncing={isCloudSyncing}
        showHistory={showHistory}
        onSelectProject={handleSelectProject}
        onCreateProject={handleCreateProject}
        onDeleteProject={handleDeleteProject}
        onToggleHistory={() => setShowHistory((p) => !p)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onDemoSignIn={handleDemoSignIn}
        onSignOut={handleSignOut}
      />

      {showHistory && (
        <AnalysisHistoryDrawer
          history={activeProject.analysisHistory}
          onRestoreEntry={handleRestoreHistory}
        />
      )}

      {activeTab === "analysis" && (
        <div>
          {analysisResult ? (
            <AnalysisResultsView
              result={analysisResult}
              onReanalyze={handleAnalyze}
              onOpenEditor={() => setActiveTab("editor")}
              clarificationQuestions={livingBrief?.clarificationQuestions ?? []}
              onClarificationQuestionsChange={
                handleClarificationQuestionsChange
              }
              projectStatus={activeProject.status}
              briefVersion={activeProject.briefVersion}
              approvedBriefVersion={activeProject.approvedBriefVersion}
              clientReviews={clientReviews}
            />
          ) : (
            <div className="rounded-2xl border border-slate-800/80 bg-[#090e1f]/90 p-8 text-center">
              <LineChart className="mx-auto h-8 w-8 text-violet-400" />
              <h2 className="mt-3 text-base font-semibold text-slate-100">
                No analysis run yet for &ldquo;{activeProject.title}&rdquo;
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
              projectId={activeProject.id}
              projectStatus={activeProject.status}
              briefVersion={activeProject.briefVersion}
              isAuthenticated={Boolean(userEmail)}
              clientReviews={clientReviews}
              onRefreshReviews={refreshActiveProjectReviews}
              onOpenAuth={() => setAuthModalOpen(true)}
              onChange={(updated) => {
                updateActiveProject(
                  (p) => ({
                    ...p,
                    livingBrief: updated,
                  }),
                  false
                );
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
              projectTitle={activeProject.projectTitleInput}
              rawRequest={activeProject.rawRequestInput}
              selectedSampleId={selectedSampleId}
              isAnalyzing={status === "loading"}
              fieldError={error?.fieldErrors?.rawRequest}
              onProjectTitleChange={(val) => {
                updateActiveProject((p) => ({
                  ...p,
                  projectTitleInput: val,
                  title: val.trim() || p.title,
                }));
                if (error) setError(null);
              }}
              onRawRequestChange={(val) => {
                updateActiveProject((p) => ({
                  ...p,
                  rawRequestInput: val,
                }));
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
                projectStatus={activeProject.status}
                briefVersion={activeProject.briefVersion}
                approvedBriefVersion={activeProject.approvedBriefVersion}
                clientReviews={clientReviews}
              />
            )}

            {status === "idle" && (
              <EmptyState onLoadSample={handleLoadDefaultSample} />
            )}
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          const supabase = getSupabaseBrowserClient();
          if (supabase) {
            void supabase.auth.getUser().then(({ data }) => {
              if (data.user?.email) {
                setUserEmail(data.user.email);
              }
            });
          }
        }}
      />
    </AppShell>
  );
}
