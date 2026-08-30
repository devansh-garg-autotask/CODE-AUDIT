import React, { useState, useEffect } from 'react';
import { Team, Project, GitCommit, Milestone, LocalLLMConfig } from '../types';
import {
  Users,
  FolderGit2,
  GitCommit as GitCommitIcon,
  Award,
  Sparkles,
  Calendar,
  Clock,
  ArrowRight,
  RefreshCw,
  FileSpreadsheet,
  Cpu,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Server,
  Zap,
  Check,
  ChevronDown,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

interface DashboardOverviewProps {
  teams: Team[];
  projects: Project[];
  commits: GitCommit[];
  llmConfig: LocalLLMConfig;
  onNavigateTab: (tab: 'dashboard' | 'teams' | 'milestones' | 'commits' | 'repositories' | 'llm') => void;
  onOpenExcelImport: () => void;
  onOpenLLMModal: () => void;
  onOpenAddTeamModal: () => void;
  onOpenAddMilestoneModal: (projectId?: string) => void;
  onViewEvaluation: (commit: GitCommit) => void;
  onEvaluateCommit: (commit: GitCommit) => Promise<void>;
  onBatchEvaluateAll?: () => Promise<void>;
  isBatchEvaluating?: boolean;
  evaluatingCommitId: string | null;
  onSelectTeamRepo?: (teamId: string) => void;
  onUpdateLLMConfig?: (config: LocalLLMConfig) => Promise<void> | void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  teams,
  projects,
  commits,
  llmConfig,
  onNavigateTab,
  onOpenExcelImport,
  onOpenLLMModal,
  onOpenAddTeamModal,
  onOpenAddMilestoneModal,
  onViewEvaluation,
  onEvaluateCommit,
  onBatchEvaluateAll,
  isBatchEvaluating = false,
  evaluatingCommitId,
  onSelectTeamRepo,
  onUpdateLLMConfig,
}) => {
  // Aggregate stats
  const safeTeams = teams || [];
  const safeProjects = projects || [];
  const safeCommits = commits || [];

  const totalStudents = safeTeams.reduce((acc, t) => acc + (t?.members?.length || 0), 0);
  const evaluatedCommits = safeCommits.filter((c) => c?.evaluation);
  const avgScore =
    evaluatedCommits.length > 0
      ? evaluatedCommits.reduce((acc, c) => acc + (c.evaluation?.score || 0), 0) / evaluatedCommits.length
      : 0;

  // Inline Quick LLM connection state for dashboard
  const [inlineEndpoint, setInlineEndpoint] = useState(llmConfig.endpoint || 'http://localhost:11434');
  const [inlineModel, setInlineModel] = useState(llmConfig.modelName || 'llama3:latest');
  const [inlineLoading, setInlineLoading] = useState(false);
  const [inlineTagsLoading, setInlineTagsLoading] = useState(false);
  const [detectedModels, setDetectedModels] = useState<string[]>([]);
  const [inlineSuccessMsg, setInlineSuccessMsg] = useState<string | null>(null);
  const [inlineErrorMsg, setInlineErrorMsg] = useState<string | null>(null);
  const [showInlineConfigPanel, setShowInlineConfigPanel] = useState(false);

  useEffect(() => {
    setInlineEndpoint(llmConfig.endpoint || 'http://localhost:11434');
    setInlineModel(llmConfig.modelName || 'llama3:latest');
  }, [llmConfig]);

  const fetchInlineModels = async (targetEndpoint?: string) => {
    const ep = (targetEndpoint || inlineEndpoint || 'http://localhost:11434').trim().replace(/\/+$/, '');
    setInlineTagsLoading(true);
    setInlineErrorMsg(null);
    let models: string[] = [];

    try {
      const res = await fetch('/api/llm/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: ep }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.modelNames) && data.modelNames.length > 0) {
        models = data.modelNames;
      }
    } catch {
      // Backend proxy failed
    }

    if (models.length === 0) {
      try {
        const directRes = await fetch(`${ep}/api/tags`);
        if (directRes.ok) {
          const directData = await directRes.json();
          if (Array.isArray(directData.models) && directData.models.length > 0) {
            models = directData.models.map((m: any) => m.name || m.model || m.id);
          }
        }
      } catch {
        // Direct failed
      }
    }

    if (models.length > 0) {
      setDetectedModels(models);
      if (!models.includes(inlineModel)) {
        setInlineModel(models[0]);
      }
      setInlineSuccessMsg(`Found ${models.length} models from Ollama!`);
      setTimeout(() => setInlineSuccessMsg(null), 3000);
    } else {
      setInlineErrorMsg(`Could not fetch models from ${ep}. Ensure Ollama is running.`);
      setTimeout(() => setInlineErrorMsg(null), 4000);
    }
    setInlineTagsLoading(false);
  };

  const handleInlineConnectAndSave = async () => {
    setInlineLoading(true);
    setInlineSuccessMsg(null);
    setInlineErrorMsg(null);

    const ep = (inlineEndpoint || 'http://localhost:11434').trim().replace(/\/+$/, '');
    const model = inlineModel || detectedModels[0] || 'llama3:latest';

    try {
      const res = await fetch('/api/llm/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: ep,
          providerType: 'ollama',
          modelName: model,
        }),
      });

      const data = await res.json();
      let isSuccess = data.success || data.connected;
      let latency = data.latencyMs || 20;

      if (!isSuccess) {
        try {
          const directStart = Date.now();
          const directRes = await fetch(`${ep}/api/tags`);
          if (directRes.ok) {
            isSuccess = true;
            latency = Date.now() - directStart;
          }
        } catch {
          // Direct failed
        }
      }

      if (isSuccess) {
        const updated: LocalLLMConfig = {
          ...llmConfig,
          endpoint: ep,
          modelName: model,
          providerType: 'ollama',
          connectionStatus: 'connected',
          lastTestedAt: new Date().toISOString(),
          latencyMs: latency,
          errorMessage: undefined,
        };
        if (onUpdateLLMConfig) {
          await onUpdateLLMConfig(updated);
        }
        setInlineSuccessMsg(`Connected to ${ep} (${model})!`);
        setTimeout(() => setInlineSuccessMsg(null), 4000);
      } else {
        const updated: LocalLLMConfig = {
          ...llmConfig,
          endpoint: ep,
          modelName: model,
          connectionStatus: 'error',
          lastTestedAt: new Date().toISOString(),
          errorMessage: data.message,
        };
        if (onUpdateLLMConfig) {
          await onUpdateLLMConfig(updated);
        }
        setInlineErrorMsg(data.message || `Could not connect to ${ep}`);
        setTimeout(() => setInlineErrorMsg(null), 5000);
      }
    } catch (err: any) {
      setInlineErrorMsg(`Connection failed: ${err.message}`);
      setTimeout(() => setInlineErrorMsg(null), 5000);
    } finally {
      setInlineLoading(false);
    }
  };

  // Flatten all milestones to find upcoming deadlines
  const allMilestones: Array<{ milestone: Milestone; project: Project }> = [];
  safeProjects.forEach((p) => {
    if (!p) return;
    (p.milestones || []).forEach((m) => {
      if (!m) return;
      allMilestones.push({ milestone: m, project: p });
    });
  });

  const upcomingMilestones = allMilestones
    .filter((item) => item.milestone.status !== 'completed')
    .sort((a, b) => new Date(a.milestone.deadline).getTime() - new Date(b.milestone.deadline).getTime())
    .slice(0, 4);

  const recentCommits = [...commits]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5);

  const latestEvaluatedCommit = commits.find((c) => c.evaluation);

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            Project Tracking Overview
          </h2>
          <p className="text-sm text-gray-500">
            {teams.length} teams and {projects.length} project tracks with Git integration and automated LLM grading.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            id="btn-dash-import-excel"
            onClick={onOpenExcelImport}
            className="px-4 py-2 bg-white border border-[#E5E7EB] text-gray-700 hover:bg-gray-50 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gray-500" />
            <span>Import Excel</span>
          </button>

          <button
            type="button"
            id="btn-dash-connect-llm"
            onClick={onOpenLLMModal}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
              llmConfig.connectionStatus === 'connected'
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : llmConfig.connectionStatus === 'testing'
                ? 'bg-blue-600 text-white opacity-80'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            {llmConfig.connectionStatus === 'connected' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <Cpu className="w-3.5 h-3.5" />
                <span>LLM Active ({llmConfig.modelName || 'Ollama'})</span>
              </>
            ) : (
              <>
                <Cpu className="w-3.5 h-3.5" />
                <span>Connect LLM Server</span>
              </>
            )}
          </button>

          <button
            type="button"
            id="btn-dash-add-team"
            onClick={onOpenAddTeamModal}
            className="px-4 py-2 bg-gray-900 hover:bg-black text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Team</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Column (Metrics + Projects + Commits) and Right Column (Milestones + LLM Status) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div
              onClick={() => onNavigateTab('teams')}
              className="bg-white p-5 rounded-xl border border-[#E5E7EB] cursor-pointer hover:border-blue-300 transition-all group"
            >
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Teams</span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900">{safeTeams.length}</span>
                <span className="text-xs text-gray-400">({totalStudents} Students)</span>
              </div>
            </div>

            <div
              onClick={() => onNavigateTab('milestones')}
              className="bg-white p-5 rounded-xl border border-[#E5E7EB] cursor-pointer hover:border-blue-300 transition-all group"
            >
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Active Tracks</span>
                <FolderGit2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900">{safeProjects.length}</span>
                <span className="text-xs text-gray-400">({allMilestones.length} Milestones)</span>
              </div>
            </div>

            <div
              onClick={() => onNavigateTab('commits')}
              className="bg-white p-5 rounded-xl border border-[#E5E7EB] cursor-pointer hover:border-blue-300 transition-all group"
            >
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider">Total Commits</span>
                <GitCommitIcon className="w-4 h-4 text-purple-600" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900">{safeCommits.length}</span>
                <span className="text-xs text-emerald-600 font-medium">
                  {evaluatedCommits.length} Evaluated
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions & Project Tracks Section */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#111827]">Assigned Projects & Tracks</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('milestones')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <span>View All Tracks</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-gray-100">
              {safeProjects.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">
                  No projects configured yet. Click "Import Excel" to load teams and projects.
                </p>
              ) : (
                safeProjects.map((project) => {
                  const assignedTeams = safeTeams.filter((t) => t.assignedProjectId === project.id);
                  const projectCommits = safeCommits.filter((c) => c.projectId === project.id);
                  return (
                    <div key={project.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-gray-900 truncate">
                            {project.title}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-gray-100 text-gray-700">
                            {project.track}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-1">{project.description}</p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 text-xs text-gray-500">
                        <div className="hidden sm:block text-right">
                          <span className="font-semibold text-gray-800">{assignedTeams.length}</span>{' '}
                          Teams
                        </div>
                        <div className="hidden sm:block text-right">
                          <span className="font-semibold text-gray-800">{projectCommits.length}</span>{' '}
                          Commits
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('milestones')}
                          className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-700 transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Recent Commits Log */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitCommitIcon className="w-4 h-4 text-purple-600" />
                <h3 className="font-bold text-base text-[#111827]">Recent Student Commits</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('commits')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
              >
                <span>Commit Explorer</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-gray-100">
              {recentCommits.length === 0 ? (
                <p className="text-xs text-gray-400 py-6 text-center">
                  No commits recorded yet. Student repository commits will appear here in real-time.
                </p>
              ) : (
                recentCommits.map((commit) => {
                  const team = safeTeams.find((t) => t.id === commit.teamId);
                  const isEvaluating = evaluatingCommitId === commit.id;
                  return (
                    <div key={commit.id} className="py-3 flex items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="font-mono text-xs font-bold text-gray-900 bg-gray-100 px-2 py-1 rounded shrink-0">
                          {commit.shortHash}
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-medium text-gray-900 truncate">{commit.message}</p>
                          <p className="text-[11px] text-gray-400">
                            {team?.name || commit.authorName} • {commit.timestamp.slice(0, 10)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {commit.evaluation ? (
                          <button
                            type="button"
                            onClick={() => onViewEvaluation(commit)}
                            className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-bold border border-emerald-200 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <Award className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{commit.evaluation.score.toFixed(1)} / 5.0</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onEvaluateCommit(commit)}
                            disabled={isEvaluating}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold border border-blue-200 transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {isEvaluating ? (
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>{isEvaluating ? 'Grading...' : 'Grade'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Milestones + Interactive LLM Evaluation Server Configuration */}
        <div className="space-y-6">
          {/* Upcoming Deadlines */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#111827]">Upcoming Milestones</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('milestones')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {upcomingMilestones.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">No upcoming deadlines.</p>
              ) : (
                upcomingMilestones.map(({ milestone, project }) => (
                  <div
                    key={milestone.id}
                    className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex items-start gap-3"
                  >
                    <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate">
                        {milestone.title}
                      </p>
                      <p className="text-xs text-gray-400">
                        {project.title} • Due: {milestone.deadline}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              type="button"
              id="btn-add-milestone-quick"
              onClick={() => onOpenAddMilestoneModal()}
              className="w-full mt-4 py-2.5 border-2 border-dashed border-[#E5E7EB] rounded-lg text-xs font-bold text-gray-600 hover:border-blue-400 hover:text-blue-600 transition-colors uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add Milestone</span>
            </button>
          </div>

          {/* Interactive LLM Evaluation Server Card */}
          <div className="bg-[#111827] text-white p-6 rounded-xl shadow-xs border border-gray-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-base text-white">LLM Evaluation Server</h3>
              </div>
              <span
                className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                  llmConfig.connectionStatus === 'connected'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : llmConfig.connectionStatus === 'error'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                    : 'bg-gray-700/50 text-gray-300 border-gray-600'
                }`}
              >
                {llmConfig.connectionStatus === 'connected' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
                {llmConfig.connectionStatus === 'connected'
                  ? `ACTIVE: ${llmConfig.modelName || 'Ollama'}`
                  : llmConfig.connectionStatus === 'error'
                  ? 'OFFLINE'
                  : 'NOT CONNECTED'}
              </span>
            </div>

            {/* Direct Inline Server URL & Model Configuration Input */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="text-[11px] font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1">
                    <Server className="w-3 h-3 text-blue-400" />
                    <span>Ollama Server URL</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => fetchInlineModels()}
                    disabled={inlineTagsLoading}
                    className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-2.5 h-2.5 ${inlineTagsLoading ? 'animate-spin' : ''}`} />
                    <span>{inlineTagsLoading ? 'Scanning...' : 'Scan Models'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  id="input-dash-endpoint"
                  value={inlineEndpoint}
                  onChange={(e) => setInlineEndpoint(e.target.value)}
                  placeholder="http://localhost:11434"
                  className="w-full px-3 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs font-mono text-gray-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="text-[11px] font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-blue-400" />
                    <span>Model Name</span>
                  </label>
                  {detectedModels.length > 0 && (
                    <span className="text-[10px] text-emerald-400">
                      {detectedModels.length} detected
                    </span>
                  )}
                </div>

                {detectedModels.length > 0 ? (
                  <div className="relative">
                    <select
                      id="select-dash-model"
                      value={inlineModel}
                      onChange={(e) => setInlineModel(e.target.value)}
                      className="w-full px-3 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs font-mono text-gray-100 focus:ring-1 focus:ring-blue-500 appearance-none cursor-pointer"
                    >
                      {detectedModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none text-gray-400">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ) : (
                  <input
                    type="text"
                    id="input-dash-model"
                    value={inlineModel}
                    onChange={(e) => setInlineModel(e.target.value)}
                    placeholder="e.g. llama3:latest or deepseek-r1:8b"
                    className="w-full px-3 py-1.5 bg-gray-900 border border-gray-700 rounded-lg text-xs font-mono text-gray-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                )}
              </div>

              {/* Status feedback message */}
              {inlineSuccessMsg && (
                <div className="p-2 bg-emerald-950/80 border border-emerald-600/60 rounded-lg text-[11px] text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>{inlineSuccessMsg}</span>
                </div>
              )}

              {inlineErrorMsg && (
                <div className="p-2 bg-amber-950/80 border border-amber-600/60 rounded-lg text-[11px] text-amber-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>{inlineErrorMsg}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  id="btn-dash-save-quick-llm"
                  onClick={handleInlineConnectAndSave}
                  disabled={inlineLoading}
                  className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs"
                >
                  {inlineLoading ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-3 h-3 text-amber-300 fill-amber-300" />
                      <span>Connect & Save</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  id="btn-dash-open-modal-settings"
                  onClick={onOpenLLMModal}
                  className="py-2 px-3 bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-200 rounded-lg transition-colors cursor-pointer border border-gray-700"
                  title="Open Full LLM Dialog"
                >
                  Full Modal ↗
                </button>
              </div>
            </div>

            {/* Graded commit preview if available */}
            {latestEvaluatedCommit && latestEvaluatedCommit.evaluation && (
              <div className="space-y-2 pt-3 border-t border-gray-800 text-xs">
                <div className="flex items-center justify-between text-gray-400 text-[11px]">
                  <span>Latest Graded Commit</span>
                  <span className="font-mono text-gray-300">{latestEvaluatedCommit.shortHash}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded bg-green-500 text-white flex items-center justify-center font-bold text-xs">
                    {Math.floor(latestEvaluatedCommit.evaluation.score)}
                  </div>
                  <span className="text-xs font-medium text-gray-300">
                    {latestEvaluatedCommit.evaluation.score.toFixed(1)} / 5.0 points
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onViewEvaluation(latestEvaluatedCommit)}
                  className="w-full py-1.5 bg-gray-800 hover:bg-gray-700 text-[11px] font-semibold text-gray-200 rounded-lg transition-colors cursor-pointer text-center"
                >
                  View Evaluation Breakdown →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
