import React, { useState } from 'react';
import { RepoFile } from '../types';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  FilePlus,
  FileCode,
  FileText,
  Image,
  Video,
  Music,
  File,
  FileArchive,
  Edit2,
  Trash2,
  ChevronRight,
  ChevronDown,
  Upload,
  Plus,
  Search,
} from 'lucide-react';

interface FileNode {
  name: string;
  path: string;
  isFolder: boolean;
  file?: RepoFile;
  children: Record<string, FileNode>;
}

interface RepoFileTreeProps {
  files: RepoFile[];
  selectedFilePath: string;
  onSelectFile: (file: RepoFile) => void;
  onCreateFile: (path: string, content: string) => void;
  onCreateFolder: (folderPath: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
  onRenameFolder: (oldFolderPath: string, newFolderPath: string) => void;
  onDeleteFile: (filePath: string) => void;
  onDeleteFolder: (folderPath: string) => void;
  onImportFilesClick: () => void;
  onImportFolderClick: () => void;
}

export const RepoFileTree: React.FC<RepoFileTreeProps> = ({
  files,
  selectedFilePath,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onRenameFile,
  onRenameFolder,
  onDeleteFile,
  onDeleteFolder,
  onImportFilesClick,
  onImportFolderClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});

  // Modals / Dialog states
  const [newFileDialog, setNewFileDialog] = useState<{ open: boolean; parentFolder: string }>({
    open: false,
    parentFolder: '',
  });
  const [newFileName, setNewFileName] = useState('');
  const [newFolderDialog, setNewFolderDialog] = useState<{ open: boolean; parentFolder: string }>({
    open: false,
    parentFolder: '',
  });
  const [newFolderName, setNewFolderName] = useState('');
  const [renameDialog, setRenameDialog] = useState<{
    open: boolean;
    isFolder: boolean;
    oldPath: string;
    newName: string;
  }>({
    open: false,
    isFolder: false,
    oldPath: '',
    newName: '',
  });

  const toggleFolder = (folderPath: string) => {
    setCollapsedFolders((prev) => ({
      ...prev,
      [folderPath]: !prev[folderPath],
    }));
  };

  // Build tree from flat files
  const rootNode: FileNode = {
    name: 'root',
    path: '',
    isFolder: true,
    children: {},
  };

  const filteredFiles = files.filter((f) =>
    f.path.toLowerCase().includes(searchQuery.toLowerCase())
  );

  filteredFiles.forEach((file) => {
    const parts = file.path.split('/');
    let currentNode = rootNode;

    parts.forEach((part, index) => {
      const isLast = index === parts.length - 1;
      const currentPath = parts.slice(0, index + 1).join('/');

      if (isLast) {
        currentNode.children[part] = {
          name: part,
          path: currentPath,
          isFolder: false,
          file,
          children: {},
        };
      } else {
        if (!currentNode.children[part]) {
          currentNode.children[part] = {
            name: part,
            path: currentPath,
            isFolder: true,
            children: {},
          };
        }
        currentNode = currentNode.children[part];
      }
    });
  });

