import React, { useState, useRef } from 'react';
import {
  Team,
  TeamMember,
  Project,
  Milestone,
  GitCommit,
  RepoFile,
  LocalLLMConfig,
} from '../types';
import {
  Users,
  Award,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileCode2,
  FolderGit2,
  GitCommit as GitCommitIcon,
  GitBranch,
  Star,
  Plus,
  Trash2,
  Edit3,
  Save,
  Send,
  Eye,
  RefreshCw,
  Folder,
  File,
  Code,
  Sparkles,
  Layers,
  ChevronRight,
  ShieldCheck,
  BookOpen,
  ArrowRight,
  Check,
  Info,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  EyeOff,
  Upload,
  UploadCloud,
  FileUp,
  FolderPlus,
} from 'lucide-react';
import { generateUnifiedDiff } from '../utils/diffUtils';
import { downloadRepositoryZip } from '../utils/zipUtils';
import { RepoFileTree } from './RepoFileTree';
import { MediaAndCodeViewer } from './MediaAndCodeViewer';
import { parseDroppedEntries, readFileAsRepoFile, extractZipArchive } from '../utils/fileImportUtils';

interface StudentDashboardProps {
  currentStudent: TeamMember;
  team: Team;
  project: Project;
  milestones: Milestone[];
  commits: GitCommit[];
  repositoryFiles: RepoFile[];
  llmConfig: LocalLLMConfig;
  onCommitChanges: (newCommitData: {
    message: string;
    authorName: string;
    authorEmail: string;
    authorStudentId?: string;
    files: RepoFile[];
    fileChanges: { filename: string; status: 'added' | 'modified' | 'deleted'; additions: number; deletions: number; patch?: string }[];
  }) => Promise<void>;
  onCreateFile: (path: string, content: string) => void;
  onCreateFolder?: (folderPath: string) => void;
  onRenameFile?: (oldPath: string, newPath: string) => void;
  onRenameFolder?: (oldFolderPath: string, newFolderPath: string) => void;
  onDeleteFile: (path: string) => void;
  onDeleteFolder?: (folderPath: string) => void;
  onSaveFileContent: (path: string, content: string) => void;
  onImportFiles?: (files: RepoFile[]) => Promise<void>;
  onOpenEvaluationModal: (commit: GitCommit) => void;
  onSyncTeamRepo?: (team: Team) => Promise<void>;
  syncingTeamId?: string | null;
  onUpdatePassword?: (newPassword: string) => Promise<void>;
}

