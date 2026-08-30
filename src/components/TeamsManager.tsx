import React, { useState, useEffect } from 'react';
import { Team, Project, GitCommit, RepoFile } from '../types';
import {
  Users,
  Plus,
  Edit2,
  Trash2,
  GitBranch,
  FolderGit2,
  FileSpreadsheet,
  RefreshCw,
  Award,
  ExternalLink,
  ChevronRight,
  UserCheck,
  Code2,
  Download,
  GraduationCap,
  Phone,
  Mail,
  ShieldCheck,
  Building2,
  AlertCircle,
  Settings,
} from 'lucide-react';
import { downloadRepositoryZip } from '../utils/zipUtils';
import { GitHubConfigModal } from './GitHubConfigModal';

interface TeamsManagerProps {
  teams: Team[];
  projects: Project[];
  commits: GitCommit[];
  repositories?: Record<string, RepoFile[]>;
  onOpenAddTeamModal: () => void;
  onOpenEditTeamModal: (team: Team) => void;
  onDeleteTeam: (teamId: string) => void;
  onChangeAssignedProject: (teamId: string, newProjectId: string) => void;
  onOpenExcelImport: () => void;
  onCreateTeamRepo: (team: Team) => Promise<void>;
  onCreateAllPendingRepos: () => Promise<void>;
  onSyncTeamRepo: (team: Team) => Promise<void>;
  onNavigateToRepo?: (teamId: string) => void;
  syncingTeamId: string | null;
  creatingRepoTeamId: string | null;
  creatingAllRepos: boolean;
}