  // Helper to pick file icon
  const getFileIcon = (file: RepoFile, isSelected: boolean) => {
    const ext = file.path.split('.').pop()?.toLowerCase() || '';
    const colorClass = isSelected ? 'text-white' : '';

    if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp'].includes(ext) || file.mimeType?.startsWith('image/')) {
      return <Image className={`w-3.5 h-3.5 shrink-0 ${colorClass || 'text-amber-500'}`} />;
    }
    if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext) || file.mimeType?.startsWith('video/')) {
      return <Video className={`w-3.5 h-3.5 shrink-0 ${colorClass || 'text-purple-500'}`} />;
    }
    if (['mp3', 'wav', 'aac', 'flac'].includes(ext) || file.mimeType?.startsWith('audio/')) {
      return <Music className={`w-3.5 h-3.5 shrink-0 ${colorClass || 'text-pink-500'}`} />;
    }
    if (['zip', 'tar', 'gz', 'rar'].includes(ext) || file.mimeType?.includes('zip')) {
      return <FileArchive className={`w-3.5 h-3.5 shrink-0 ${colorClass || 'text-emerald-500'}`} />;
    }
    if (['md', 'txt', 'pdf'].includes(ext)) {
      return <FileText className={`w-3.5 h-3.5 shrink-0 ${colorClass || 'text-emerald-600'}`} />;
    }
    return <FileCode className={`w-3.5 h-3.5 shrink-0 ${colorClass || 'text-blue-600'}`} />;
  };

  // Submission handlers for dialogs
  const handleConfirmCreateFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;
    const cleanName = newFileName.trim().replace(/^\/+/, '');
    const fullPath = newFileDialog.parentFolder ? `${newFileDialog.parentFolder}/${cleanName}` : cleanName;
    onCreateFile(fullPath, '');
    setNewFileDialog({ open: false, parentFolder: '' });
    setNewFileName('');
  };

  const handleConfirmCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    const cleanFolder = newFolderName.trim().replace(/^\/+|\/+$/g, '');
    const fullFolderPath = newFolderDialog.parentFolder ? `${newFolderDialog.parentFolder}/${cleanFolder}` : cleanFolder;
    onCreateFolder(fullFolderPath);
    setNewFolderDialog({ open: false, parentFolder: '' });
    setNewFolderName('');
  };

  const handleConfirmRename = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameDialog.newName.trim() || renameDialog.newName === renameDialog.oldPath) return;

    if (renameDialog.isFolder) {
      // If user typed a new folder name (e.g. "components" -> "views")
      const parentParts = renameDialog.oldPath.split('/');
      parentParts.pop();
      const parentPrefix = parentParts.length > 0 ? parentParts.join('/') + '/' : '';
      const newFolderPath = `${parentPrefix}${renameDialog.newName.trim().replace(/^\/+|\/+$/g, '')}`;
      onRenameFolder(renameDialog.oldPath, newFolderPath);
    } else {
      const parentParts = renameDialog.oldPath.split('/');
      parentParts.pop();
      const parentPrefix = parentParts.length > 0 ? parentParts.join('/') + '/' : '';
      const newFilePath = `${parentPrefix}${renameDialog.newName.trim().replace(/^\/+/, '')}`;
      onRenameFile(renameDialog.oldPath, newFilePath);
    }

    setRenameDialog({ open: false, isFolder: false, oldPath: '', newName: '' });
  };

  // Render tree node recursively
  const renderNode = (node: FileNode, depth = 0) => {
    const isFolder = node.isFolder;
    const isCollapsed = collapsedFolders[node.path];
    const isSelected = !isFolder && node.file?.path === selectedFilePath;

    if (isFolder) {
      return (
        <div key={node.path || 'root'} className="space-y-0.5">
          {node.path && (
            <div
              className={`group px-2 py-1.5 rounded-lg text-xs cursor-pointer flex items-center justify-between transition-colors hover:bg-gray-100/80 text-gray-800 ${
                depth > 0 ? 'ml-' + Math.min(depth * 2, 6) : ''
              }`}
              style={{ paddingLeft: `${Math.max(8, depth * 12)}px` }}
              onClick={() => toggleFolder(node.path)}
            >
              <div className="flex items-center gap-1.5 truncate">
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                )}
                {isCollapsed ? (
                  <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <FolderOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
                <span className="font-semibold font-mono text-[11px] truncate text-gray-800">
                  {node.name}
                </span>
              </div>

              {/* Folder quick actions */}
              <div
                className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setNewFileDialog({ open: true, parentFolder: node.path })}
                  className="p-1 text-gray-500 hover:text-blue-600 hover:bg-gray-200 rounded"
                  title={`New file in ${node.name}/`}
                >
                  <FilePlus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setNewFolderDialog({ open: true, parentFolder: node.path })}
                  className="p-1 text-gray-500 hover:text-blue-600 hover:bg-gray-200 rounded"
                  title={`New subfolder in ${node.name}/`}
                >
                  <FolderPlus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRenameDialog({
                      open: true,
                      isFolder: true,
                      oldPath: node.path,
                      newName: node.name,
                    })
                  }
                  className="p-1 text-gray-500 hover:text-amber-600 hover:bg-gray-200 rounded"
                  title={`Rename folder "${node.name}"`}
                >
                  <Edit2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        `Are you sure you want to delete folder "${node.path}" and all files inside it?`
                      )
                    ) {
                      onDeleteFolder(node.path);
                    }
                  }}
                  className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded"
                  title={`Delete folder "${node.name}"`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}

          {/* Children */}
          {(!node.path || !isCollapsed) && (
            <div className="space-y-0.5">
              {Object.values(node.children)
                .sort((a, b) => {
                  if (a.isFolder && !b.isFolder) return -1;
                  if (!a.isFolder && b.isFolder) return 1;
                  return a.name.localeCompare(b.name);
                })
                .map((child) => renderNode(child, node.path ? depth + 1 : depth))}
            </div>
          )}
        </div>
      );
    }

    // File Node
    return (
      <div
        key={node.path}
        onClick={() => node.file && onSelectFile(node.file)}
        className={`group px-2 py-1.5 rounded-lg text-xs cursor-pointer flex items-center justify-between transition-colors ${
          isSelected
            ? 'bg-blue-600 text-white font-semibold'
            : 'text-gray-700 hover:bg-gray-200/70'
        }`}
        style={{ paddingLeft: `${Math.max(8, depth * 12)}px` }}
      >
        <div className="flex items-center gap-2 truncate">
          {node.file && getFileIcon(node.file, isSelected)}
          <span className="truncate font-mono text-[11px]">{node.name}</span>
          {node.file?.isBinary && (
            <span
              className={`text-[9px] px-1 py-0.2 rounded font-sans uppercase font-bold tracking-wider ${
                isSelected ? 'bg-blue-700 text-blue-100' : 'bg-gray-200 text-gray-600'
              }`}
            >
              media
            </span>
          )}
        </div>

        {/* File quick actions */}
        <div
          className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              setRenameDialog({
                open: true,
                isFolder: false,
                oldPath: node.path,
                newName: node.name,
              })
            }
            className={`p-1 rounded transition-colors ${
              isSelected
                ? 'text-blue-100 hover:text-white hover:bg-blue-700'
                : 'text-gray-400 hover:text-amber-600 hover:bg-gray-300/50'
            }`}
            title="Rename file"
          >
            <Edit2 className="w-3 h-3" />
          </button>
          {files.length > 1 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Delete file "${node.path}"?`)) {
                  onDeleteFile(node.path);
                }
              }}
              className={`p-1 rounded transition-colors ${
                isSelected
                  ? 'text-blue-100 hover:text-white hover:bg-red-500/80'
                  : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
              }`}
              title="Delete file"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      {/* File Tree Header */}
      <div className="flex items-center justify-between pb-1 border-b border-gray-200">
        <div className="flex items-center gap-1.5">
          <Folder className="w-3.5 h-3.5 text-blue-600" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-600">
            Explorer
          </span>
          <span className="text-[10px] bg-gray-200 text-gray-700 px-1.5 py-0.2 rounded font-mono font-bold">
            {files.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setNewFileDialog({ open: true, parentFolder: '' })}
            className="p-1 rounded text-gray-500 hover:text-blue-600 hover:bg-gray-200 transition-colors"
            title="New File in root"
          >
            <FilePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setNewFolderDialog({ open: true, parentFolder: '' })}
            className="p-1 rounded text-gray-500 hover:text-blue-600 hover:bg-gray-200 transition-colors"
            title="New Folder in root"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search Input */}
      {files.length > 5 && (
        <div className="relative">
          <Search className="w-3 h-3 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files..."
            className="w-full pl-7 pr-2 py-1 bg-white border border-gray-200 rounded-md text-[11px] font-mono focus:outline-none focus:border-blue-500 placeholder-gray-400"
          />
        </div>
      )}

      {/* Files Tree List */}
      <div className="flex-1 overflow-y-auto max-h-[380px] space-y-0.5 pr-1">
        {files.length === 0 ? (
          <div className="p-4 text-center text-xs text-gray-400 border border-dashed border-gray-200 rounded-lg">
            No files in workspace (0 files).
          </div>
        ) : (
          renderNode(rootNode)
        )}
      </div>

      {/* Import & Actions Bottom Group */}
      <div className="pt-2 border-t border-gray-200/80 space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setNewFileDialog({ open: true, parentFolder: '' })}
            className="py-1.5 px-2 bg-white border border-gray-200 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50/30 rounded-lg text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1 transition-colors shadow-2xs"
          >
            <Plus className="w-3 h-3 text-blue-600" /> File
          </button>
          <button
            type="button"
            onClick={() => setNewFolderDialog({ open: true, parentFolder: '' })}
            className="py-1.5 px-2 bg-white border border-gray-200 hover:border-amber-300 hover:text-amber-600 hover:bg-amber-50/30 rounded-lg text-[11px] font-semibold text-gray-700 flex items-center justify-center gap-1 transition-colors shadow-2xs"
          >
            <FolderPlus className="w-3 h-3 text-amber-500" /> Folder
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            id="btn-import-files"
            onClick={onImportFilesClick}
            className="py-1.5 px-2 bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/50 rounded-lg text-[11px] font-semibold text-indigo-700 flex items-center justify-center gap-1 transition-colors shadow-2xs"
            title="Import code, images, video, or archive files"
          >
            <Upload className="w-3 h-3 text-indigo-600" /> Files
          </button>
          <button
            type="button"
            id="btn-import-folder"
            onClick={onImportFolderClick}
            className="py-1.5 px-2 bg-white border border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/50 rounded-lg text-[11px] font-semibold text-indigo-700 flex items-center justify-center gap-1 transition-colors shadow-2xs"
            title="Import an entire folder directory from your computer"
          >
            <FolderOpen className="w-3 h-3 text-indigo-600" /> Folder
          </button>
        </div>
      </div>

      {/* --- Modal: New File Dialog --- */}
      {newFileDialog.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCreateFile}
            className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-sm w-full p-5 space-y-4 animate-scaleUp"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <FilePlus className="w-4 h-4 text-blue-600" />
                <span>New File</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewFileDialog({ open: false, parentFolder: '' })}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            {newFileDialog.parentFolder && (
              <div className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded border border-gray-100 font-mono">
                Inside: <span className="font-semibold text-blue-600">{newFileDialog.parentFolder}/</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                File Name / Path:
              </label>
              <input
                type="text"
                autoFocus
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="e.g. index.ts, styles.css, app.py"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setNewFileDialog({ open: false, parentFolder: '' })}
                className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newFileName.trim()}
                className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
              >
                Create File
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- Modal: New Folder Dialog --- */}
      {newFolderDialog.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCreateFolder}
            className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-sm w-full p-5 space-y-4 animate-scaleUp"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <FolderPlus className="w-4 h-4 text-amber-500" />
                <span>New Folder</span>
              </h3>
              <button
                type="button"
                onClick={() => setNewFolderDialog({ open: false, parentFolder: '' })}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            {newFolderDialog.parentFolder && (
              <div className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded border border-gray-100 font-mono">
                Inside: <span className="font-semibold text-amber-600">{newFolderDialog.parentFolder}/</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Folder Name / Relative Path:
              </label>
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="e.g. assets, components, utils"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setNewFolderDialog({ open: false, parentFolder: '' })}
                className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newFolderName.trim()}
                className="px-3.5 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg disabled:opacity-50"
              >
                Create Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* --- Modal: Rename Dialog (File or Folder) --- */}
      {renameDialog.open && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmRename}
            className="bg-white rounded-xl shadow-xl border border-gray-200 max-w-sm w-full p-5 space-y-4 animate-scaleUp"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-blue-600" />
                <span>Rename {renameDialog.isFolder ? 'Folder' : 'File'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setRenameDialog({ open: false, isFolder: false, oldPath: '', newName: '' })}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded border border-gray-100 font-mono">
              Current: <span className="font-semibold text-gray-800">{renameDialog.oldPath}</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                New Name:
              </label>
              <input
                type="text"
                autoFocus
                value={renameDialog.newName}
                onChange={(e) => setRenameDialog((prev) => ({ ...prev, newName: e.target.value }))}
                placeholder="Enter new name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs font-mono focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setRenameDialog({ open: false, isFolder: false, oldPath: '', newName: '' })}
                className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!renameDialog.newName.trim() || renameDialog.newName === renameDialog.oldPath}
                className="px-3.5 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
              >
                Rename
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
