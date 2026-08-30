import React, { useState } from 'react';
import { GitCommit, Team, Project, LocalLLMConfig } from '../types';
import {
  GitCommit as GitCommitIcon,
  GitBranch,
  Calendar,
  User,
  Plus,
  Minus,
  FileCode,
  Sparkles,
  Award,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Code2,
} from 'lucide-react';

interface CommitDiffExplorerProps {
  commits: GitCommit[];
  teams: Team[];
  projects: Project[];
  llmConfig: LocalLLMConfig;
  onEvaluateCommit: (commit: GitCommit) => Promise<void>;
  onBatchEvaluate: (teamId?: string) => Promise<void>;
  onViewEvaluation: (commit: GitCommit) => void;
  onSyncRepo: (team: Team) => Promise<void>;
  onClearCommits?: () => Promise<void>;
  evaluatingCommitId: string | null;
  isBatchEvaluating: boolean;
}

export const CommitDiffExplorer: React.FC<CommitDiffExplorerProps> = ({
  commits,
  teams,
  projects,
  llmConfig,
  onEvaluateCommit,
  onBatchEvaluate,
  onViewEvaluation,
  onSyncRepo,
  onClearCommits,
  evaluatingCommitId,
  isBatchEvaluating,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedCommitIds, setExpandedCommitIds] = useState<Record<string, boolean>>({
    [commits[0]?.id || '']: true,
  });
  const [selectedFileByCommit, setSelectedFileByCommit] = useState<Record<string, string>>({});

  const toggleExpand = (id: string) => {
    setExpandedCommitIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredCommits = commits.filter((c) => {
    if (selectedTeamId !== 'all' && c.teamId !== selectedTeamId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchMsg = c.message.toLowerCase().includes(q);
      const matchAuthor = (c.authorName || '').toLowerCase().includes(q);
      const matchHash = (c.commitHash || '').toLowerCase().includes(q);
      const matchFile = (c.fileChanges || []).some((f) => (f.filename || '').toLowerCase().includes(q));
      return matchMsg || matchAuthor || matchHash || matchFile;
    }
    return true;
  });

  const unevaluatedCount = filteredCommits.filter((c) => !c.evaluation).length;

  return (
    <div className="space-y-6">
      {/* Action Header & Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-white p-6 rounded-xl border border-[#E5E7EB]">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Team Filter */}
          <div className="relative min-w-[200px]">
            <select
              id="filter-commit-team"
              value={selectedTeamId}
              onChange={(e) => setSelectedTeamId(e.target.value)}
              className="w-full pl-3 pr-8 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs font-semibold text-gray-700 focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Student Teams ({commits.length} commits)</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({commits.filter((c) => c.teamId === t.id).length} commits)
                </option>
              ))}
            </select>
          </div>

          {/* Search Query */}
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              id="search-commits-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search commit message, author, filename, or hash..."
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Batch LLM Evaluation Button & Actions */}
        <div className="flex items-center gap-2">
          {onClearCommits && commits.length > 0 && (
            <button
              type="button"
              id="btn-purge-commits-history"
              onClick={() => {
                if (window.confirm('Are you sure you want to delete all commit history from the database? This will reset all team commit counters to 0.')) {
                  onClearCommits();
                }
              }}
              className="px-3 py-2 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors"
              title="Delete all commit history records from the database"
            >
              Purge All Commits
            </button>
          )}

          {selectedTeamId !== 'all' && (
            <button
              type="button"
              id="btn-sync-selected-team-git"
              onClick={() => {
                const team = teams.find((t) => t.id === selectedTeamId);
                if (team) onSyncRepo(team);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-gray-700 hover:text-gray-900 bg-gray-50 hover:bg-gray-100 border border-[#E5E7EB] rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-gray-500" /> Sync Git Repo
            </button>
          )}

          <button
            type="button"
            id="btn-batch-evaluate-llm"
            disabled={isBatchEvaluating || unevaluatedCount === 0}
            onClick={() => onBatchEvaluate(selectedTeamId === 'all' ? undefined : selectedTeamId)}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {isBatchEvaluating ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Evaluating via {llmConfig.modelName}...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-blue-200" />
                <span>Evaluate Pending ({unevaluatedCount})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Commits List */}
      {filteredCommits.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
          <GitCommitIcon className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="text-sm font-bold text-gray-700">No Git Commits Found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {searchQuery
              ? 'No commits matched your search query. Try clearing the search.'
              : 'Connect a student team Git repository or sync to start analyzing commit diffs.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCommits.map((commit) => {
            const team = teams.find((t) => t.id === commit.teamId);
            const project = projects.find((p) => p.id === commit.projectId || p.id === team?.assignedProjectId);
            const isExpanded = !!expandedCommitIds[commit.id];
            const isEvaluating = evaluatingCommitId === commit.id;
            const fileChangesList = commit.fileChanges || [];
            const selectedFile = selectedFileByCommit[commit.id] || fileChangesList[0]?.filename;
            const activeFileChange = fileChangesList.find((f) => f.filename === selectedFile) || fileChangesList[0];

            return (
              <div
                key={commit.id}
                id={`commit-card-${commit.shortHash}`}
                className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden hover:border-gray-300 transition-all"
              >
                {/* Commit Summary Bar */}
                <div className="p-4 sm:p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between bg-gray-50/40">
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleExpand(commit.id)}
                      className="mt-0.5 p-1 rounded-md hover:bg-gray-200/60 text-gray-500 transition-colors shrink-0"
                    >
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-gray-700" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      )}
                    </button>

                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                          {commit.shortHash}
                        </span>
                        {team && (
                          <span className="text-xs font-semibold text-gray-700 px-2 py-0.5 rounded bg-gray-100 border border-gray-200">
                            {team.name}
                          </span>
                        )}
                        {project && (
                          <span className="text-xs text-gray-500 truncate max-w-[200px]" title={project.title}>
                            • {project.title}
                          </span>
                        )}
                      </div>

                      <h4
                        onClick={() => toggleExpand(commit.id)}
                        className="text-sm font-bold text-[#111827] cursor-pointer hover:text-blue-600 transition-colors truncate"
                      >
                        {commit.message}
                      </h4>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-gray-400" /> {commit.authorName}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-gray-400" />{' '}
                          {new Date(commit.timestamp).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                        <span className="flex items-center gap-1 font-mono">
                          <GitBranch className="w-3 h-3 text-gray-400" /> {commit.branch}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Diff Stats & LLM Evaluation Action */}
                  <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                    {/* Additions / Deletions pills */}
                    <div className="flex items-center gap-1.5 font-mono text-xs px-2.5 py-1 rounded-md bg-white border border-[#E5E7EB]">
                      <span className="text-green-700 font-bold flex items-center">
                        +{commit.stats.additions}
                      </span>
                      <span className="text-gray-300">/</span>
                      <span className="text-rose-700 font-bold flex items-center">
                        -{commit.stats.deletions}
                      </span>
                    </div>

                    {/* Evaluation Status Badge or Evaluate Button */}
                    {commit.evaluation ? (
                      <button
                        type="button"
                        id={`btn-view-eval-${commit.shortHash}`}
                        onClick={() => onViewEvaluation(commit)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 text-xs font-bold transition-colors"
                      >
                        <Award className="w-4 h-4 text-green-600" />
                        <span>Grade: {commit.evaluation.score.toFixed(1)} / 5.0</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-green-200 text-green-900">
                          {commit.evaluation.codeQuality}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        id={`btn-eval-commit-${commit.shortHash}`}
                        disabled={isEvaluating}
                        onClick={() => onEvaluateCommit(commit)}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        {isEvaluating ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                            <span>Evaluating...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            <span>Grade with Local LLM (1-5)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded Diff Viewer */}
                {isExpanded && (
                  <div className="border-t border-[#E5E7EB] p-4 sm:p-5 space-y-4 bg-white">
                    {/* Evaluation Justification Snapshot if evaluated */}
                    {commit.evaluation && (
                      <div className="p-3.5 rounded-lg bg-gray-900 text-gray-100 text-xs space-y-2 border border-gray-800">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-400" />
                            <span className="font-bold text-gray-200">
                              Local LLM Evaluation ({commit.evaluation.evaluatedByModel})
                            </span>
                            <span className="px-2 py-0.5 rounded bg-green-500/20 text-green-300 font-semibold text-[10px]">
                              Score: {commit.evaluation.score} / 5.0
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onViewEvaluation(commit)}
                            className="text-xs text-blue-300 hover:text-blue-100 font-semibold"
                          >
                            View Full Justification & Insights →
                          </button>
                        </div>
                        <p className="text-gray-300 text-[11px] leading-relaxed">
                          {commit.evaluation.justification}
                        </p>
                      </div>
                    )}

                    {/* File Selector Tabs */}
                    {(commit.fileChanges || []).length > 0 ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider shrink-0">
                            Files ({(commit.fileChanges || []).length}):
                          </span>
                          {(commit.fileChanges || []).map((file) => (
                            <button
                              key={file.filename}
                              type="button"
                              onClick={() =>
                                setSelectedFileByCommit((prev) => ({
                                  ...prev,
                                  [commit.id]: file.filename,
                                }))
                              }
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono transition-all shrink-0 ${
                                (selectedFileByCommit[commit.id] || (commit.fileChanges || [])[0]?.filename) ===
                                file.filename
                                  ? 'bg-gray-900 text-white font-semibold'
                                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                              }`}
                            >
                              <span
                                className={`text-[10px] uppercase font-bold px-1 rounded ${
                                  file.status === 'added'
                                    ? 'bg-green-100 text-green-800'
                                    : file.status === 'deleted'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {file.status}
                              </span>
                              <span>{file.filename}</span>
                              <span className="text-[10px] text-gray-400">
                                (+{file.additions}/-{file.deletions})
                              </span>
                            </button>
                          ))}
                        </div>

                        {/* Diff Content Box */}
                        {activeFileChange && (
                          <div className="rounded-lg border border-[#E5E7EB] overflow-hidden font-mono text-xs">
                            <div className="px-3.5 py-2 bg-gray-50 border-b border-[#E5E7EB] flex items-center justify-between text-gray-700 text-[11px]">
                              <span className="font-semibold">{activeFileChange.filename}</span>
                              <span className="text-gray-400">
                                {activeFileChange.additions} additions, {activeFileChange.deletions} deletions
                              </span>
                            </div>

                            <div className="bg-gray-950 p-4 text-gray-100 overflow-x-auto max-h-80 overflow-y-auto">
                              {activeFileChange.patch ? (
                                <pre className="space-y-0.5 leading-5 font-mono text-[11px]">
                                  {activeFileChange.patch.split('\n').map((line, lIdx) => {
                                    let lineClass = 'text-gray-400';
                                    if (line.startsWith('+') && !line.startsWith('+++')) {
                                      lineClass = 'text-green-400 bg-green-950/40 px-1 rounded-xs block';
                                    } else if (line.startsWith('-') && !line.startsWith('---')) {
                                      lineClass = 'text-rose-400 bg-rose-950/40 px-1 rounded-xs block';
                                    } else if (line.startsWith('@@')) {
                                      lineClass = 'text-cyan-400 font-semibold';
                                    }
                                    return (
                                      <div key={lIdx} className={lineClass}>
                                        {line}
                                      </div>
                                    );
                                  })}
                                </pre>
                              ) : (
                                <div className="text-gray-500 italic text-center py-4">
                                  Binary file or diff unavailable for this modification.
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-gray-400 italic">No file diff entries attached to this commit.</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