export const TeamsManager: React.FC<TeamsManagerProps> = ({
  teams,
  projects,
  commits,
  repositories = {},
  onOpenAddTeamModal,
  onOpenEditTeamModal,
  onDeleteTeam,
  onChangeAssignedProject,
  onOpenExcelImport,
  onCreateTeamRepo,
  onCreateAllPendingRepos,
  onSyncTeamRepo,
  onNavigateToRepo,
  syncingTeamId,
  creatingRepoTeamId,
  creatingAllRepos,
}) => {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isGitConfigModalOpen, setIsGitConfigModalOpen] = useState(false);
  const [gitStatus, setGitStatus] = useState<{
    configured: boolean;
    org: string;
    message: string;
    orgName?: string;
    user?: string;
  } | null>(null);

  const fetchGitStatus = () => {
    fetch('/api/github/status')
      .then((res) => res.json())
      .then((data) => setGitStatus(data))
      .catch(() => {});
  };

  useEffect(() => {
    fetchGitStatus();
  }, []);

  const pendingTeams = teams.filter((t) => !t.repoCreatedInGithub);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-[#E5E7EB]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-[#111827]">Student Teams & Repositories</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {teams.length} Teams Registered
            </span>
            {pendingTeams.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {pendingTeams.length} Pending Repo Creation
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Linked to GitHub organization <strong className="text-gray-800">{gitStatus?.org || 'KRMU-AI-CLUB-2026'}</strong>. Repositories are created on demand by administrators.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {pendingTeams.length > 0 && (
            <button
              type="button"
              id="btn-create-all-repos"
              disabled={creatingAllRepos}
              onClick={onCreateAllPendingRepos}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
              title="Create GitHub repositories for all teams that do not have one yet"
            >
              <FolderGit2 className={`w-3.5 h-3.5 ${creatingAllRepos ? 'animate-spin' : ''}`} />
              <span>{creatingAllRepos ? 'Creating Repos...' : `Create All Pending Repos (${pendingTeams.length})`}</span>
            </button>
          )}

          <button
            type="button"
            id="btn-import-teams-excel"
            onClick={onOpenExcelImport}
            className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-[#E5E7EB] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-green-600" />
            <span>Import Teams (Excel)</span>
          </button>

          <button
            type="button"
            id="btn-create-new-team"
            onClick={onOpenAddTeamModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Team</span>
          </button>
        </div>
      </div>

      {/* GitHub Backend Integration Info Banner */}
      <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <Building2 className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-blue-900">GitHub Organization: {gitStatus?.org || 'KRMU-AI-CLUB-2026'}</span>
              {gitStatus?.configured ? (
                <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-800 text-[10px] font-bold">
                  ✓ Token Verified ({gitStatus.user ? `@${gitStatus.user}` : 'Active'})
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  Token Required for Remote Creation
                </span>
              )}
            </div>
            <p className="text-blue-800 text-[11px] leading-relaxed">
              {gitStatus?.message ||
                'Personal Access Token is used to scaffold team repositories directly on GitHub.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsGitConfigModalOpen(true)}
          className="shrink-0 px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{gitStatus?.configured ? 'Configure GitHub Token' : 'Set Up GitHub PAT'}</span>
        </button>
      </div>

      {/* GitHub Config Modal */}
      <GitHubConfigModal
        isOpen={isGitConfigModalOpen}
        onClose={() => setIsGitConfigModalOpen(false)}
        onConfigUpdated={() => fetchGitStatus()}
      />

      {/* Teams Grid */}
      {teams.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
          <Users className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="text-sm font-bold text-gray-700">No Student Teams Configured</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Click "Create New Team" or "Import Teams (Excel)" to populate student team rosters, then create their GitHub repos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map((team) => {
            const assignedProject = projects.find((p) => p.id === team.assignedProjectId);
            const teamCommits = commits.filter((c) => c.teamId === team.id);
            const evaluatedCommits = teamCommits.filter((c) => c.evaluation);
            const avgScore =
              evaluatedCommits.length > 0
                ? evaluatedCommits.reduce((acc, c) => acc + (c.evaluation?.score || 0), 0) /
                  evaluatedCommits.length
                : null;
            const isSyncing = syncingTeamId === team.id;
            const isCreatingRepo = creatingRepoTeamId === team.id;
            const hasRepo = Boolean(team.repoCreatedInGithub);
            const teamFiles = repositories[team.id] || [];

            return (
              <div
                key={team.id}
                id={`team-card-${team.id}`}
                className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden hover:border-blue-300 transition-all flex flex-col justify-between shadow-xs"
              >
                {/* Team Card Header */}
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-[#111827] truncate">{team.name}</h3>
                        {team.members.length === 1 && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                            Solo
                          </span>
                        )}
                        {hasRepo ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-green-50 text-green-700 border border-green-200">
                            Repo Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                            Repo Pending
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[11px] font-mono text-blue-600 font-semibold bg-blue-50 px-1.5 py-0.5 rounded">
                          {team.id}
                        </span>
                        <span className="text-xs text-gray-400">
                          • {team.members.length} {team.members.length === 1 ? 'member' : 'members'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        id={`btn-edit-team-${team.id}`}
                        onClick={() => onOpenEditTeamModal(team)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Team & Members"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        id={`btn-delete-team-${team.id}`}
                        onClick={() => setDeleteConfirmId(team.id)}
                        className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete Team (Preserves GitHub Repo as [deleted])"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Assigned Project */}
                  <div className="space-y-1.5 p-3 rounded-lg bg-gray-50 border border-gray-200">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center justify-between">
                      <span>Assigned Project</span>
                      <span className="text-blue-600 font-semibold cursor-pointer">Change</span>
                    </label>
                    <select
                      id={`select-project-team-${team.id}`}
                      value={team.assignedProjectId}
                      onChange={(e) => onChangeAssignedProject(team.id, e.target.value)}
                      className="w-full text-xs font-semibold text-gray-900 bg-white border border-[#E5E7EB] rounded-md p-1.5 focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">-- No Project Assigned --</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} ({p.track})
                        </option>
                      ))}
                    </select>
                    {team.preferredFacultyMentor && (
                      <p className="text-[10px] text-gray-500 flex items-center gap-1 mt-1">
                        <GraduationCap className="w-3 h-3 text-purple-600" />
                        <span>Mentor: <strong>{team.preferredFacultyMentor}</strong></span>
                      </p>
                    )}
                  </div>

                  {/* Git Repository Info & Manual Creation Button */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-gray-500 text-[11px]">
                      <span className="flex items-center gap-1">
                        <FolderGit2 className="w-3.5 h-3.5 text-blue-600" /> GitHub Repository
                      </span>
                      <span className="font-mono text-gray-400">{team.gitBranch || 'main'}</span>
                    </div>
                    {hasRepo ? (
                      <div className="flex items-center gap-2">
                        <a
                          href={team.gitRepoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 font-mono text-[11px] text-blue-600 hover:text-blue-800 truncate bg-gray-50 p-2 rounded-lg border border-gray-200 hover:border-blue-200 transition-colors flex items-center justify-between"
                        >
                          <span className="truncate">{team.gitRepoUrl}</span>
                          <ExternalLink className="w-3 h-3 ml-1 text-gray-400 shrink-0" />
                        </a>
                      </div>
                    ) : (
                      <div className="pt-1">
                        <button
                          type="button"
                          id={`btn-create-repo-action-${team.id}`}
                          disabled={isCreatingRepo}
                          onClick={() => onCreateTeamRepo(team)}
                          className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-2xs disabled:opacity-60"
                        >
                          <Plus className={`w-3.5 h-3.5 text-emerald-600 ${isCreatingRepo ? 'animate-spin' : ''}`} />
                          <span>{isCreatingRepo ? 'Creating on GitHub...' : 'Create GitHub Repository'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Student Members List */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Members Roster ({team.members.length})
                    </label>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {team.members.map((member, mIdx) => (
                        <div
                          key={member.id || mIdx}
                          className="p-2 rounded-lg bg-gray-50 border border-gray-100 text-xs space-y-0.5"
                        >
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-gray-900 truncate">{member.name}</p>
                            {member.role && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-gray-600 border border-gray-200">
                                {member.role}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-gray-500 flex-wrap">
                            {member.rollNumber || member.studentId ? (
                              <span className="font-mono text-blue-700 bg-blue-50 px-1 rounded">
                                Roll: {member.rollNumber || member.studentId}
                              </span>
                            ) : null}
                            {member.course && <span>{member.course}</span>}
                            {member.section && <span>Sec {member.section}</span>}
                            {member.phone && <span>📞 {member.phone}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Team Card Footer Actions */}
                <div className="p-4 bg-gray-50/60 border-t border-[#E5E7EB] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div>
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Commits</span>
                        <span className="font-bold text-gray-800">{teamCommits.length}</span>
                      </div>

                      <div className="border-l border-gray-200 pl-3">
                        <span className="text-[10px] text-gray-400 uppercase font-semibold block">Avg Score</span>
                        <span className="font-bold text-green-600">
                          {avgScore !== null ? `${avgScore.toFixed(1)} / 5.0` : '—'}
                        </span>
                      </div>
                    </div>

                    {/* Download ZIP button */}
                    <button
                      type="button"
                      id={`btn-download-zip-${team.id}`}
                      onClick={() => downloadRepositoryZip(team, teamFiles)}
                      className="px-2.5 py-1.5 bg-white hover:bg-gray-100 text-gray-700 border border-[#E5E7EB] rounded-lg font-semibold text-xs flex items-center gap-1 transition-colors"
                      title="Download full repository as ZIP"
                    >
                      <Download className="w-3.5 h-3.5 text-gray-600" />
                      <span>Download .zip</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    {onNavigateToRepo && (
                      <button
                        type="button"
                        id={`btn-open-repo-${team.id}`}
                        onClick={() => onNavigateToRepo(team.id)}
                        className="flex-1 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                        title="Open student repository in Code Inspector"
                      >
                        <FolderGit2 className="w-3.5 h-3.5" />
                        <span>Inspect Repo</span>
                      </button>
                    )}

                    {hasRepo && (
                      <button
                        type="button"
                        id={`btn-sync-git-${team.id}`}
                        disabled={isSyncing}
                        onClick={() => onSyncTeamRepo(team)}
                        className="px-3 py-1.5 bg-white hover:bg-gray-100 text-gray-700 border border-[#E5E7EB] rounded-lg font-semibold text-xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
                        <span>{isSyncing ? 'Syncing...' : 'Sync Git'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Delete Confirmation Overlay */}
                {deleteConfirmId === team.id && (
                  <div className="p-4 bg-amber-50 border-t border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <span className="text-amber-900 font-bold block">Delete team {team.name}?</span>
                      <span className="text-amber-800 text-[11px]">
                        The GitHub repo will <strong>not</strong> be destroyed; it will be preserved and renamed with <code>[deleted]</code>.
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(null)}
                        className="px-2.5 py-1 text-gray-600 font-medium hover:bg-gray-200 rounded"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        id={`btn-confirm-delete-${team.id}`}
                        onClick={() => {
                          onDeleteTeam(team.id);
                          setDeleteConfirmId(null);
                        }}
                        className="px-3 py-1 bg-rose-600 text-white font-semibold rounded hover:bg-rose-700 shadow-xs"
                      >
                        Confirm Delete
                      </button>
                    </div>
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
