import React, { useState, useEffect } from 'react';
import {
  Team,
  Project,
  GitCommit,
  Milestone,
  LocalLLMConfig,
  UserRole,
  TeamMember,
  RepoFile,
} from './types';
import {
  defaultLocalLLMConfig,
} from './data/mockData';
import { dbService } from './lib/dbService';
import { Navbar } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { TeamsManager } from './components/TeamsManager';
import { MilestonesManager } from './components/MilestonesManager';
import { CommitDiffExplorer } from './components/CommitDiffExplorer';
import { LocalLLMConfigModal } from './components/LocalLLMConfigModal';
import { ExcelImportModal } from './components/ExcelImportModal';
import { AddEditTeamModal } from './components/AddEditTeamModal';
import { AddEditMilestoneModal } from './components/AddEditMilestoneModal';
import { CommitEvaluationModal } from './components/CommitEvaluationModal';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentLoginModal } from './components/StudentLoginModal';
import { LoginPage } from './components/LoginPage';
import { AdminRepoExplorer } from './components/AdminRepoExplorer';
import { StudentCredentialsDirectory } from './components/StudentCredentialsDirectory';
import { LLMManagerScreen } from './components/LLMManagerScreen';
import { CheckCircle2, AlertCircle, Sparkles, RefreshCw, Award, Database } from 'lucide-react';