export function StudentDashboard({
  currentStudent,
  team,
  project,
  milestones,
  commits,
  repositoryFiles,
  llmConfig,
  onCommitChanges,
  onCreateFile,
  onCreateFolder,
  onRenameFile,
  onRenameFolder,
  onDeleteFile,
  onDeleteFolder,
  onSaveFileContent,
  onImportFiles,
  onOpenEvaluationModal,
  onSyncTeamRepo,
  syncingTeamId,
  onUpdatePassword,
}: StudentDashboardProps) {
  // Tabs: 'overview' | 'repo_ide' | 'commits'
  const [activeTab, setActiveTab] = useState<'overview' | 'repo_ide' | 'commits'>('overview');

  // IDE State
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    repositoryFiles.length > 0 ? repositoryFiles[0].path : ''
  );
  const [fileEditorContent, setFileEditorContent] = useState<string>(
    repositoryFiles.length > 0 ? repositoryFiles[0].content : ''
  );
  const [originalFileContent, setOriginalFileContent] = useState<string>(
    repositoryFiles.length > 0 ? repositoryFiles[0].content : ''
  );
  const [showDiffPreview, setShowDiffPreview] = useState(false);

  // File Upload & Import from Device State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [importStatusMessage, setImportStatusMessage] = useState<string | null>(null);

  // Sync state when repository files change or team changes
  React.useEffect(() => {
    if (repositoryFiles.length > 0) {
      const activeFile = repositoryFiles.find((f) => f.path === selectedFilePath) || repositoryFiles[0];
      setSelectedFilePath(activeFile.path);
      setFileEditorContent(activeFile.content);
      setOriginalFileContent(activeFile.content);
      setShowDiffPreview(false);
    } else {
      setSelectedFilePath('');
      setFileEditorContent('');
      setOriginalFileContent('');
      setShowDiffPreview(false);
    }
  }, [team.id, repositoryFiles.length]);

  // Handle uploading individual / multiple files from student device
  const handleDeviceFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    await processUploadedFiles(Array.from(files));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle uploading full folder directories from student device
  const handleDeviceFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    await processUploadedFiles(Array.from(files));
    if (folderInputRef.current) {
      folderInputRef.current.value = '';
    }
  };

  const processUploadedFiles = async (fileList: File[]) => {
    const parsedFiles: RepoFile[] = [];

    for (const file of fileList) {
      try {
        if (file.name.toLowerCase().endsWith('.zip')) {
          const zipFiles = await extractZipArchive(file);
          parsedFiles.push(...zipFiles);
        } else {
          const rawPath = (file as any).webkitRelativePath || file.name;
          const repoFile = await readFileAsRepoFile(file, rawPath);
          parsedFiles.push(repoFile);
        }
      } catch (err) {
        console.error(`Failed to read file ${file.name}:`, err);
      }
    }

    if (parsedFiles.length > 0) {
      if (onImportFiles) {
        await onImportFiles(parsedFiles);
      } else {
        for (const item of parsedFiles) {
          onCreateFile(item.path, item.content);
        }
      }

      // Select and display the first imported file
      setSelectedFilePath(parsedFiles[0].path);
      setFileEditorContent(parsedFiles[0].content);
      setOriginalFileContent(parsedFiles[0].content);
      setImportStatusMessage(`Imported ${parsedFiles.length} file(s) into workspace (including media & folders).`);
      setTimeout(() => setImportStatusMessage(null), 4000);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer) {
      const droppedFiles = await parseDroppedEntries(e.dataTransfer);
      if (droppedFiles.length > 0) {
        if (onImportFiles) {
          await onImportFiles(droppedFiles);
        } else {
          for (const item of droppedFiles) {
            onCreateFile(item.path, item.content);
          }
        }
        setSelectedFilePath(droppedFiles[0].path);
        setFileEditorContent(droppedFiles[0].content);
        setOriginalFileContent(droppedFiles[0].content);
        setImportStatusMessage(`Imported ${droppedFiles.length} file(s) from drag & drop.`);
        setTimeout(() => setImportStatusMessage(null), 4000);
      }
    }
  };

  const handleLocalCreateFolder = (folderPath: string) => {
    if (onCreateFolder) {
      onCreateFolder(folderPath);
    } else {
      onCreateFile(`${folderPath}/.gitkeep`, '');
    }
  };

  const handleLocalRenameFile = (oldPath: string, newPath: string) => {
    if (onRenameFile) {
      onRenameFile(oldPath, newPath);
    }
  };

  const handleLocalRenameFolder = (oldFolderPath: string, newFolderPath: string) => {
    if (onRenameFolder) {
      onRenameFolder(oldFolderPath, newFolderPath);
    }
  };

  const handleLocalDeleteFolder = (folderPath: string) => {
    if (onDeleteFolder) {
      onDeleteFolder(folderPath);
    }
  };

  // New File Modal
  const [isNewFileModalOpen, setIsNewFileModalOpen] = useState(false);
  const [newFilePath, setNewFilePath] = useState('');
  const [newFileInitialContent, setNewFileInitialContent] = useState('');

  // Commit Modal
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [commitAuthorId, setCommitAuthorId] = useState(currentStudent.id);
  const [isCommitting, setIsCommitting] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  // Student Password Change State
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(null);
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState(false);
  const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  const handleOpenChangePasswordModal = () => {
    setCurrentPasswordInput('');
    setNewPasswordInput('');
    setConfirmPasswordInput('');
    setPasswordChangeError(null);
    setPasswordChangeSuccess(false);
    setIsChangePasswordModalOpen(true);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordChangeError(null);

    // If student currently has a set password, verify current password
    if (currentStudent.password && currentStudent.password.trim()) {
      if (currentPasswordInput.trim() !== currentStudent.password.trim()) {
        setPasswordChangeError('Current password does not match your existing account password.');
        return;
      }
    }

    if (!newPasswordInput || newPasswordInput.trim().length < 4) {
      setPasswordChangeError('New password must be at least 4 characters long.');
      return;
    }

    if (newPasswordInput.trim() !== confirmPasswordInput.trim()) {
      setPasswordChangeError('New password and confirmation do not match.');
      return;
    }

    setIsSubmittingPassword(true);
    try {
      if (onUpdatePassword) {
        await onUpdatePassword(newPasswordInput.trim());
      }
      setPasswordChangeSuccess(true);
      setTimeout(() => {
        setIsChangePasswordModalOpen(false);
        setPasswordChangeSuccess(false);
      }, 1800);
    } catch (err: any) {
      setPasswordChangeError(err?.message || 'Failed to update password. Please try again.');
    } finally {
      setIsSubmittingPassword(false);
    }
  };

  // Selected file reference
  const currentFile = repositoryFiles.find((f) => f.path === selectedFilePath);
  const hasUnsavedChanges = fileEditorContent !== originalFileContent;

  const handleSelectFile = (file: RepoFile) => {
    if (hasUnsavedChanges) {
      const confirmLeave = window.confirm(
        'You have unsaved changes in the current file. Discard changes and open this file?'
      );
      if (!confirmLeave) return;
    }
    setSelectedFilePath(file.path);
    setFileEditorContent(file.content);
    setOriginalFileContent(file.content);
    setShowDiffPreview(false);
  };

  const handleSaveLocal = () => {
    if (!selectedFilePath) return;
    onSaveFileContent(selectedFilePath, fileEditorContent);
    setOriginalFileContent(fileEditorContent);
  };

  const handleCreateNewFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFilePath.trim()) return;
    const cleanPath = newFilePath.trim().replace(/^\//, '');
    onCreateFile(cleanPath, newFileInitialContent);
    setSelectedFilePath(cleanPath);
    setFileEditorContent(newFileInitialContent);
    setOriginalFileContent(newFileInitialContent);
    setIsNewFileModalOpen(false);
    setNewFilePath('');
    setNewFileInitialContent('');
  };

  const handleDeleteFileClick = (pathToDelete: string) => {
    const confirmDelete = window.confirm(`Are you sure you want to delete "${pathToDelete}" from the repository?`);
    if (!confirmDelete) return;

    onDeleteFile(pathToDelete);
    const remaining = repositoryFiles.filter((f) => f.path !== pathToDelete);
    if (remaining.length > 0) {
      setSelectedFilePath(remaining[0].path);
      setFileEditorContent(remaining[0].content);
      setOriginalFileContent(remaining[0].content);
    } else {
      setSelectedFilePath('');
      setFileEditorContent('');
      setOriginalFileContent('');
    }
  };

  const handleOpenCommitModal = () => {
    setCommitError(null);
    setIsCommitModalOpen(true);
  };

  const handleExecuteCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMessage.trim()) return;

    setIsCommitting(true);
    setCommitError(null);
    try {
      const author = team.members.find((m) => m.id === commitAuthorId) || currentStudent;
      
      // Construct updated files list
      let updatedFiles = [...repositoryFiles];

      // If there is an active file in the editor, ensure it is included/updated
      if (selectedFilePath) {
        const existingIdx = updatedFiles.findIndex((f) => f.path === selectedFilePath);
        const ext = selectedFilePath.split('.').pop() || 'text';
        const updatedFileObj: RepoFile = {
          path: selectedFilePath,
          name: selectedFilePath.split('/').pop() || selectedFilePath,
          content: fileEditorContent,
          language: currentFile?.language || ext || 'text',
          updatedAt: new Date().toISOString(),
        };

        if (existingIdx >= 0) {
          updatedFiles[existingIdx] = updatedFileObj;
        } else {
          updatedFiles.push(updatedFileObj);
        }
      }

      if (updatedFiles.length === 0) {
        throw new Error('Cannot submit commit: no files are present in the workspace. Please create or import at least one file first.');
      }

      const targetFilePath = selectedFilePath || updatedFiles[0].path;

      // Calculate diff for current file or files
      const diff = generateUnifiedDiff(
        targetFilePath,
        originalFileContent,
        fileEditorContent,
        false,
        false
      );

      const fileChanges = [
        {
          filename: targetFilePath,
          status: diff.status,
          additions: Math.max(1, diff.additions),
          deletions: diff.deletions,
          patch: diff.patch,
        },
      ];

      await onCommitChanges({
        message: commitMessage.trim(),
        authorName: author.name,
        authorEmail: author.email,
        authorStudentId: author.studentId,
        files: updatedFiles,
        fileChanges,
      });

      setOriginalFileContent(fileEditorContent);
      setIsCommitModalOpen(false);
      setCommitMessage('');
      setActiveTab('commits');
    } catch (err: any) {
      console.error('Commit failed:', err);
      setCommitError(err.message || 'Failed to push commit to Git repository.');
    } finally {
      setIsCommitting(false);
    }
  };

  // Compute stats
  const teamCommits = commits.filter((c) => c.teamId === team.id);
  const scoredCommits = teamCommits.filter((c) => c.evaluation && c.evaluation.score);
  const avgScore =
    scoredCommits.length > 0
      ? (
          scoredCommits.reduce((acc, c) => acc + (c.evaluation?.score || 0), 0) /
          scoredCommits.length
        ).toFixed(1)
      : 'N/A';

  const completedMilestones = milestones.filter((m) => m.status === 'completed');
  const pendingMilestones = milestones.filter((m) => m.status !== 'completed');

  return (
    <div className="space-y-6">
      {/* Student Welcome & Identity Banner */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Student info */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-blue-50 text-blue-700 font-bold text-lg flex items-center justify-center border border-blue-100 shrink-0">
              {currentStudent.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-[#111827]">{currentStudent.name}</h1>
                {currentStudent.studentId && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-semibold border border-gray-200">
                    {currentStudent.studentId}
                  </span>
                )}
                <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md font-medium border border-blue-100">
                  Student Portal
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {currentStudent.role || 'Team Member'} • <span className="text-gray-700 font-semibold">{team.name}</span> • {currentStudent.email}
              </p>
            </div>
          </div>

          {/* Right: Quick Actions */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              id="btn-student-change-password"
              onClick={handleOpenChangePasswordModal}
              className="px-3 py-1.5 text-xs text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 font-semibold rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
              title="Change your student account login password"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
              <span>Change Password</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('repo_ide');
                handleOpenCommitModal();
              }}
              className="px-4 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <GitCommitIcon className="w-3.5 h-3.5" /> New Commit
            </button>
          </div>
        </div>

        {/* Assigned Project Context strip */}
        <div className="mt-5 pt-4 border-t border-[#E5E7EB] grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div className="space-y-0.5">
            <span className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Assigned Project</span>
            <div className="font-semibold text-gray-900 truncate" title={project.title}>
              {project.title}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Track & Tech Stack</span>
            <div className="text-gray-700 truncate">
              <span className="font-medium text-blue-600">{project.track}</span> • {project.techStack.slice(0, 3).join(', ')}
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Average Academic Rating</span>
            <div className="flex items-center gap-1.5 font-bold text-gray-900">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>{avgScore} / 5.0</span>
              <span className="text-[11px] text-gray-500 font-normal">({scoredCommits.length} evaluations)</span>
            </div>
          </div>

          <div className="space-y-0.5">
            <span className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Web Intermediary Repository</span>
            <div className="flex items-center gap-1 text-gray-700 font-mono text-[11px] truncate">
              <GitBranch className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{team.name} ({team.gitBranch || 'main'})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-3">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'overview'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Overview & Milestones ({milestones.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('repo_ide')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'repo_ide'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <Code className="w-4 h-4" />
          <span>Repository IDE & Files ({repositoryFiles.length})</span>
          {hasUnsavedChanges && (
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('commits')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 ${
            activeTab === 'commits'
              ? 'bg-gray-900 text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          <GitCommitIcon className="w-4 h-4" />
          <span>Commit History & AI Evaluations ({teamCommits.length})</span>
        </button>
      </div>

      {/* Tab 1: Overview, Team Roster & Milestone Evaluations */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top Row: Team Roster & Project Brief */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Team Roster (1 Col) */}
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-600" /> Team Roster ({team.members.length})
                </h3>
                <span className="text-[11px] font-semibold text-gray-500">{team.name}</span>
              </div>

              <div className="space-y-2.5">
                {team.members.map((member, idx) => {
                  const isCurrent = member.id === currentStudent.id;
                  return (
                    <div
                      key={member.id || idx}
                      className={`p-3 rounded-lg border flex items-center justify-between gap-3 ${
                        isCurrent
                          ? 'border-blue-300 bg-blue-50/40'
                          : 'border-[#E5E7EB] bg-gray-50/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 font-semibold text-xs flex items-center justify-center shrink-0">
                          {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-xs text-gray-900 truncate">
                              {member.name}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.2 rounded font-medium">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">{member.email}</div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {member.studentId && (
                          <div className="text-[10px] font-mono text-gray-600 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                            {member.studentId}
                          </div>
                        )}
                        {member.role && (
                          <div className="text-[10px] text-gray-500 mt-0.5">{member.role}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Project Specifications & Track (2 Cols) */}
            <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" /> Project Brief & Architecture
                </h3>
                <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                  {project.track}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-gray-900">{project.title}</h4>
                <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                  {project.description}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-gray-500">Required Tech Stack:</span>
                <div className="flex flex-wrap gap-1.5">
                  {project.techStack.map((tech, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-2.5 py-1 bg-gray-100 text-gray-700 rounded-md font-medium border border-gray-200"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* Intermediary Note */}
              <div className="p-3 bg-gray-50 border border-[#E5E7EB] rounded-lg text-[11px] text-gray-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-gray-800">Intermediary Git Environment:</span> All repository code changes are managed through the web application. You do not need to push via local terminal. Making commits in the IDE automatically triggers grading.
                </div>
              </div>
            </div>
          </div>

          {/* Milestone Evaluations & Pending Deliverables */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-600" /> Milestone Deliverables & Academic Evaluations
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Review ratings out of 5.0, professor justification, feedback, and upcoming deadlines
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs px-2.5 py-1 rounded-md bg-green-50 text-green-700 font-medium border border-green-200">
                  {completedMilestones.length} Completed
                </span>
                <span className="text-xs px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 font-medium border border-amber-200">
                  {pendingMilestones.length} Pending
                </span>
              </div>
            </div>

            {/* Milestones list */}
            <div className="space-y-4">
              {milestones.map((ms, index) => {
                const isCompleted = ms.status === 'completed';
                const isInProgress = ms.status === 'in_progress';
                const deadlineDate = new Date(ms.deadline);
                const isOverdue = ms.status === 'overdue' || (!isCompleted && deadlineDate < new Date());

                return (
                  <div
                    key={ms.id}
                    className={`p-4 rounded-xl border transition-all ${
                      isCompleted
                        ? 'border-green-200 bg-green-50/20'
                        : isInProgress
                        ? 'border-blue-200 bg-blue-50/20'
                        : isOverdue
                        ? 'border-red-200 bg-red-50/20'
                        : 'border-[#E5E7EB] bg-gray-50/40'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      {/* Left: Milestone info */}
                      <div className="space-y-1.5 max-w-2xl">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-gray-900">{ms.title}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-700 border border-gray-200">
                            Weightage: {ms.weightage}%
                          </span>
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                              isCompleted
                                ? 'bg-green-100 text-green-800'
                                : isInProgress
                                ? 'bg-blue-100 text-blue-800'
                                : isOverdue
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            {isCompleted
                              ? 'Completed'
                              : isInProgress
                              ? 'In Progress'
                              : isOverdue
                              ? 'Overdue'
                              : 'Not Started'}
                          </span>
                        </div>

                        <p className="text-xs text-gray-600 leading-relaxed">{ms.description}</p>

                        <div className="flex items-center gap-4 text-xs text-gray-500 pt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-blue-600" />
                            Deadline: <strong className="text-gray-700">{ms.deadline}</strong>
                          </span>
                          {!isCompleted && (
                            <span className="flex items-center gap-1 font-medium text-amber-600">
                              <Clock className="w-3.5 h-3.5" />
                              {isOverdue ? 'Deadline passed' : 'Active milestone'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right: Academic Evaluation Rating & Justification Box */}
                      <div className="shrink-0 md:w-80">
                        {ms.evaluationScore ? (
                          <div className="p-3.5 rounded-lg bg-white border border-[#E5E7EB] shadow-2xs space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 text-amber-500" /> Academic Rating
                              </span>
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-3.5 h-3.5 ${
                                      star <= Math.round(ms.evaluationScore || 0)
                                        ? 'text-amber-400 fill-amber-400'
                                        : 'text-gray-200'
                                    }`}
                                  />
                                ))}
                                <span className="font-bold text-xs text-gray-900 ml-1">
                                  {ms.evaluationScore.toFixed(1)} / 5.0
                                </span>
                              </div>
                            </div>

                            {ms.evaluationJustification && (
                              <div className="space-y-1">
                                <span className="text-[10px] font-bold uppercase text-gray-500">Evaluator Justification:</span>
                                <p className="text-[11px] text-gray-700 leading-snug">
                                  {ms.evaluationJustification}
                                </p>
                              </div>
                            )}

                            {ms.evaluatedAt && (
                              <div className="text-[10px] text-gray-400 pt-1 border-t border-gray-100">
                                Evaluated on {new Date(ms.evaluatedAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-3.5 rounded-lg bg-gray-50 border border-dashed border-[#E5E7EB] text-center text-xs text-gray-500 space-y-1">
                            <Clock className="w-4 h-4 text-gray-400 mx-auto" />
                            <div className="font-medium text-gray-700">Evaluation Pending</div>
                            <p className="text-[11px] text-gray-400">
                              Submit commits in the Repository IDE to generate automated AI & professor evaluation scores.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Repository IDE, File Explorer & Web Commit Intermediary */}
      {activeTab === 'repo_ide' && (
        <div
          className="space-y-4 relative"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* Hidden File Input for Device Import (Files) */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleDeviceFileUpload}
            multiple
            accept="*/*"
            className="hidden"
            id="student-device-file-input"
          />

          {/* Hidden File Input for Device Import (Folders) */}
          <input
            type="file"
            ref={folderInputRef}
            onChange={handleDeviceFolderUpload}
            {...({ webkitdirectory: '', directory: '' } as any)}
            multiple
            className="hidden"
            id="student-device-folder-input"
          />

          {/* Drag & Drop Visual Overlay */}
          {isDraggingOver && (
            <div className="absolute inset-0 z-40 bg-blue-600/90 text-white rounded-xl flex flex-col items-center justify-center space-y-3 backdrop-blur-xs p-6 border-2 border-dashed border-white shadow-2xl animate-pulse">
              <UploadCloud className="w-14 h-14 text-white" />
              <div className="text-lg font-bold">Drop files or folders here</div>
              <p className="text-xs text-blue-100 max-w-md text-center">
                Supports code, images, videos, audio, PDF documents, ZIP packages, and full directories.
              </p>
            </div>
          )}

          {/* Import Status Toast Banner */}
          {importStatusMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl flex items-center justify-between text-xs animate-fadeIn">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{importStatusMessage}</span>
              </div>
              <button
                onClick={() => setImportStatusMessage(null)}
                className="text-emerald-700 hover:text-emerald-900 font-bold ml-3"
              >
                ✕
              </button>
            </div>
          )}

          {/* Intermediary Header Banner */}
          <div className="p-3.5 bg-gray-900 text-white rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold">
                <FolderGit2 className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-sm">Web Intermediary Repository: /{team.name}</span>
                <p className="text-[11px] text-gray-400">
                  Branch: <code className="text-blue-300 font-mono">{team.gitBranch || 'main'}</code> • Intermediary file system directly syncs changes & evaluations
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {team.gitRepoUrl && onSyncTeamRepo && (
                <button
                  type="button"
                  onClick={() => onSyncTeamRepo(team)}
                  disabled={syncingTeamId === team.id}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-md font-medium text-xs flex items-center gap-1.5 border border-gray-700 transition-colors"
                  title="Fetch real code, media & commits from GitHub"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingTeamId === team.id ? 'animate-spin text-blue-400' : 'text-blue-400'}`} />
                  <span>{syncingTeamId === team.id ? 'Syncing...' : 'Sync Remote Git'}</span>
                </button>
              )}
              <button
                type="button"
                id="btn-student-import-file"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white rounded-md font-medium text-xs flex items-center gap-1.5 border border-indigo-500/50 shadow-2xs transition-colors"
                title="Import code, images, videos or ZIP from your computer"
              >
                <Upload className="w-3.5 h-3.5 text-white" />
                <span>Import Files</span>
              </button>
              <button
                type="button"
                id="btn-student-import-folder"
                onClick={() => folderInputRef.current?.click()}
                className="px-3 py-1.5 bg-indigo-600/80 hover:bg-indigo-600 text-white rounded-md font-medium text-xs flex items-center gap-1.5 border border-indigo-500/50 shadow-2xs transition-colors"
                title="Import an entire folder from your computer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-white" />
                <span>Import Folder</span>
              </button>
              <button
                type="button"
                id="btn-student-download-repo-zip"
                onClick={() => downloadRepositoryZip(team, repositoryFiles)}
                className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-md font-medium text-xs flex items-center gap-1 border border-gray-700 transition-colors"
                title="Download your team repository as .zip"
              >
                <Download className="w-3.5 h-3.5 text-green-400" /> Download .zip
              </button>
              <button
                onClick={handleOpenCommitModal}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md text-xs flex items-center gap-1.5 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" /> Submit Work
              </button>
            </div>
          </div>

          {/* IDE Split View */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden shadow-xs min-h-[550px]">
            {/* Left Col: File Tree Explorer (1 Col) */}
            <div className="border-r border-[#E5E7EB] bg-gray-50/50 p-3 flex flex-col justify-between">
              <RepoFileTree
                files={repositoryFiles}
                selectedFilePath={selectedFilePath}
                onSelectFile={handleSelectFile}
                onCreateFile={onCreateFile}
                onCreateFolder={onCreateFolder || handleLocalCreateFolder}
                onRenameFile={onRenameFile || handleLocalRenameFile}
                onRenameFolder={onRenameFolder || handleLocalRenameFolder}
                onDeleteFile={onDeleteFile}
                onDeleteFolder={onDeleteFolder || handleLocalDeleteFolder}
                onImportFilesClick={() => fileInputRef.current?.click()}
                onImportFolderClick={() => folderInputRef.current?.click()}
              />
            </div>

            {/* Right Cols: Media Viewer and Code Editor (3 Cols) */}
            <div className="md:col-span-3 flex flex-col h-full bg-white">
              <MediaAndCodeViewer
                currentFile={currentFile}
                editorContent={fileEditorContent}
                originalContent={originalFileContent}
                hasUnsavedChanges={hasUnsavedChanges}
                showDiffView={showDiffPreview}
                onContentChange={setFileEditorContent}
                onToggleDiff={() => setShowDiffPreview(!showDiffPreview)}
                onSaveBuffer={handleSaveLocal}
                onSubmitWork={handleOpenCommitModal}
                submitButtonText="Submit Work"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Commit History & AI Evaluations */}
      {activeTab === 'commits' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <GitCommitIcon className="w-4 h-4 text-blue-600" /> Submitted Commits & Instructor AI Evaluations
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Review your submitted repository commits, academic scores, and AI justification reports provided by the administrator.
              </p>
            </div>

            <button
              onClick={() => {
                setActiveTab('repo_ide');
                handleOpenCommitModal();
              }}
              className="px-3.5 py-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Submit New Commit
            </button>
          </div>

          {teamCommits.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-12 text-center text-gray-400 text-xs">
              No commits found for this team repository yet. Head over to the Repository IDE tab to commit your first code change!
            </div>
          ) : (
            <div className="space-y-4">
              {teamCommits.map((commit) => {
                const ev = commit.evaluation;
                return (
                  <div
                    key={commit.id}
                    className="bg-white border border-[#E5E7EB] rounded-xl p-5 shadow-xs space-y-4 hover:border-gray-300 transition-colors"
                  >
                    {/* Top Row: Commit Meta */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold shrink-0 mt-0.5">
                          <GitCommitIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded font-semibold border border-gray-200">
                              {commit.shortHash}
                            </span>
                            <span className="text-xs font-bold text-gray-900">{commit.message}</span>
                          </div>
                          <p className="text-[11px] text-gray-500 mt-1">
                            Committed by <strong className="text-gray-700">{commit.authorName}</strong> ({commit.authorStudentId || commit.authorEmail}) on {new Date(commit.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Score Badge */}
                      {ev ? (
                        <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-lg border border-[#E5E7EB] shrink-0">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-gray-400 block">Academic Grade</span>
                            <span className="text-xs font-semibold text-blue-700">{ev.codeQuality}</span>
                          </div>
                          <div className="flex items-center gap-1 font-bold text-base text-gray-900">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            <span>{ev.score.toFixed(1)}</span>
                            <span className="text-xs text-gray-400 font-normal">/ 5.0</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-amber-700 font-semibold px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 flex items-center gap-1.5 shrink-0">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Awaiting Admin Evaluation</span>
                        </div>
                      )}
                    </div>

                    {/* Pending Notice Box if NOT evaluated */}
                    {!ev && (
                      <div className="p-3.5 rounded-lg bg-amber-50/50 border border-dashed border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
                        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">Submission Recorded:</span> Your code has been submitted to the team repository. The project administrator has the exclusive power to execute the AI Code Evaluator. Once evaluated, your grade, academic justification, and detailed breakdown will appear here.
                        </div>
                      </div>
                    )}

                    {/* Evaluation Details Box if evaluated */}
                    {ev && (
                      <div className="p-4 rounded-lg bg-gray-50/70 border border-[#E5E7EB] space-y-3 text-xs">
                        <div className="space-y-1">
                          <span className="font-bold text-[10px] uppercase tracking-wider text-gray-500 flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-blue-600" /> Academic Justification
                          </span>
                          <p className="text-gray-700 leading-relaxed text-[11px]">{ev.justification}</p>
                        </div>

                        {/* Automated Code Actions (Additions, Updations, Deletions) */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                          <div className="p-2.5 rounded bg-green-50/60 border border-green-200">
                            <span className="text-[10px] font-bold text-green-800 block">Additions Marked</span>
                            <p className="text-[11px] text-green-900 mt-0.5">{ev.markedActions.additionsSummary}</p>
                          </div>
                          <div className="p-2.5 rounded bg-blue-50/60 border border-blue-200">
                            <span className="text-[10px] font-bold text-blue-800 block">Updations Marked</span>
                            <p className="text-[11px] text-blue-900 mt-0.5">{ev.markedActions.updationsSummary}</p>
                          </div>
                          <div className="p-2.5 rounded bg-red-50/60 border border-red-200">
                            <span className="text-[10px] font-bold text-red-800 block">Deletions Marked</span>
                            <p className="text-[11px] text-red-900 mt-0.5">{ev.markedActions.deletionsSummary}</p>
                          </div>
                        </div>

                        {/* Strengths & Improvements */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-gray-200">
                          <div>
                            <span className="text-[10px] font-bold text-green-700 block">Strengths:</span>
                            <ul className="text-[11px] text-gray-600 space-y-0.5 mt-0.5">
                              {ev.strengths?.map((s, idx) => (
                                <li key={idx} className="flex items-start gap-1">
                                  <span className="text-green-500 font-bold">•</span>
                                  <span>{s}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <span className="text-[10px] font-bold text-amber-700 block">Actionable Feedback:</span>
                            <ul className="text-[11px] text-gray-600 space-y-0.5 mt-0.5">
                              {ev.improvements?.map((imp, idx) => (
                                <li key={idx} className="flex items-start gap-1">
                                  <span className="text-amber-500 font-bold">•</span>
                                  <span>{imp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1">
                          <span>Evaluated by: {ev.evaluatedByModel}</span>
                          <span>{new Date(ev.evaluatedAt).toLocaleString()}</span>
                        </div>
                      </div>
                    )}

                    {/* Commit Action Buttons */}
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                      <div className="flex items-center gap-3 text-[11px] text-gray-500">
                        <span className="text-green-600 font-semibold">+{commit.stats?.additions || 0} additions</span>
                        <span className="text-red-600 font-semibold">-{commit.stats?.deletions || 0} deletions</span>
                        <span>{commit.fileChanges?.length || 1} file(s) changed</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {ev && (
                          <button
                            onClick={() => onOpenEvaluationModal(commit)}
                            className="px-3 py-1 bg-gray-900 hover:bg-gray-800 text-white font-semibold rounded text-xs transition-colors flex items-center gap-1 shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5" /> Full Report & Diffs
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal 1: New File Modal */}
      {isNewFileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 border border-[#E5E7EB] space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" /> Create New Code File
              </h3>
              <button
                onClick={() => setIsNewFileModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNewFileSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">File Path & Name *</label>
                <input
                  type="text"
                  required
                  value={newFilePath}
                  onChange={(e) => setNewFilePath(e.target.value)}
                  placeholder="e.g. src/algorithms/astar_planner.py or config.json"
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <p className="text-[11px] text-gray-400">
                  Folder paths will be created automatically (e.g. <code>src/models/drone.py</code>)
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Initial Content (Optional)</label>
                <textarea
                  rows={4}
                  value={newFileInitialContent}
                  onChange={(e) => setNewFileInitialContent(e.target.value)}
                  placeholder="// Paste initial code template or comments here..."
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewFileModalOpen(false)}
                  className="px-3.5 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-xs"
                >
                  Create File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Commit Changes Modal */}
      {isCommitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 border border-[#E5E7EB] space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Send className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">Submit Work to Team Repository</h3>
                  <p className="text-[11px] text-gray-500">Your commit and code snapshot will be submitted for instructor AI review</p>
                </div>
              </div>
              <button
                onClick={() => setIsCommitModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            {commitError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-bold text-red-800">Git Commit Failed</p>
                  <p className="text-red-700">{commitError}</p>
                </div>
              </div>
            )}

            <form onSubmit={handleExecuteCommit} className="space-y-4">
              {/* Destination repository banner */}
              <div className="p-2.5 bg-blue-50/60 border border-blue-100 rounded-lg text-[11px] text-blue-900 flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-medium">
                  <GitBranch className="w-3.5 h-3.5 text-blue-600" />
                  <span>Target Repository:</span>
                  <span className="font-mono font-bold text-blue-800">
                    {team.gitRepoUrl ? team.gitRepoUrl.replace('https://github.com/', '') : 'Not Configured'}
                  </span>
                </div>
                <span className="font-mono text-[10px] bg-blue-100 px-1.5 py-0.5 rounded text-blue-800 font-semibold">
                  {team.gitBranch || 'main'}
                </span>
              </div>

              {/* Author selector */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Commit Author *</label>
                <select
                  value={commitAuthorId}
                  onChange={(e) => setCommitAuthorId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {team.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.studentId || m.email}) {m.id === currentStudent.id ? '(You)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Commit message */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Commit Message *</label>
                <input
                  type="text"
                  required
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  placeholder="e.g. feat(navigation): implement 3D point cloud obstacle avoidance filter"
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <div className="flex gap-1.5 flex-wrap pt-1">
                  {['feat:', 'fix:', 'refactor:', 'docs:', 'test:'].map((prefix) => (
                    <button
                      key={prefix}
                      type="button"
                      onClick={() => setCommitMessage((prev) => (prev.startsWith(prefix) ? prev : `${prefix} ${prev}`))}
                      className="px-2 py-0.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded text-[10px] font-mono"
                    >
                      {prefix}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target File summary */}
              <div className="p-3 bg-gray-50 border border-[#E5E7EB] rounded-lg space-y-1 text-[11px] text-gray-600">
                <div className="font-semibold text-gray-800 flex items-center justify-between">
                  <span>Staged File Changes:</span>
                  <span className="font-mono text-blue-600">{selectedFilePath}</span>
                </div>
                <p className="text-gray-500">
                  Total repository files in version snapshot: {repositoryFiles.length} files.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsCommitModalOpen(false)}
                  disabled={isCommitting}
                  className="px-3.5 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCommitting || !commitMessage.trim()}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-xs flex items-center gap-1.5"
                >
                  {isCommitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Submitting Work...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Submit to Repository
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Change Password Modal */}
      {isChangePasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-[#E5E7EB] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">Change Account Password</h3>
                  <p className="text-[11px] text-gray-500">Update your student portal login password</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChangePasswordModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Account Info Box */}
            <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs space-y-1.5 font-medium">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Student Name:</span>
                <span className="text-gray-900 font-bold">{currentStudent.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Username (Roll No):</span>
                <span className="font-mono text-blue-700 font-bold">{currentStudent.rollNumber || currentStudent.studentId || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Assigned Team:</span>
                <span className="text-gray-800">{team.name}</span>
              </div>
            </div>

            {passwordChangeError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{passwordChangeError}</span>
              </div>
            )}

            {passwordChangeSuccess && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-xs text-green-700 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600" />
                <span>Password updated and saved to the database successfully!</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-3.5 text-xs">
              {currentStudent.password && (
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Current Password *</label>
                  <div className="relative">
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      required
                      value={currentPasswordInput}
                      onChange={(e) => setCurrentPasswordInput(e.target.value)}
                      placeholder="Enter your current password..."
                      className="w-full pl-3 pr-9 py-2 border border-[#E5E7EB] rounded-lg text-gray-900 font-mono font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showCurrentPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-gray-700 mb-1">New Password *</label>
                <div className="relative">
                  <input
                    type={showNewPass ? 'text' : 'password'}
                    required
                    minLength={4}
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Enter new password (min 4 chars)..."
                    className="w-full pl-3 pr-9 py-2 border border-[#E5E7EB] rounded-lg text-gray-900 font-mono font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Re-type new password..."
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-lg text-gray-900 font-mono font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsChangePasswordModalOpen(false)}
                  disabled={isSubmittingPassword}
                  className="px-3.5 py-1.5 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPassword || !newPasswordInput.trim() || !confirmPasswordInput.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  {isSubmittingPassword ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Saving to Database...
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" /> Update Password
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
