import React, { useState, useRef } from 'react';
import {
  Team,
  Project,
  GitCommit,
  RepoFile,
  LocalLLMConfig,
} from '../types';
import {
  FolderGit2,
  GitBranch,
  FileCode,
  File,
  Plus,
  Trash2,
  Save,
  Send,
  Eye,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Code2,
  Users,
  Search,
  Download,
  FolderOpen,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Upload,
  FolderPlus,
} from 'lucide-react';
import { generateUnifiedDiff } from '../utils/diffUtils';
import { RepoFileTree } from './RepoFileTree';
import { MediaAndCodeViewer } from './MediaAndCodeViewer';
import { parseUploadedFiles } from '../utils/fileImportUtils';
import { downloadRepositoryZip } from '../utils/zipUtils';

interface AdminRepoExplorerProps {
  teams: Team[];
  projects: Project[];
  commits: GitCommit[];
  repositories: Record<string, RepoFile[]>;
  llmConfig: LocalLLMConfig;
  selectedTeamId?: string;
  onSelectTeam: (teamId: string) => void;
  onSaveFileContent: (teamId: string, filePath: string, content: string) => void;
  onCreateFile: (teamId: string, filePath: string, content: string) => void;
  onCreateFolder?: (teamId: string, folderPath: string) => void;
  onRenameFile?: (teamId: string, oldPath: string, newPath: string) => void;
  onRenameFolder?: (teamId: string, oldFolderPath: string, newFolderPath: string) => void;
  onDeleteFile: (teamId: string, filePath: string) => void;
  onDeleteFolder?: (teamId: string, folderPath: string) => void;
  onImportFiles?: (teamId: string, files: RepoFile[]) => void;
  onAdminCommit: (
    teamId: string,
    commitData: {
      message: string;
      authorName: string;
      authorEmail: string;
      files: RepoFile[];
      fileChanges: { filename: string; status: 'added' | 'modified' | 'deleted'; additions: number; deletions: number; patch?: string }[];
    }
  ) => Promise<void>;
  onEvaluateCommit: (commit: GitCommit) => Promise<void>;
  onSyncTeamRepo: (team: Team) => Promise<void>;
  syncingTeamId: string | null;
  evaluatingCommitId: string | null;
}