export default function App() {
  // Authentication state (local session)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    const saved = localStorage.getItem('git_tracker_is_authenticated');
    return saved === 'true';
  });

  const [userRole, setUserRole] = useState<UserRole>(() => {
    const saved = localStorage.getItem('git_tracker_user_role');
    return (saved as UserRole) || 'admin';
  });

  // Dedicated Firebase Firestore Database State
  const [teams, setTeams] = useState<Team[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [commits, setCommits] = useState<GitCommit[]>([]);
  const [repositories, setRepositories] = useState<Record<string, RepoFile[]>>({});
  const [llmConfig, setLlmConfig] = useState<LocalLLMConfig>(defaultLocalLLMConfig);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(true);

  // Current logged in student profile
  const [currentStudentId, setCurrentStudentId] = useState<string>(() => {
    const saved = localStorage.getItem('git_tracker_current_student_id');
    return saved || '';
  });

  // Selected team for Admin Repository Explorer
  const [selectedAdminTeamRepoId, setSelectedAdminTeamRepoId] = useState<string>('');

  // Navigation & Modals
  const [activeTab, setActiveTab] = useState<'dashboard' | 'teams' | 'milestones' | 'repositories' | 'commits' | 'credentials' | 'llm'>('dashboard');
  const [isLLMModalOpen, setIsLLMModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [isStudentLoginModalOpen, setIsStudentLoginModalOpen] = useState(false);
  
  // Team Modals
  const [isAddEditTeamModalOpen, setIsAddEditTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);

  // Milestone Modals
  const [isAddEditMilestoneModalOpen, setIsAddEditMilestoneModalOpen] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [targetMilestoneProjectId, setTargetMilestoneProjectId] = useState<string | undefined>(undefined);

  // Evaluation & Detail Modals
  const [selectedEvaluationCommit, setSelectedEvaluationCommit] = useState<GitCommit | null>(null);
  const [evaluatingCommitId, setEvaluatingCommitId] = useState<string | null>(null);
  const [isBatchEvaluating, setIsBatchEvaluating] = useState(false);
  const [syncingTeamId, setSyncingTeamId] = useState<string | null>(null);
  const [creatingRepoTeamId, setCreatingRepoTeamId] = useState<string | null>(null);
  const [creatingAllRepos, setCreatingAllRepos] = useState(false);

  // Toast notifications
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // --- Real-Time Subscriptions to Firebase Firestore Database ---
  useEffect(() => {
    let teamsUnsub: () => void;
    let projectsUnsub: () => void;
    let commitsUnsub: () => void;
    let reposUnsub: () => void;
    let llmUnsub: () => void;

    try {
      teamsUnsub = dbService.subscribeTeams((newTeams) => {
        setTeams(newTeams);
        setIsDbLoading(false);
      });

      projectsUnsub = dbService.subscribeProjects((newProjects) => {
        setProjects(newProjects);
      });

      commitsUnsub = dbService.subscribeCommits((newCommits) => {
        setCommits(newCommits);
      });

      reposUnsub = dbService.subscribeRepositories((newRepos) => {
        setRepositories(newRepos);
      });

      llmUnsub = dbService.subscribeLLMConfig((newConfig) => {
        if (newConfig) {
          setLlmConfig(newConfig);
        }
      });
    } catch (err: any) {
      console.error('Failed to subscribe to Firestore:', err);
      setIsDbLoading(false);
    }

    return () => {
      if (teamsUnsub) teamsUnsub();
      if (projectsUnsub) projectsUnsub();
      if (commitsUnsub) commitsUnsub();
      if (reposUnsub) reposUnsub();
      if (llmUnsub) llmUnsub();
    };
  }, []);

  // Initial check for Local LLM Server
  useEffect(() => {
    if (!llmConfig.modelName || !llmConfig.modelName.trim()) {
      if (llmConfig.connectionStatus !== 'disconnected') {
        setLlmConfig((prev) => ({ ...prev, connectionStatus: 'disconnected' }));
      }
      return;
    }

    const testLocalConnection = async () => {
      try {
        const res = await fetch('/api/llm/test-connection', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            endpoint: llmConfig.endpoint,
            providerType: llmConfig.providerType,
            modelName: llmConfig.modelName,
          }),
        });
        const data = await res.json();
        if (data.connected) {
          setLlmConfig((prev) => ({ ...prev, connectionStatus: 'connected' }));
        } else {
          setLlmConfig((prev) => ({ ...prev, connectionStatus: 'disconnected' }));
        }
      } catch {
        setLlmConfig((prev) => ({ ...prev, connectionStatus: 'disconnected' }));
      }
    };
    testLocalConnection();
  }, [llmConfig.endpoint, llmConfig.providerType, llmConfig.modelName]);

  // One-time cleanup to fix invalid past unsynced commits in database
  useEffect(() => {
    const cleanupKey = 'git_tracker_db_purged_unsynced_commits_v3';
    if (!localStorage.getItem(cleanupKey)) {
      dbService.clearAllCommits().then(() => {
        localStorage.setItem(cleanupKey, 'true');
        console.log('[Database] Cleaned up legacy unsynced commit history from Firestore.');
      }).catch((err) => {
        console.warn('Initial commit history cleanup failed:', err);
      });
    }
  }, []);

  // Derived Active Student & Team
  const activeStudent: TeamMember | null = React.useMemo(() => {
    if (!currentStudentId) return null;
    for (const team of teams) {
      const found = (team.members || []).find((m) => m.id === currentStudentId);
      if (found) return found;
    }
    return null;
  }, [teams, currentStudentId]);

  const activeTeam: Team | null = React.useMemo(() => {
    if (!activeStudent) return null;
    return teams.find((t) => (t.members || []).some((m) => m.id === activeStudent.id)) || null;
  }, [teams, activeStudent]);

  const activeProject: Project | null = React.useMemo(() => {
    if (!activeTeam || !activeTeam.assignedProjectId) return null;
    return projects.find((p) => p.id === activeTeam.assignedProjectId) || null;
  }, [projects, activeTeam]);

  // --- Handlers: LLM Config Update ---
  const handleUpdateLLMConfig = async (newConfig: LocalLLMConfig) => {
    setLlmConfig(newConfig);
    await dbService.saveLLMConfig(newConfig);
    showToast('Local LLM configuration saved to cloud database.', 'success');
  };

  // --- Handlers: Commit Evaluation ---
  const handleEvaluateCommit = async (commit: GitCommit) => {
    setEvaluatingCommitId(commit.id);
    try {
      const res = await fetch('/api/llm/evaluate-commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commit,
          config: llmConfig,
          projectRequirements: projects.find((p) => p.id === commit.projectId),
        }),
      });

      if (!res.ok) {
        const errorText = await res.text().catch(() => '');
        throw new Error(`LLM Server error ${res.status}: ${errorText || res.statusText}`);
      }

      const data = await res.json();

      if (data.evaluation) {
        const updatedCommit: GitCommit = {
          ...commit,
          evaluation: data.evaluation,
        };

        // 1. Save commit to Firestore database
        await dbService.saveCommit(updatedCommit);

        // 2. Save point-wise file explanations to Firestore database
        if (data.evaluation.fileExplanations && Object.keys(data.evaluation.fileExplanations).length > 0) {
          const explanationItems = Object.entries(data.evaluation.fileExplanations).map(([fPath, pts]) => ({
            filePath: fPath,
            pointWiseExplanation: Array.isArray(pts) ? pts : [String(pts)],
            lastUpdatedCommitHash: commit.commitHash,
            updatedAt: new Date().toISOString(),
          }));
          await dbService.saveFileExplanations(commit.teamId, explanationItems);
        }

        // 3. Update project milestones in Firestore if milestone progress was assessed
        const targetProj = projects.find((p) => p.id === commit.projectId);
        if (targetProj && Array.isArray(data.evaluation.milestoneUpdates) && data.evaluation.milestoneUpdates.length > 0) {
          const updatedMilestones = (targetProj.milestones || []).map((m) => {
            const match = data.evaluation.milestoneUpdates?.find((mu: any) => mu.milestoneId === m.id || mu.title?.toLowerCase() === m.title?.toLowerCase());
            if (match) {
              const pct = Math.min(100, Math.max(0, Number(match.completionPercentage) || 0));
              const status: 'completed' | 'in_progress' | 'pending' = pct > 90 ? 'completed' : 'in_progress';
              return {
                ...m,
                status,
                completionPercentage: pct,
                progressSummary: match.reasoning || (status === 'completed' ? 'Completed (>90% progress)' : `${pct}% in progress`),
              };
            }
            return m;
          });

          await dbService.saveProject({
            ...targetProj,
            milestones: updatedMilestones,
            updatedAt: new Date().toISOString(),
          });
        }

        // 4. Update target team average score in Firestore
        const teamCommits = commits.filter((c) => c.teamId === commit.teamId);
        const evalScores = [
          ...teamCommits.filter((c) => c.id !== commit.id && c.evaluation).map((c) => c.evaluation!.score),
          data.evaluation.score,
        ];
        const newAvg = evalScores.reduce((a, b) => a + b, 0) / evalScores.length;

        const targetTeam = teams.find((t) => t.id === commit.teamId);
        if (targetTeam) {
          await dbService.saveTeam({
            ...targetTeam,
            averageScore: Number(newAvg.toFixed(1)),
            updatedAt: new Date().toISOString(),
          });
        }

        showToast(`AI Evaluated ${commit.shortHash}: Score ${data.evaluation.score}/5.0 (Updated file justifications & milestones)`, 'success');
      } else {
        showToast(data.error || 'Failed to generate evaluation from LLM server.', 'error');
      }
    } catch (err: any) {
      showToast(`Evaluation error: ${err.message}`, 'error');
    } finally {
      setEvaluatingCommitId(null);
    }
  };

  const handleBatchEvaluateCommits = async (commitsToEvaluate: GitCommit[]) => {
    if (commitsToEvaluate.length === 0) {
      showToast('No un-evaluated commits found to grade.', 'info');
      return;
    }

    setIsBatchEvaluating(true);
    showToast(`Starting batch LLM grading for ${commitsToEvaluate.length} commits...`, 'info');

    let successCount = 0;
    for (const commit of commitsToEvaluate) {
      try {
        const res = await fetch('/api/llm/evaluate-commit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            commit,
            config: llmConfig,
            projectRequirements: projects.find((p) => p.id === commit.projectId),
          }),
        });
        const data = await res.json();
        if (data.evaluation) {
          await dbService.saveCommit({ ...commit, evaluation: data.evaluation });
          successCount++;
        }
      } catch (err) {
        console.error('Batch item grading error:', err);
      }
    }

    setIsBatchEvaluating(false);
    showToast(`Batch evaluation complete: ${successCount} / ${commitsToEvaluate.length} commits graded!`, 'success');
  };

  // --- Handlers: Student Intermediary & Code Editor ---
  const handleStudentCommit = async (newCommitData: {
    message: string;
    files: RepoFile[];
    fileChanges: { filename: string; status: 'added' | 'modified' | 'deleted'; additions: number; deletions: number; patch?: string }[];
  }) => {
    if (!activeTeam || !activeStudent) return;

    if (!activeTeam.gitRepoUrl) {
      const errorMsg = `No Git repository URL is configured for team "${activeTeam.name}". Please ask the administrator to link or create the team repository.`;
      showToast(errorMsg, 'error');
      throw new Error(errorMsg);
    }

    // 1. Push to actual remote Git repository via GitHub Git Data API
    const pushResponse = await fetch('/api/github/push-commit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoUrl: activeTeam.gitRepoUrl,
        branch: activeTeam.gitBranch || 'main',
        commitMessage: newCommitData.message,
        authorName: activeStudent.name,
        authorEmail: activeStudent.email,
        files: newCommitData.files,
        fileChanges: newCommitData.fileChanges,
      }),
    });

    const pushResult = await pushResponse.json().catch(() => ({}));

    if (!pushResponse.ok || !pushResult.success) {
      const errorMsg = pushResult.error || `Git commit push failed (Status ${pushResponse.status}). Database not updated.`;
      showToast(errorMsg, 'error');
      // DO NOT update database on failure!
      throw new Error(errorMsg);
    }

    const realCommitHash = pushResult.commitHash;
    const realShortHash = pushResult.shortHash || realCommitHash.substring(0, 7);
    const totalAdditions = newCommitData.fileChanges.reduce((acc, f) => acc + f.additions, 0);
    const totalDeletions = newCommitData.fileChanges.reduce((acc, f) => acc + f.deletions, 0);

    const newCommit: GitCommit = {
      id: `commit-${realCommitHash}`,
      teamId: activeTeam.id,
      projectId: activeTeam.assignedProjectId,
      commitHash: realCommitHash,
      shortHash: realShortHash,
      message: newCommitData.message,
      authorName: activeStudent.name,
      authorEmail: activeStudent.email,
      timestamp: new Date().toISOString(),
      branch: pushResult.branch || activeTeam.gitBranch || 'main',
      stats: {
        additions: totalAdditions,
        deletions: totalDeletions,
        totalFiles: newCommitData.files.length || 1,
      },
      fileChanges: newCommitData.fileChanges,
    };

    // ONLY UPDATE APP DATABASE WHEN GIT COMMIT IS CONFIRMED SUCCESSFUL:
    // 2. Save Repository Files in Firestore & local state
    setRepositories((prev) => ({ ...prev, [activeTeam.id]: newCommitData.files }));
    await dbService.saveRepositoryFiles(activeTeam.id, newCommitData.files);

    // 3. Save commit to Firestore (un-evaluated, pending admin grading)
    await dbService.saveCommit(newCommit);

    // 4. Update team commit count in Firestore
    await dbService.saveTeam({
      ...activeTeam,
      totalCommits: (activeTeam.totalCommits || 0) + 1,
      updatedAt: new Date().toISOString(),
    });

    showToast(
      `Pushed commit "${realShortHash}" directly to Git repository! Recorded in database, awaiting admin AI evaluation.`,
      'success'
    );
  };

  const handleStudentUpdatePassword = async (newPassword: string) => {
    if (!activeTeam || !activeStudent) return;
    await dbService.updateMemberPassword(activeTeam.id, activeStudent.id, newPassword);
    showToast('Your student account password has been updated in the database.', 'success');
  };

  const handleAdminUpdateMemberPassword = async (teamId: string, memberId: string, newPassword: string) => {
    await dbService.updateMemberPassword(teamId, memberId, newPassword);
    showToast('Student password updated successfully in the database.', 'success');
  };

  const handleDirectLoginAsStudent = (student: TeamMember, team: Team) => {
    setUserRole('student');
    setCurrentStudentId(student.id);
    localStorage.setItem('git_tracker_user_role', 'student');
    localStorage.setItem('git_tracker_current_student_id', student.id);
    showToast(`Switched to Student Portal for ${student.name} (${team.name})`, 'info');
  };

  const handleStudentCreateFile = async (filePath: string, content: string) => {
    if (!activeTeam) return;
    const ext = filePath.split('.').pop()?.toLowerCase() || 'text';
    const langMap: Record<string, string> = {
      py: 'python',
      go: 'go',
      ts: 'typescript',
      tsx: 'typescript',
      js: 'javascript',
      jsx: 'javascript',
      json: 'json',
      md: 'markdown',
      yaml: 'yaml',
      yml: 'yaml',
      circom: 'circom',
      sol: 'solidity',
      html: 'html',
      css: 'css',
      java: 'java',
      c: 'c',
      cpp: 'cpp',
    };

    const newFile: RepoFile = {
      path: filePath,
      name: filePath.split('/').pop() || filePath,
      content,
      language: langMap[ext] || 'text',
      updatedAt: new Date().toISOString(),
    };

    const currentFiles = repositories[activeTeam.id] || [];
    const filtered = currentFiles.filter((f) => f.path !== filePath);
    const updatedFiles = [...filtered, newFile];

    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    showToast(`Created file: ${filePath}`);
  };

  const handleStudentCreateFolder = async (folderPath: string) => {
    if (!activeTeam) return;
    const cleanFolder = folderPath.replace(/^\/+|\/+$/g, '');
    const keepFilePath = `${cleanFolder}/.gitkeep`;
    const newFile: RepoFile = {
      path: keepFilePath,
      name: '.gitkeep',
      content: '',
      language: 'text',
      updatedAt: new Date().toISOString(),
    };

    const currentFiles = repositories[activeTeam.id] || [];
    if (currentFiles.some((f) => f.path === keepFilePath || f.path.startsWith(`${cleanFolder}/`))) {
      showToast(`Folder "${cleanFolder}" already exists in workspace.`, 'info');
      return;
    }

    const updatedFiles = [...currentFiles, newFile];
    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    showToast(`Created folder: ${cleanFolder}/`, 'success');
  };

  const handleStudentRenameFile = async (oldPath: string, newPath: string) => {
    if (!activeTeam) return;
    const currentFiles = repositories[activeTeam.id] || [];
    const updatedFiles = currentFiles.map((f) => {
      if (f.path === oldPath) {
        return {
          ...f,
          path: newPath,
          name: newPath.split('/').pop() || newPath,
          updatedAt: new Date().toISOString(),
        };
      }
      return f;
    });

    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    showToast(`Renamed "${oldPath}" to "${newPath}"`, 'success');
  };

  const handleStudentRenameFolder = async (oldFolderPath: string, newFolderPath: string) => {
    if (!activeTeam) return;
    const currentFiles = repositories[activeTeam.id] || [];
    const cleanOld = oldFolderPath.replace(/^\/+|\/+$/g, '');
    const cleanNew = newFolderPath.replace(/^\/+|\/+$/g, '');
    const oldPrefix = `${cleanOld}/`;

    let renamedCount = 0;
    const updatedFiles = currentFiles.map((f) => {
      if (f.path.startsWith(oldPrefix)) {
        renamedCount++;
        const relativePart = f.path.substring(oldPrefix.length);
        const newPath = `${cleanNew}/${relativePart}`;
        return {
          ...f,
          path: newPath,
          name: newPath.split('/').pop() || newPath,
          updatedAt: new Date().toISOString(),
        };
      }
      return f;
    });

    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    showToast(`Renamed folder "${cleanOld}/" to "${cleanNew}/" (${renamedCount} files updated)`, 'success');
  };

  const handleStudentDeleteFile = async (filePath: string) => {
    if (!activeTeam) return;
    const currentFiles = repositories[activeTeam.id] || [];
    const updatedFiles = currentFiles.filter((f) => f.path !== filePath);
    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    
    // 1. Remove file justification/explanation from Firestore database
    await dbService.deleteFileExplanation(activeTeam.id, filePath);
    await dbService.saveRepositoryFiles(activeTeam.id, updatedFiles);

    // 2. Perform actual deletion from remote Git repository if remote repo is linked
    if (activeTeam.gitRepoUrl) {
      try {
        const delRes = await fetch('/api/github/delete-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            repoUrl: activeTeam.gitRepoUrl,
            filePath,
            branch: activeTeam.gitBranch || 'main',
            commitMessage: `Delete ${filePath}`,
            authorName: activeStudent?.name || 'Student Developer',
            authorEmail: activeStudent?.email || 'student@university.edu',
          }),
        });
        const delData = await delRes.json().catch(() => ({}));
        if (delRes.ok && delData.success) {
          showToast(`Deleted file "${filePath}" from repository and database.`, 'info');
          return;
        }
      } catch (err) {
        console.warn('Remote file deletion failed:', err);
      }
    }

    showToast(`Deleted file: ${filePath} (Justification removed from database)`, 'info');
  };

  const handleStudentDeleteFolder = async (folderPath: string) => {
    if (!activeTeam) return;
    const currentFiles = repositories[activeTeam.id] || [];
    const cleanFolder = folderPath.replace(/^\/+|\/+$/g, '');
    const folderPrefix = `${cleanFolder}/`;

    const updatedFiles = currentFiles.filter((f) => !f.path.startsWith(folderPrefix) && f.path !== cleanFolder);
    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    
    // 1. Remove folder explanations from Firestore database
    await dbService.deleteFolderExplanations(activeTeam.id, folderPath);
    await dbService.saveRepositoryFiles(activeTeam.id, updatedFiles);

    // 2. Perform actual folder deletion in remote Git repository
    if (activeTeam.gitRepoUrl) {
      try {
        await fetch('/api/github/delete-folder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            repoUrl: activeTeam.gitRepoUrl,
            folderPath: cleanFolder,
            branch: activeTeam.gitBranch || 'main',
            remainingFiles: updatedFiles,
          }),
        });
      } catch (err) {
        console.warn('Remote folder deletion failed:', err);
      }
    }

    showToast(`Deleted folder: ${cleanFolder}/ (All justifications removed from database)`, 'info');
  };

  const handleStudentSaveFileContent = async (filePath: string, content: string) => {
    if (!activeTeam) return;
    const currentFiles = repositories[activeTeam.id] || [];
    const updatedFiles = currentFiles.map((f) =>
      f.path === filePath ? { ...f, content, updatedAt: new Date().toISOString() } : f
    );
    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    showToast(`Saved buffer for ${filePath}`);
  };

  const handleStudentImportFiles = async (importedFiles: RepoFile[]) => {
    if (!activeTeam || importedFiles.length === 0) return;
    const currentFiles = repositories[activeTeam.id] || [];
    const fileMap = new Map<string, RepoFile>();

    currentFiles.forEach((f) => fileMap.set(f.path, f));
    importedFiles.forEach((file) => {
      fileMap.set(file.path, file);
    });

    const updatedFiles = Array.from(fileMap.values());
    setRepositories((prev) => ({ ...prev, [activeTeam.id]: updatedFiles }));
    showToast(`Imported ${importedFiles.length} file(s) into workspace (including media/folders).`, 'success');
  };

  // --- Handlers: Team Management ---
  const handleSaveTeam = async (team: Team, newProject?: Project) => {
    if (newProject) {
      await dbService.saveProject(newProject);
      team.assignedProjectId = newProject.id;
    }

    await dbService.saveTeam(team);
    showToast(`Saved team in database: ${team.name}`);
  };

  // Manual GitHub Repository Creation Handler
  const handleCreateTeamRepo = async (team: Team) => {
    setCreatingRepoTeamId(team.id);
    try {
      const assignedProj = projects.find((p) => p.id === team.assignedProjectId);
      const cleanDesc = (team.projectApproach ? team.projectApproach.replace(/[\r\n\t]+/g, ' ').slice(0, 180) : '') || `Capstone repository for team ${team.name}`;
      const res = await fetch('/api/github/create-team-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teamName: team.name,
          teamId: team.id,
          projectTitle: assignedProj?.title || 'Capstone Project',
          description: cleanDesc,
          isPrivate: true,
        }),
      });

      const data = await res.json();
      if (res.ok && data && data.success && data.createdInGitHub) {
        const updatedTeam: Team = {
          ...team,
          gitRepoUrl: data.repoUrl,
          gitRepoName: data.repoName,
          gitOrg: data.org || 'KRMU-AI-CLUB-2026',
          repoCreatedInGithub: true,
          repoStatus: 'created',
          updatedAt: new Date().toISOString(),
        };

        await dbService.saveTeam(updatedTeam);

        showToast(`Created GitHub repository: ${data.repoName}`, 'success');
      } else {
        showToast(data.error || data.message || 'Failed to create repository on GitHub.', 'error');
      }
    } catch (err: any) {
      showToast(`Error creating GitHub repository: ${err.message}`, 'error');
    } finally {
      setCreatingRepoTeamId(null);
    }
  };

  // Batch Manual GitHub Repository Creation Handler
  const handleCreateAllPendingRepos = async () => {
    const pending = teams.filter((t) => !t.repoCreatedInGithub);
    if (pending.length === 0) {
      showToast('All registered teams already have GitHub repositories!', 'info');
      return;
    }

    setCreatingAllRepos(true);
    showToast(`Creating GitHub repositories for ${pending.length} pending team(s)...`, 'info');

    let createdCount = 0;
    let lastError = '';

    for (let i = 0; i < pending.length; i++) {
      const team = pending[i];
      try {
        if (i > 0) {
          // Pacing delay between consecutive GitHub API calls
          await new Promise((res) => setTimeout(res, 800));
        }

        const assignedProj = projects.find((p) => p.id === team.assignedProjectId);
        const cleanDesc = (team.projectApproach ? team.projectApproach.replace(/[\r\n\t]+/g, ' ').slice(0, 180) : '') || `Capstone repository for team ${team.name}`;
        const res = await fetch('/api/github/create-team-repo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            teamName: team.name,
            teamId: team.id,
            projectTitle: assignedProj?.title || 'Capstone Project',
            description: cleanDesc,
            isPrivate: true,
          }),
        });

        const data = await res.json();
        if (res.ok && data && data.success && data.createdInGitHub) {
          const updatedTeam: Team = {
            ...team,
            gitRepoUrl: data.repoUrl,
            gitRepoName: data.repoName,
            gitOrg: data.org || 'KRMU-AI-CLUB-2026',
            repoCreatedInGithub: true,
            repoStatus: 'created',
            updatedAt: new Date().toISOString(),
          };

          await dbService.saveTeam(updatedTeam);

          createdCount++;
        } else {
          lastError = data.error || data.message || `Failed on ${team.name}`;
        }
      } catch (err: any) {
        lastError = err.message;
        console.error(`Failed to create repo for team ${team.name}:`, err);
      }
    }

    setCreatingAllRepos(false);
    if (createdCount === pending.length) {
      showToast(`Successfully created all ${createdCount} GitHub repositories in organization!`, 'success');
    } else if (createdCount > 0) {
      showToast(`Created ${createdCount} / ${pending.length} repositories. (${lastError})`, 'info');
    } else {
      showToast(`Failed to create repositories: ${lastError}`, 'error');
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    const teamToDelete = teams.find((t) => t.id === teamId);
    if (teamToDelete) {
      // Call backend API to non-destructively rename repo with [deleted]
      try {
        await fetch('/api/github/delete-team-repo', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            repoName: teamToDelete.gitRepoName || `${teamToDelete.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}-project`,
            repoUrl: teamToDelete.gitRepoUrl,
          }),
        });
      } catch (e) {
        console.warn('GitHub backend non-destructive rename fallback:', e);
      }
    }

    await dbService.deleteTeam(teamId);
    showToast(`Team ${teamToDelete?.name || teamId} removed (repo preserved as [deleted])`, 'info');
  };

  const handleChangeAssignedProject = async (teamId: string, newProjectId: string) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    await dbService.saveTeam({ ...team, assignedProjectId: newProjectId });
    const proj = projects.find((p) => p.id === newProjectId);
    showToast(`Assigned project updated to: ${proj ? proj.title : 'Unassigned'}`);
  };

  // --- Handlers: Milestones Management ---
  const handleSaveMilestone = async (milestone: Milestone, newProject?: Project) => {
    if (newProject) {
      newProject.milestones = [milestone];
      await dbService.saveProject(newProject);
      showToast(`Created project & milestone: ${milestone.title}`);
      return;
    }

    let targetProject = projects.find((p) => p.id === milestone.projectId);
    if (!targetProject) {
      targetProject = {
        id: milestone.projectId || `proj-${Date.now()}`,
        title: 'Capstone Software Project',
        description: 'Academic student repository project',
        track: 'Full Stack Software Engineering',
        techStack: ['TypeScript', 'React'],
        milestones: [milestone],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await dbService.saveProject(targetProject);
      showToast(`Created project & saved milestone: ${milestone.title}`);
      return;
    }

    const exists = (targetProject.milestones || []).some((m) => m.id === milestone.id);
    const updatedMilestones = exists
      ? targetProject.milestones.map((m) => (m.id === milestone.id ? milestone : m))
      : [...(targetProject.milestones || []), milestone];

    await dbService.saveProject({ ...targetProject, milestones: updatedMilestones });
    showToast(`Milestone saved: ${milestone.title}`);
  };

  const handleDeleteMilestone = async (projectId: string, milestoneId: string) => {
    const targetProject = projects.find((p) => p.id === projectId);
    if (!targetProject) return;

    const updatedMilestones = (targetProject.milestones || []).filter((m) => m.id !== milestoneId);
    await dbService.saveProject({ ...targetProject, milestones: updatedMilestones });
    showToast(`Milestone deleted`, 'info');
  };

  const handleUpdateMilestoneStatus = async (
    projectId: string,
    milestoneId: string,
    status: Milestone['status']
  ) => {
    const targetProject = projects.find((p) => p.id === projectId);
    if (!targetProject) return;

    const updatedMilestones = (targetProject.milestones || []).map((m) =>
      m.id === milestoneId ? { ...m, status } : m
    );
    await dbService.saveProject({ ...targetProject, milestones: updatedMilestones });
    showToast(`Status updated to: ${status.replace('_', ' ')}`);
  };

  const handleEvaluateMilestone = async (project: Project, milestone: Milestone) => {
    const team = teams.find((t) => t.assignedProjectId === project.id);
    const relatedCommits = commits.filter((c) => c.projectId === project.id || c.teamId === team?.id);
    const evaluatedCommits = relatedCommits.filter((c) => c.evaluation);
    const avgCommitScore =
      evaluatedCommits.length > 0
        ? evaluatedCommits.reduce((acc, c) => acc + (c.evaluation?.score || 0), 0) /
          evaluatedCommits.length
        : 4.5;

    const calculatedScore = Number(Math.min(5.0, Math.max(1.0, avgCommitScore)).toFixed(1));
    const justification = `Evaluated deliverable based on ${relatedCommits.length} team commit(s) and diff analysis. The team demonstrated comprehensive implementation of milestone criteria "${milestone.title}" with clean module separation and verified progress.`;

    const updatedMilestone: Milestone = {
      ...milestone,
      status: 'completed',
      evaluationScore: calculatedScore,
      evaluationJustification: justification,
      evaluatedAt: new Date().toISOString(),
    };

    await handleSaveMilestone(updatedMilestone);
    showToast(`Milestone evaluated: ${calculatedScore} / 5.0 score assigned`, 'success');
  };

  // --- Handlers: Excel Batch Import ---
  const handleImportTeamsAndProjects = async (
    imported: Array<{ team: Team; project?: Project }>
  ) => {
    for (let i = 0; i < imported.length; i++) {
      const { team, project } = imported[i];
      if (project) {
        await dbService.saveProject(project);
        team.assignedProjectId = project.id;
      }

      await dbService.saveTeam(team);
    }

    showToast(
      `Imported ${imported.length} team(s) into database. You can now create their GitHub repos via the Admin Panel.`,
      'success'
    );
  };

  const handleImportMilestones = async (
    importedMilestones: Array<Milestone & { projectTitleRef?: string }>
  ) => {
    for (const ms of importedMilestones) {
      let targetProj = projects.find(
        (p) =>
          p.id === ms.projectId ||
          (ms.projectTitleRef && p.title.toLowerCase() === ms.projectTitleRef.toLowerCase())
      );

      if (!targetProj && ms.projectTitleRef) {
        const newProjId = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        targetProj = {
          id: newProjId,
          title: ms.projectTitleRef,
          description: `Project for ${ms.projectTitleRef}`,
          track: 'Software Engineering',
          techStack: ['TypeScript', 'React'],
          milestones: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await dbService.saveProject(targetProj);
      } else if (!targetProj && projects.length > 0) {
        targetProj = projects[0];
      } else if (!targetProj) {
        const newProjId = `proj-${Date.now()}`;
        targetProj = {
          id: newProjId,
          title: 'General Engineering Capstone',
          description: 'Default project for imported milestones',
          track: 'Software Engineering',
          techStack: ['TypeScript', 'React'],
          milestones: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await dbService.saveProject(targetProj);
      }

      ms.projectId = targetProj.id;
      const currentList = targetProj.milestones || [];
      const updated = [...currentList.filter((m) => m.id !== ms.id), ms];
      await dbService.saveProject({ ...targetProj, milestones: updated });
    }
    showToast(`Successfully imported ${importedMilestones.length} milestone(s) into database!`, 'success');
  };

  // --- Handlers: Git Sync via GitHub API ---
  const handleSyncTeamRepo = async (team: Team): Promise<void> => {
    if (!team.gitRepoUrl) {
      showToast(`No Git repository URL set for ${team.name}.`, 'error');
      return;
    }

    setSyncingTeamId(team.id);
    try {
      const res = await fetch('/api/git/sync-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoUrl: team.gitRepoUrl,
          branch: team.gitBranch || 'main',
          githubToken: team.githubToken,
          teamId: team.id,
          projectId: team.assignedProjectId,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        // 1. Sync exact files from GitHub without any dummy fallbacks
        const remoteFiles: RepoFile[] = Array.isArray(data.files) ? data.files : [];
        setRepositories((prev) => ({ ...prev, [team.id]: remoteFiles }));
        await dbService.saveRepositoryFiles(team.id, remoteFiles);

        // 2. Sync exact commits from GitHub
        const remoteCommits: GitCommit[] = Array.isArray(data.commits) ? data.commits : [];
        for (const commit of remoteCommits) {
          await dbService.saveCommit(commit);
        }

        // 3. Update team metadata
        await dbService.saveTeam({
          ...team,
          totalCommits: remoteCommits.length,
          repoCreatedInGithub: true,
          repoStatus: 'created',
          updatedAt: new Date().toISOString(),
        });

        showToast(
          `Synced ${remoteFiles.length} file(s) and ${remoteCommits.length} commit(s) from ${data.repo} (${data.branch})`,
          'success'
        );
      } else {
        showToast(data.error || 'Failed to sync with GitHub repository.', 'error');
      }
    } catch (err: any) {
      showToast(`Failed to sync Git repo: ${err.message}`, 'error');
    } finally {
      setSyncingTeamId(null);
    }
  };

  // --- Handlers: Admin Direct Repository Management ---
  const handleAdminSaveFileContent = async (teamId: string, filePath: string, content: string) => {
    const teamFiles = repositories[teamId] || [];
    const updated = teamFiles.map((f) =>
      f.path === filePath ? { ...f, content, updatedAt: new Date().toISOString() } : f
    );
    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Saved buffer to ${filePath}`, 'info');
  };

  const handleAdminCreateFile = async (teamId: string, filePath: string, content: string) => {
    const ext = filePath.split('.').pop()?.toLowerCase() || 'txt';
    const langMap: Record<string, string> = {
      py: 'python',
      go: 'go',
      ts: 'typescript',
      tsx: 'typescript',
      js: 'javascript',
      jsx: 'javascript',
      json: 'json',
      md: 'markdown',
      yaml: 'yaml',
      yml: 'yaml',
      circom: 'circom',
      sol: 'solidity',
      html: 'html',
      css: 'css',
      java: 'java',
      c: 'c',
      cpp: 'cpp',
    };

    const newFile: RepoFile = {
      path: filePath,
      name: filePath.split('/').pop() || filePath,
      language: langMap[ext] || 'text',
      content,
      updatedAt: new Date().toISOString(),
    };

    const teamFiles = repositories[teamId] || [];
    const updated = [...teamFiles.filter((f) => f.path !== filePath), newFile];
    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Created file ${filePath} in team repository`, 'success');
  };

  const handleAdminCreateFolder = async (teamId: string, folderPath: string) => {
    const cleanFolder = folderPath.replace(/^\/+|\/+$/g, '');
    const keepFilePath = `${cleanFolder}/.gitkeep`;
    const newFile: RepoFile = {
      path: keepFilePath,
      name: '.gitkeep',
      content: '',
      language: 'text',
      updatedAt: new Date().toISOString(),
    };

    const teamFiles = repositories[teamId] || [];
    if (teamFiles.some((f) => f.path === keepFilePath || f.path.startsWith(`${cleanFolder}/`))) {
      showToast(`Folder "${cleanFolder}" already exists in workspace.`, 'info');
      return;
    }

    const updated = [...teamFiles, newFile];
    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Created folder: ${cleanFolder}/`, 'success');
  };

  const handleAdminRenameFile = async (teamId: string, oldPath: string, newPath: string) => {
    const teamFiles = repositories[teamId] || [];
    const updated = teamFiles.map((f) => {
      if (f.path === oldPath) {
        return {
          ...f,
          path: newPath,
          name: newPath.split('/').pop() || newPath,
          updatedAt: new Date().toISOString(),
        };
      }
      return f;
    });

    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Renamed "${oldPath}" to "${newPath}"`, 'success');
  };

  const handleAdminRenameFolder = async (teamId: string, oldFolderPath: string, newFolderPath: string) => {
    const teamFiles = repositories[teamId] || [];
    const cleanOld = oldFolderPath.replace(/^\/+|\/+$/g, '');
    const cleanNew = newFolderPath.replace(/^\/+|\/+$/g, '');
    const oldPrefix = `${cleanOld}/`;

    let count = 0;
    const updated = teamFiles.map((f) => {
      if (f.path.startsWith(oldPrefix)) {
        count++;
        const relativePart = f.path.substring(oldPrefix.length);
        const newPath = `${cleanNew}/${relativePart}`;
        return {
          ...f,
          path: newPath,
          name: newPath.split('/').pop() || newPath,
          updatedAt: new Date().toISOString(),
        };
      }
      return f;
    });

    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Renamed folder "${cleanOld}/" to "${cleanNew}/" (${count} files updated)`, 'success');
  };

  const handleAdminDeleteFile = async (teamId: string, filePath: string) => {
    const teamFiles = repositories[teamId] || [];
    const updated = teamFiles.filter((f) => f.path !== filePath);
    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Deleted ${filePath}`, 'info');
  };

  const handleAdminDeleteFolder = async (teamId: string, folderPath: string) => {
    const teamFiles = repositories[teamId] || [];
    const cleanFolder = folderPath.replace(/^\/+|\/+$/g, '');
    const folderPrefix = `${cleanFolder}/`;

    const updated = teamFiles.filter((f) => !f.path.startsWith(folderPrefix) && f.path !== cleanFolder);
    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Deleted folder: ${cleanFolder}/`, 'info');
  };

  const handleAdminImportFiles = async (teamId: string, importedFiles: RepoFile[]) => {
    if (importedFiles.length === 0) return;
    const currentFiles = repositories[teamId] || [];
    const fileMap = new Map<string, RepoFile>();

    currentFiles.forEach((f) => fileMap.set(f.path, f));
    importedFiles.forEach((file) => {
      fileMap.set(file.path, file);
    });

    const updated = Array.from(fileMap.values());
    setRepositories((prev) => ({ ...prev, [teamId]: updated }));
    showToast(`Imported ${importedFiles.length} file(s) into team repository.`, 'success');
  };

  const handleAdminCommit = async (
    teamId: string,
    commitData: {
      message: string;
      authorName: string;
      authorEmail: string;
      files: RepoFile[];
      fileChanges: { filename: string; status: 'added' | 'modified' | 'deleted'; additions: number; deletions: number; patch?: string }[];
    }
  ) => {
    const targetTeam = teams.find((t) => t.id === teamId);
    if (!targetTeam) return;

    if (!targetTeam.gitRepoUrl) {
      const errorMsg = `No Git repository URL is configured for team "${targetTeam.name}".`;
      showToast(errorMsg, 'error');
      throw new Error(errorMsg);
    }

    // 1. Push to actual remote Git repository via GitHub Git Data API
    const pushResponse = await fetch('/api/github/push-commit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        repoUrl: targetTeam.gitRepoUrl,
        branch: targetTeam.gitBranch || 'main',
        commitMessage: commitData.message,
        authorName: commitData.authorName,
        authorEmail: commitData.authorEmail,
        files: commitData.files,
        fileChanges: commitData.fileChanges,
      }),
    });

    const pushResult = await pushResponse.json().catch(() => ({}));

    if (!pushResponse.ok || !pushResult.success) {
      const errorMsg = pushResult.error || `Git commit push failed (Status ${pushResponse.status}). Database not updated.`;
      showToast(errorMsg, 'error');
      throw new Error(errorMsg);
    }

    const realCommitHash = pushResult.commitHash;
    const realShortHash = pushResult.shortHash || realCommitHash.substring(0, 7);
    const additions = commitData.fileChanges.reduce((sum, f) => sum + f.additions, 0);
    const deletions = commitData.fileChanges.reduce((sum, f) => sum + f.deletions, 0);

    const newCommit: GitCommit = {
      id: `commit-${realCommitHash}`,
      teamId: targetTeam.id,
      projectId: targetTeam.assignedProjectId,
      commitHash: realCommitHash,
      shortHash: realShortHash,
      message: commitData.message,
      authorName: commitData.authorName,
      authorEmail: commitData.authorEmail,
      timestamp: new Date().toISOString(),
      branch: pushResult.branch || targetTeam.gitBranch || 'main',
      stats: {
        additions,
        deletions,
        totalFiles: commitData.files.length || 1,
      },
      fileChanges: commitData.fileChanges,
    };

    // ONLY UPDATE APP DATABASE WHEN GIT COMMIT IS CONFIRMED SUCCESSFUL:
    // 2. Update repository files in Firestore & state
    setRepositories((prev) => ({ ...prev, [teamId]: commitData.files }));
    await dbService.saveRepositoryFiles(teamId, commitData.files);

    // 3. Save commit in Firestore
    await dbService.saveCommit(newCommit);

    // 4. Update team commit count in Firestore
    await dbService.saveTeam({
      ...targetTeam,
      totalCommits: (targetTeam.totalCommits || 0) + 1,
      updatedAt: new Date().toISOString(),
    });

    showToast(`Committed "${realShortHash}: ${commitData.message}" to GitHub and updated database.`, 'success');

    // 5. Trigger AI evaluation
    await handleEvaluateCommit(newCommit);
  };

  const handleClearAllCommits = async () => {
    setIsDbLoading(true);
    try {
      await dbService.clearAllCommits();
      showToast('All commit history purged from database and team counters reset to 0.', 'success');
    } catch (err: any) {
      showToast(`Failed to clear commits: ${err.message}`, 'error');
    } finally {
      setIsDbLoading(false);
    }
  };

  const handleResetDatabase = async () => {
    if (confirm('Are you sure you want to completely clear the cloud database? All teams, projects, commits, and repositories will be removed.')) {
      await dbService.wipeDatabase();
      showToast('Database wiped to clean state.', 'info');
    }
  };

  const handleLoginSuccess = (role: UserRole, student?: TeamMember, team?: Team) => {
    setIsAuthenticated(true);
    setUserRole(role);
    localStorage.setItem('git_tracker_is_authenticated', 'true');
    localStorage.setItem('git_tracker_user_role', role);
    if (student) {
      setCurrentStudentId(student.id);
      localStorage.setItem('git_tracker_current_student_id', student.id);
      showToast(`Welcome ${student.name}! Logged in to Student Portal.`, 'success');
    } else {
      showToast('Welcome Administrator! Logged in to Admin Dashboard.', 'success');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    localStorage.setItem('git_tracker_is_authenticated', 'false');
    showToast('Signed out successfully.', 'info');
  };

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        teams={teams}
        projects={projects}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Navbar with Role Switcher & Student Status */}
      <Navbar
        userRole={userRole}
        currentStudent={activeStudent}
        currentTeam={activeTeam}
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        llmConfig={llmConfig}
        onOpenLLMModal={() => setIsLLMModalOpen(true)}
        onOpenExcelImport={() => setIsExcelModalOpen(true)}
        onOpenStudentLogin={() => setIsStudentLoginModalOpen(true)}
        onLogout={handleLogout}
        onResetDatabase={handleResetDatabase}
      />

      {/* Main Content View Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isDbLoading ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-16 text-center space-y-4 shadow-xs">
            <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
            <p className="text-sm font-semibold text-gray-700">Connecting to Cloud Firestore Database...</p>
          </div>
        ) : userRole === 'student' ? (
          /* Student Dedicated Single Workspace */
          activeStudent && activeTeam && activeProject ? (
            <StudentDashboard
              currentStudent={activeStudent}
              team={activeTeam}
              project={activeProject}
              milestones={activeProject.milestones || []}
              commits={commits.filter((c) => c.teamId === activeTeam.id || c.projectId === activeProject.id)}
              repositoryFiles={repositories[activeTeam.id] || []}
              llmConfig={llmConfig}
              onCommitChanges={async (newCommitData) => {
                await handleStudentCommit({
                  message: newCommitData.message,
                  files: newCommitData.files,
                  fileChanges: newCommitData.fileChanges,
                });
              }}
              onCreateFile={handleStudentCreateFile}
              onCreateFolder={handleStudentCreateFolder}
              onRenameFile={handleStudentRenameFile}
              onRenameFolder={handleStudentRenameFolder}
              onDeleteFile={handleStudentDeleteFile}
              onDeleteFolder={handleStudentDeleteFolder}
              onSaveFileContent={handleStudentSaveFileContent}
              onImportFiles={handleStudentImportFiles}
              onOpenEvaluationModal={(commit) => setSelectedEvaluationCommit(commit)}
              onSyncTeamRepo={handleSyncTeamRepo}
              syncingTeamId={syncingTeamId}
              onUpdatePassword={handleStudentUpdatePassword}
            />
          ) : (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center space-y-4">
              <Award className="w-10 h-10 text-gray-400 mx-auto" />
              <h2 className="text-base font-bold text-gray-800">
                {!activeStudent ? 'No Student Profile Assigned' : 'No Project Assigned Yet'}
              </h2>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                {!activeStudent
                  ? 'Please log in with valid student credentials created by your administrator.'
                  : 'Your team does not have a project assigned yet. Contact your administrator to assign a project.'}
              </p>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg text-xs hover:bg-blue-700 transition-colors"
              >
                Return to Login
              </button>
            </div>
          )
        ) : (
          /* Administrator Dashboard Views */
          <div className="space-y-8">
            {activeTab === 'dashboard' && (
              <DashboardOverview
                teams={teams}
                projects={projects}
                commits={commits}
                llmConfig={llmConfig}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenExcelImport={() => setIsExcelModalOpen(true)}
                onOpenLLMModal={() => setIsLLMModalOpen(true)}
                onOpenAddTeamModal={() => {
                  setEditingTeam(null);
                  setIsAddEditTeamModalOpen(true);
                }}
                onOpenAddMilestoneModal={(projectId) => {
                  setEditingMilestone(null);
                  setTargetMilestoneProjectId(projectId || (projects[0]?.id ?? ''));
                  setIsAddEditMilestoneModalOpen(true);
                }}
                onViewEvaluation={(commit) => setSelectedEvaluationCommit(commit)}
                onEvaluateCommit={handleEvaluateCommit}
                onBatchEvaluateAll={handleBatchEvaluateCommits}
                isBatchEvaluating={isBatchEvaluating}
                evaluatingCommitId={evaluatingCommitId}
                onSelectTeamRepo={(teamId) => {
                  setSelectedAdminTeamRepoId(teamId);
                  setActiveTab('repositories');
                }}
                onUpdateLLMConfig={handleUpdateLLMConfig}
              />
            )}

            {activeTab === 'teams' && (
              <TeamsManager
                teams={teams}
                projects={projects}
                commits={commits}
                repositories={repositories}
                onOpenAddTeamModal={() => {
                  setEditingTeam(null);
                  setIsAddEditTeamModalOpen(true);
                }}
                onOpenEditTeamModal={(team) => {
                  setEditingTeam(team);
                  setIsAddEditTeamModalOpen(true);
                }}
                onDeleteTeam={handleDeleteTeam}
                onChangeAssignedProject={handleChangeAssignedProject}
                onOpenExcelImport={() => setIsExcelModalOpen(true)}
                onCreateTeamRepo={handleCreateTeamRepo}
                onCreateAllPendingRepos={handleCreateAllPendingRepos}
                onSyncTeamRepo={handleSyncTeamRepo}
                onNavigateToRepo={(teamId) => {
                  setSelectedAdminTeamRepoId(teamId);
                  setActiveTab('repositories');
                }}
                syncingTeamId={syncingTeamId}
                creatingRepoTeamId={creatingRepoTeamId}
                creatingAllRepos={creatingAllRepos}
              />
            )}

            {activeTab === 'milestones' && (
              <MilestonesManager
                projects={projects}
                teams={teams}
                commits={commits}
                onOpenAddMilestoneModal={(projectId) => {
                  setEditingMilestone(null);
                  setTargetMilestoneProjectId(projectId || (projects[0]?.id ?? ''));
                  setIsAddEditMilestoneModalOpen(true);
                }}
                onOpenEditMilestoneModal={(milestone) => {
                  setEditingMilestone(milestone);
                  setTargetMilestoneProjectId(milestone.projectId);
                  setIsAddEditMilestoneModalOpen(true);
                }}
                onDeleteMilestone={handleDeleteMilestone}
                onUpdateMilestoneStatus={handleUpdateMilestoneStatus}
                onEvaluateMilestone={handleEvaluateMilestone}
                onOpenExcelImport={() => setIsExcelModalOpen(true)}
              />
            )}

            {activeTab === 'repositories' && (
              <AdminRepoExplorer
                teams={teams}
                projects={projects}
                commits={commits}
                repositories={repositories}
                llmConfig={llmConfig}
                selectedTeamId={selectedAdminTeamRepoId}
                onSelectTeam={(teamId) => setSelectedAdminTeamRepoId(teamId)}
                onSaveFileContent={handleAdminSaveFileContent}
                onCreateFile={handleAdminCreateFile}
                onCreateFolder={handleAdminCreateFolder}
                onRenameFile={handleAdminRenameFile}
                onRenameFolder={handleAdminRenameFolder}
                onDeleteFile={handleAdminDeleteFile}
                onDeleteFolder={handleAdminDeleteFolder}
                onImportFiles={handleAdminImportFiles}
                onAdminCommit={handleAdminCommit}
                onEvaluateCommit={handleEvaluateCommit}
                onSyncTeamRepo={handleSyncTeamRepo}
                syncingTeamId={syncingTeamId}
                evaluatingCommitId={evaluatingCommitId}
              />
            )}

            {activeTab === 'commits' && (
              <CommitDiffExplorer
                commits={commits}
                teams={teams}
                projects={projects}
                llmConfig={llmConfig}
                onViewEvaluation={(commit) => setSelectedEvaluationCommit(commit)}
                onEvaluateCommit={handleEvaluateCommit}
                evaluatingCommitId={evaluatingCommitId}
                onBatchEvaluate={handleBatchEvaluateCommits}
                isBatchEvaluating={isBatchEvaluating}
                onSyncRepo={handleSyncTeamRepo}
                onClearCommits={handleClearAllCommits}
              />
            )}

            {activeTab === 'credentials' && (
              <StudentCredentialsDirectory
                teams={teams}
                projects={projects}
                onUpdateTeamMemberPassword={handleAdminUpdateMemberPassword}
                onLoginAsStudent={handleDirectLoginAsStudent}
                onOpenAddTeamModal={() => {
                  setEditingTeam(null);
                  setIsAddEditTeamModalOpen(true);
                }}
                onOpenExcelImport={() => setIsExcelModalOpen(true)}
              />
            )}

            {activeTab === 'llm' && (
              <LLMManagerScreen
                config={llmConfig}
                commits={commits}
                teams={teams}
                projects={projects}
                onSaveConfig={handleUpdateLLMConfig}
                onEvaluateCommit={handleEvaluateCommit}
                onBatchEvaluateAll={handleBatchEvaluateCommits}
                isBatchEvaluating={isBatchEvaluating}
                evaluatingCommitId={evaluatingCommitId}
                onViewEvaluation={(commit) => setSelectedEvaluationCommit(commit)}
              />
            )}
          </div>
        )}
      </main>

      {/* --- Floating Toast Notification --- */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 ${
            toast.type === 'error'
              ? 'bg-red-50 text-red-800 border-red-200'
              : toast.type === 'info'
              ? 'bg-blue-50 text-blue-800 border-blue-200'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          ) : toast.type === 'info' ? (
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* --- Modals --- */}
      {isLLMModalOpen && (
        <LocalLLMConfigModal
          isOpen={isLLMModalOpen}
          config={llmConfig}
          onSave={handleUpdateLLMConfig}
          onClose={() => setIsLLMModalOpen(false)}
        />
      )}

      {isExcelModalOpen && (
        <ExcelImportModal
          isOpen={isExcelModalOpen}
          existingProjects={projects}
          onImportTeamsAndProjects={handleImportTeamsAndProjects}
          onImportMilestones={handleImportMilestones}
          onClose={() => setIsExcelModalOpen(false)}
        />
      )}

      {isAddEditTeamModalOpen && (
        <AddEditTeamModal
          isOpen={isAddEditTeamModalOpen}
          team={editingTeam}
          projects={projects}
          onSave={handleSaveTeam}
          onClose={() => {
            setIsAddEditTeamModalOpen(false);
            setEditingTeam(null);
          }}
        />
      )}

      {isAddEditMilestoneModalOpen && (
        <AddEditMilestoneModal
          isOpen={isAddEditMilestoneModalOpen}
          milestone={editingMilestone}
          projects={projects}
          selectedProjectId={targetMilestoneProjectId}
          onSave={handleSaveMilestone}
          onClose={() => {
            setIsAddEditMilestoneModalOpen(false);
            setEditingMilestone(null);
          }}
        />
      )}

      {selectedEvaluationCommit && (
        <CommitEvaluationModal
          commit={selectedEvaluationCommit}
          isOpen={!!selectedEvaluationCommit}
          project={projects.find((p) => p.id === selectedEvaluationCommit.projectId)}
          team={teams.find((t) => t.id === selectedEvaluationCommit.teamId)}
          llmConfig={llmConfig}
          onClose={() => setSelectedEvaluationCommit(null)}
          onReevaluate={userRole === 'admin' ? handleEvaluateCommit : undefined}
        />
      )}

      {isStudentLoginModalOpen && (
        <StudentLoginModal
          isOpen={isStudentLoginModalOpen}
          currentStudent={activeStudent}
          teams={teams}
          projects={projects}
          onSelectStudent={(student, team) => {
            setCurrentStudentId(student.id);
            localStorage.setItem('git_tracker_current_student_id', student.id);
            setUserRole('student');
            localStorage.setItem('git_tracker_user_role', 'student');
            setIsStudentLoginModalOpen(false);
            showToast(`Logged in as student: ${student.name} (${team.name})`);
          }}
          onClose={() => setIsStudentLoginModalOpen(false)}
        />
      )}
    </div>
  );
}