export const AdminRepoExplorer: React.FC<AdminRepoExplorerProps> = ({
  teams,
  projects,
  commits,
  repositories,
  llmConfig,
  selectedTeamId,
  onSelectTeam,
  onSaveFileContent,
  onCreateFile,
  onCreateFolder,
  onRenameFile,
  onRenameFolder,
  onDeleteFile,
  onDeleteFolder,
  onImportFiles,
  onAdminCommit,
  onEvaluateCommit,
  onSyncTeamRepo,
  syncingTeamId,
  evaluatingCommitId,
}) => {
  const activeTeamId = selectedTeamId || (teams.length > 0 ? teams[0].id : '');
  const activeTeam = teams.find((t) => t.id === activeTeamId);
  const assignedProject = activeTeam ? projects.find((p) => p.id === activeTeam.assignedProjectId) : null;

  const currentRepoFiles = activeTeam ? repositories[activeTeam.id] || [] : [];
  
  // IDE State
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    currentRepoFiles.length > 0 ? currentRepoFiles[0].path : ''
  );
  const [editorContent, setEditorContent] = useState<string>('');
  const [originalContent, setOriginalContent] = useState<string>('');
  const [showDiffView, setShowDiffView] = useState<boolean>(false);

  // Commit Modal
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [adminAuthorName, setAdminAuthorName] = useState('Administrator');
  const [adminAuthorEmail, setAdminAuthorEmail] = useState('admin@university.edu');

  // Input refs for file & folder import
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  // When active team or files change, sync editor buffer
  React.useEffect(() => {
    if (currentRepoFiles.length > 0) {
      const targetFile = currentRepoFiles.find((f) => f.path === selectedFilePath) || currentRepoFiles[0];
      setSelectedFilePath(targetFile.path);
      setEditorContent(targetFile.content);
      setOriginalContent(targetFile.content);
      setShowDiffView(false);
    } else {
      setSelectedFilePath('');
      setEditorContent('');
      setOriginalContent('');
      setShowDiffView(false);
    }
  }, [activeTeamId, currentRepoFiles.length]);

  const handleSelectFile = (file: RepoFile) => {
    setSelectedFilePath(file.path);
    setEditorContent(file.content);
    setOriginalContent(file.content);
    setShowDiffView(false);
  };

  const handleSaveBuffer = () => {
    if (!activeTeam || !selectedFilePath) return;
    onSaveFileContent(activeTeam.id, selectedFilePath, editorContent);
    setOriginalContent(editorContent);
  };

  const handleCreateFile = (filePath: string, content?: string) => {
    if (!activeTeam) return;
    onCreateFile(activeTeam.id, filePath, content || '');
    setSelectedFilePath(filePath);
    setEditorContent(content || '');
    setOriginalContent(content || '');
  };

  const handleCreateFolder = (folderPath: string) => {
    if (!activeTeam) return;
    if (onCreateFolder) {
      onCreateFolder(activeTeam.id, folderPath);
    } else {
      onCreateFile(activeTeam.id, `${folderPath}/.gitkeep`, '');
    }
  };

  const handleRenameFile = (oldPath: string, newPath: string) => {
    if (!activeTeam) return;
    if (onRenameFile) {
      onRenameFile(activeTeam.id, oldPath, newPath);
    }
    if (selectedFilePath === oldPath) {
      setSelectedFilePath(newPath);
    }
  };

  const handleRenameFolder = (oldFolderPath: string, newFolderPath: string) => {
    if (!activeTeam) return;
    if (onRenameFolder) {
      onRenameFolder(activeTeam.id, oldFolderPath, newFolderPath);
    }
  };

  const handleDeleteFile = (filePath: string) => {
    if (!activeTeam) return;
    onDeleteFile(activeTeam.id, filePath);
  };

  const handleDeleteFolder = (folderPath: string) => {
    if (!activeTeam) return;
    if (onDeleteFolder) {
      onDeleteFolder(activeTeam.id, folderPath);
    }
  };

  // Device Import Handlers
  const handleDeviceFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeTeam || !e.target.files || e.target.files.length === 0) return;
    const fileList = Array.from(e.target.files) as File[];
    const parsedFiles = await parseUploadedFiles(fileList);
    if (onImportFiles) {
      onImportFiles(activeTeam.id, parsedFiles);
    }
    if (parsedFiles.length > 0) {
      setSelectedFilePath(parsedFiles[0].path);
      setEditorContent(parsedFiles[0].content);
      setOriginalContent(parsedFiles[0].content);
    }
    e.target.value = '';
  };

  const handleDeviceFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!activeTeam || !e.target.files || e.target.files.length === 0) return;
    const fileList = Array.from(e.target.files) as File[];
    const parsedFiles = await parseUploadedFiles(fileList);
    if (onImportFiles) {
      onImportFiles(activeTeam.id, parsedFiles);
    }
    if (parsedFiles.length > 0) {
      setSelectedFilePath(parsedFiles[0].path);
      setEditorContent(parsedFiles[0].content);
      setOriginalContent(parsedFiles[0].content);
    }
    e.target.value = '';
  };

  const handleConfirmAdminCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTeam || !commitMessage.trim()) return;

    // Detect file changes
    const fileChanges: {
      filename: string;
      status: 'added' | 'modified' | 'deleted';
      additions: number;
      deletions: number;
      patch?: string;
    }[] = [];

    const updatedFiles: RepoFile[] = currentRepoFiles.map((file) => {
      if (file.path === selectedFilePath && editorContent !== file.content) {
        const diffResult = generateUnifiedDiff(file.path, file.content, editorContent);

        fileChanges.push({
          filename: file.path,
          status: 'modified',
          additions: diffResult.additions || 1,
          deletions: diffResult.deletions,
          patch: diffResult.patch,
        });

        return {
          ...file,
          content: editorContent,
          updatedAt: new Date().toISOString(),
        };
      }
      return file;
    });

    if (fileChanges.length === 0) {
      fileChanges.push({
        filename: selectedFilePath || 'repository-update',
        status: 'modified',
        additions: 1,
        deletions: 0,
        patch: `--- a/${selectedFilePath}\n+++ b/${selectedFilePath}\n@@ -1,1 +1,1 @@\n+ ${commitMessage}`,
      });
    }

    await onAdminCommit(activeTeam.id, {
      message: commitMessage.trim(),
      authorName: adminAuthorName,
      authorEmail: adminAuthorEmail,
      files: updatedFiles,
      fileChanges,
    });

    setOriginalContent(editorContent);
    setIsCommitModalOpen(false);
    setCommitMessage('');
  };

  const isCurrentFileModified = editorContent !== originalContent;
  const activeFileObj = currentRepoFiles.find((f) => f.path === selectedFilePath);

  if (teams.length === 0) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-12 text-center space-y-4">
        <FolderGit2 className="w-12 h-12 text-gray-300 mx-auto" />
        <h3 className="text-base font-bold text-gray-800">No Student Repositories Available</h3>
        <p className="text-xs text-gray-500 max-w-md mx-auto">
          Create student teams or import them from Excel to automatically scaffold and inspect their code repositories.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hidden File & Folder Inputs */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleDeviceFileUpload}
        multiple
        accept="*/*"
        className="hidden"
      />
      <input
        type="file"
        ref={folderInputRef}
        onChange={handleDeviceFolderUpload}
        {...({ webkitdirectory: '', directory: '' } as any)}
        multiple
        className="hidden"
      />

      {/* Top Header: Team Selector & Project Info */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-xs">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-gray-900">Student Repositories & Code Inspector</h2>
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200">
                  Admin Master Access
                </span>
              </div>
              <p className="text-xs text-gray-500">
                Browse, edit, commit, evaluate, and inspect student code, media & folders across all teams.
              </p>
            </div>
          </div>

          {/* Team Switcher Selector */}
          <div className="flex items-center gap-3 w-full lg:w-auto">
            <label className="text-xs font-semibold text-gray-600 whitespace-nowrap">
              Select Team:
            </label>
            <select
              id="admin-team-repo-select"
              value={activeTeamId}
              onChange={(e) => onSelectTeam(e.target.value)}
              className="w-full lg:w-64 px-3 py-2 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.members?.length || 0} members)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected Team Meta Banner */}
        {activeTeam && (
          <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-gray-600">
              <div>
                <span className="text-gray-400 font-medium">Assigned Project: </span>
                <span className="font-bold text-gray-900">{assignedProject?.title || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Branch: </span>
                <code className="bg-gray-100 px-1.5 py-0.5 rounded text-blue-700 font-mono text-[11px]">
                  {activeTeam.gitBranch || 'main'}
                </code>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Files: </span>
                <span className="font-semibold text-gray-800">{currentRepoFiles.length}</span>
              </div>
              <div>
                <span className="text-gray-400 font-medium">Members: </span>
                <span className="font-semibold text-gray-800">
                  {(activeTeam.members || []).map((m) => m.name).join(', ') || 'None'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeTeam.gitRepoUrl && (
                <button
                  type="button"
                  onClick={() => onSyncTeamRepo(activeTeam)}
                  disabled={syncingTeamId === activeTeam.id}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg border border-gray-200 text-xs font-medium transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingTeamId === activeTeam.id ? 'animate-spin text-blue-600' : ''}`} />
                  <span>{syncingTeamId === activeTeam.id ? 'Syncing...' : 'Sync Remote Git'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 text-xs font-semibold transition-colors"
                title="Import files from device"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                <span>Import Files</span>
              </button>
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg border border-indigo-200 text-xs font-semibold transition-colors"
                title="Import folder from device"
              >
                <FolderPlus className="w-3.5 h-3.5 text-indigo-600" />
                <span>Import Folder</span>
              </button>
              <button
                type="button"
                onClick={() => downloadRepositoryZip(activeTeam, currentRepoFiles)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg border border-gray-200 text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>Download .zip</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Workspace: File Tree (Left) & Code/Media Viewer (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Repository Recursive File Tree */}
        <div className="lg:col-span-4 bg-white border border-[#E5E7EB] rounded-2xl p-4 shadow-xs">
          <RepoFileTree
            files={currentRepoFiles}
            selectedFilePath={selectedFilePath}
            onSelectFile={handleSelectFile}
            onCreateFile={handleCreateFile}
            onCreateFolder={handleCreateFolder}
            onRenameFile={handleRenameFile}
            onRenameFolder={handleRenameFolder}
            onDeleteFile={handleDeleteFile}
            onDeleteFolder={handleDeleteFolder}
            onImportFilesClick={() => fileInputRef.current?.click()}
            onImportFolderClick={() => folderInputRef.current?.click()}
          />
        </div>

        {/* Right: Code Editor & Media Viewer */}
        <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-[560px]">
          <MediaAndCodeViewer
            currentFile={activeFileObj}
            editorContent={editorContent}
            originalContent={originalContent}
            hasUnsavedChanges={isCurrentFileModified}
            showDiffView={showDiffView}
            onContentChange={setEditorContent}
            onToggleDiff={() => setShowDiffView(!showDiffView)}
            onSaveBuffer={handleSaveBuffer}
            onSubmitWork={() => setIsCommitModalOpen(true)}
            submitButtonText="Commit & Grade"
          />
        </div>
      </div>

      {/* Commit & Grade Modal */}
      {isCommitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Commit to {activeTeam?.name} Repository</h3>
                <p className="text-xs text-gray-500">Record changes and automatically trigger LLM code grading.</p>
              </div>
            </div>

            <form onSubmit={handleConfirmAdminCommit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Commit Message
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. feat(admin): instructor patch and algorithmic refactor"
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Author Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminAuthorName}
                    onChange={(e) => setAdminAuthorName(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Author Email
                  </label>
                  <input
                    type="email"
                    required
                    value={adminAuthorEmail}
                    onChange={(e) => setAdminAuthorEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-800 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" /> Automated AI Grading Enabled
                </div>
                <p className="text-[11px] text-blue-700">
                  This commit will be evaluated out of 5.0 by the configured local LLM ({llmConfig.modelName}) with detailed diff analysis.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCommitModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs"
                >
                  Stage & Commit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
