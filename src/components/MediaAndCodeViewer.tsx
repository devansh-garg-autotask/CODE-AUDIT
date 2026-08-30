import React, { useState } from 'react';
import { RepoFile } from '../types';
import {
  FileCode2,
  Image as ImageIcon,
  Video as VideoIcon,
  Music as MusicIcon,
  FileText,
  FileArchive,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  Save,
  Send,
  Sparkles,
  CheckCircle2,
  Layers,
  Maximize2,
} from 'lucide-react';
import { generateUnifiedDiff } from '../utils/diffUtils';

interface MediaAndCodeViewerProps {
  currentFile: RepoFile | null;
  editorContent: string;
  originalContent: string;
  hasUnsavedChanges: boolean;
  showDiffView: boolean;
  onContentChange: (newContent: string) => void;
  onToggleDiff: () => void;
  onSaveBuffer: () => void;
  onSubmitWork?: () => void;
  submitButtonText?: string;
  readOnly?: boolean;
}

export const MediaAndCodeViewer: React.FC<MediaAndCodeViewerProps> = ({
  currentFile,
  editorContent,
  originalContent,
  hasUnsavedChanges,
  showDiffView,
  onContentChange,
  onToggleDiff,
  onSaveBuffer,
  onSubmitWork,
  submitButtonText = 'Submit Work',
  readOnly = false,
}) => {
  const [imageZoom, setImageZoom] = useState<number>(1);
  const [imageDetails, setImageDetails] = useState<{ width: number; height: number } | null>(null);

  if (!currentFile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 min-h-[440px] bg-gray-50/40 text-gray-500">
        <FileCode2 className="w-12 h-12 text-gray-300" />
        <div className="text-sm font-semibold text-gray-700">No File Selected</div>
        <p className="text-xs text-gray-400 max-w-sm">
          Select a file from the repository explorer or click "Import Files" / "Import Folder" to add code, images, videos, and project assets.
        </p>
      </div>
    );
  }

  const ext = currentFile.path.split('.').pop()?.toLowerCase() || '';
  const mime = currentFile.mimeType || '';
  const isImage =
    ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'bmp', 'avif'].includes(ext) ||
    mime.startsWith('image/') ||
    currentFile.content?.startsWith('data:image/');
  const isVideo =
    ['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext) ||
    mime.startsWith('video/') ||
    currentFile.content?.startsWith('data:video/');
  const isAudio =
    ['mp3', 'wav', 'aac', 'flac'].includes(ext) ||
    mime.startsWith('audio/') ||
    currentFile.content?.startsWith('data:audio/');
  const isPdf = ext === 'pdf' || mime === 'application/pdf' || currentFile.content?.startsWith('data:application/pdf');
  const isBinaryOther = currentFile.isBinary && !isImage && !isVideo && !isAudio && !isPdf;

  const handleDownloadFile = () => {
    const link = document.createElement('a');
    link.href = currentFile.content;
    link.download = currentFile.name || currentFile.path.split('/').pop() || 'file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Format file size
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'Unknown size';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Top Header Bar */}
      <div className="px-4 py-2.5 border-b border-[#E5E7EB] bg-gray-50/70 flex flex-wrap items-center justify-between gap-2 text-xs">
        {/* File Path & Type Badge */}
        <div className="flex items-center gap-2 truncate">
          <span className="font-mono text-gray-800 font-semibold flex items-center gap-1.5 truncate">
            {isImage && <ImageIcon className="w-4 h-4 text-amber-500 shrink-0" />}
            {isVideo && <VideoIcon className="w-4 h-4 text-purple-500 shrink-0" />}
            {isAudio && <MusicIcon className="w-4 h-4 text-pink-500 shrink-0" />}
            {isPdf && <FileText className="w-4 h-4 text-emerald-600 shrink-0" />}
            {!isImage && !isVideo && !isAudio && !isPdf && (
              <FileCode2 className="w-4 h-4 text-blue-600 shrink-0" />
            )}
            <span className="truncate">{currentFile.path}</span>
          </span>

          {currentFile.isBinary ? (
            <span className="text-[10px] font-semibold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full uppercase">
              {ext.toUpperCase()} Asset
            </span>
          ) : (
            <span className="text-[10px] font-mono font-medium text-gray-500 bg-gray-200/80 px-2 py-0.5 rounded">
              {currentFile.language || ext || 'text'}
            </span>
          )}

          {hasUnsavedChanges && !currentFile.isBinary && (
            <span className="text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded animate-pulse">
              Unsaved Changes
            </span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Download button for media / binary files */}
          {(currentFile.isBinary || isImage || isVideo || isAudio || isPdf) && (
            <button
              type="button"
              onClick={handleDownloadFile}
              className="px-2.5 py-1 rounded text-xs font-medium bg-white border border-[#E5E7EB] hover:bg-gray-50 text-gray-700 flex items-center gap-1 transition-colors shadow-2xs"
              title="Download file to computer"
            >
              <Download className="w-3.5 h-3.5 text-gray-500" />
              <span>Download</span>
            </button>
          )}

          {/* Diff Preview button for text code files */}
          {!currentFile.isBinary && (
            <button
              type="button"
              onClick={onToggleDiff}
              className={`px-2.5 py-1 rounded text-xs font-medium border flex items-center gap-1 transition-colors ${
                showDiffView
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'bg-white text-gray-600 border-[#E5E7EB] hover:bg-gray-50'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{showDiffView ? 'Hide Diff' : 'Preview Diff'}</span>
            </button>
          )}

          {/* Save Buffer button for text files */}
          {!readOnly && !currentFile.isBinary && (
            <button
              type="button"
              onClick={onSaveBuffer}
              disabled={!hasUnsavedChanges}
              className="px-3 py-1 bg-white border border-[#E5E7EB] hover:bg-gray-50 text-gray-700 disabled:opacity-40 font-medium rounded text-xs flex items-center gap-1 transition-colors"
            >
              <Save className="w-3.5 h-3.5" /> Save Buffer
            </button>
          )}

          {/* Submit Work button */}
          {!readOnly && onSubmitWork && (
            <button
              type="button"
              onClick={onSubmitWork}
              className="px-3.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded text-xs flex items-center gap-1 transition-colors shadow-2xs"
            >
              <Send className="w-3.5 h-3.5" /> {submitButtonText}
            </button>
          )}
        </div>
      </div>

      {/* Main Content Viewer Area */}
      <div className="flex-1 flex flex-col min-h-[440px] overflow-auto">
        {/* 1. Image Viewer */}
        {isImage && (
          <div className="flex-1 flex flex-col items-center justify-between p-6 bg-gray-900/95 text-white">
            {/* Image Toolbar */}
            <div className="w-full flex items-center justify-between pb-3 border-b border-gray-800 text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <span className="text-gray-300 font-mono">{currentFile.name}</span>
                {imageDetails && (
                  <span className="text-[11px] bg-gray-800 px-2 py-0.5 rounded text-gray-400">
                    {imageDetails.width} × {imageDetails.height} px
                  </span>
                )}
                <span className="text-[11px] bg-gray-800 px-2 py-0.5 rounded text-gray-400">
                  {formatFileSize(currentFile.sizeBytes || currentFile.content.length)}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-gray-800 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.max(0.2, z - 0.2))}
                  className="p-1 hover:bg-gray-700 rounded text-gray-300 hover:text-white"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1 text-[11px] font-mono text-gray-300">
                  {Math.round(imageZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setImageZoom((z) => Math.min(4, z + 0.2))}
                  className="p-1 hover:bg-gray-700 rounded text-gray-300 hover:text-white"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setImageZoom(1)}
                  className="p-1 hover:bg-gray-700 rounded text-gray-300 hover:text-white ml-1"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Canvas Stage */}
            <div className="flex-1 flex items-center justify-center overflow-auto p-4 w-full min-h-[340px]">
              <div
                className="transition-transform duration-150 p-2 bg-[radial-gradient(#333_1px,transparent_1px)] [background-size:16px_16px] rounded-lg border border-gray-800"
                style={{ transform: `scale(${imageZoom})` }}
              >
                <img
                  src={currentFile.content}
                  alt={currentFile.name}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setImageDetails({ width: img.naturalWidth, height: img.naturalHeight });
                  }}
                  className="max-h-[380px] max-w-full object-contain rounded shadow-lg select-none"
                />
              </div>
            </div>

            <div className="text-[11px] text-gray-500 pt-2">
              Image asset loaded directly from repository workspace.
            </div>
          </div>
        )}

        {/* 2. Video Player */}
        {isVideo && (
          <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gray-950 text-white space-y-4">
            <div className="w-full max-w-2xl bg-black rounded-xl overflow-hidden shadow-2xl border border-gray-800">
              <video
                src={currentFile.content}
                controls
                className="w-full max-h-[420px] bg-black"
              >
                Your browser does not support video playback.
              </video>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span className="font-mono">{currentFile.name}</span>
              <span>{formatFileSize(currentFile.sizeBytes)}</span>
              <span className="uppercase text-[10px] bg-purple-900/60 text-purple-300 px-2 py-0.5 rounded font-semibold">
                Video Media
              </span>
            </div>
          </div>
        )}

        {/* 3. Audio Player */}
        {isAudio && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gray-900 text-white space-y-6">
            <div className="w-20 h-20 rounded-full bg-pink-500/20 text-pink-400 flex items-center justify-center animate-pulse">
              <MusicIcon className="w-10 h-10" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="font-bold text-sm text-gray-200">{currentFile.name}</h4>
              <p className="text-xs text-gray-400 font-mono">{formatFileSize(currentFile.sizeBytes)}</p>
            </div>
            <div className="w-full max-w-md bg-gray-800/80 p-4 rounded-xl border border-gray-700 shadow-xl">
              <audio src={currentFile.content} controls className="w-full" />
            </div>
          </div>
        )}

        {/* 4. PDF Document Viewer */}
        {isPdf && (
          <div className="flex-1 flex flex-col h-full bg-gray-100 p-4">
            <object
              data={currentFile.content}
              type="application/pdf"
              className="w-full flex-1 min-h-[440px] rounded-lg border border-gray-300 bg-white"
            >
              <div className="p-8 text-center space-y-3">
                <FileText className="w-10 h-10 text-gray-400 mx-auto" />
                <div className="text-sm font-semibold text-gray-700">PDF Document: {currentFile.name}</div>
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold"
                >
                  Download PDF to View
                </button>
              </div>
            </object>
          </div>
        )}

        {/* 5. Other Generic Binary File */}
        {isBinaryOther && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4 bg-gray-50/50">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shadow-xs">
              <FileArchive className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-gray-900">{currentFile.name}</h4>
              <p className="text-xs text-gray-500 font-mono">
                {currentFile.path} • {formatFileSize(currentFile.sizeBytes)}
              </p>
            </div>
            <div className="p-4 bg-white border border-[#E5E7EB] rounded-xl max-w-md text-xs text-gray-600 text-left space-y-2 shadow-2xs">
              <div className="flex justify-between">
                <span className="text-gray-400">File Format:</span>
                <span className="font-mono font-semibold uppercase">{ext}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">MIME Type:</span>
                <span className="font-mono">{mime || 'application/octet-stream'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Storage:</span>
                <span className="text-emerald-700 font-semibold">Git Repository Workspace</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadFile}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Download className="w-4 h-4" /> Download Binary Asset
            </button>
          </div>
        )}

        {/* 6. Diff Preview View */}
        {!currentFile.isBinary && showDiffView && (
          <div className="p-4 bg-gray-900 text-gray-200 font-mono text-xs overflow-auto flex-1 max-h-[480px]">
            <div className="text-gray-400 pb-2 mb-2 border-b border-gray-800 text-[11px] flex items-center justify-between">
              <span>
                Unified Diff for <strong className="text-blue-400">{currentFile.path}</strong>
              </span>
              <span className="text-gray-500">Uncommitted Buffer vs Original Git</span>
            </div>
            <pre className="whitespace-pre font-mono leading-relaxed">
              {generateUnifiedDiff(currentFile.path, originalContent, editorContent).patch}
            </pre>
          </div>
        )}

        {/* 7. Code Text Editor */}
        {!currentFile.isBinary && !showDiffView && (
          <div className="relative flex-1 flex flex-col min-h-[440px]">
            <textarea
              id="code-editor-textarea"
              value={editorContent}
              onChange={(e) => onContentChange(e.target.value)}
              readOnly={readOnly}
              placeholder="Write or edit code here, or drop files/folders..."
              spellCheck={false}
              className="w-full flex-1 p-4 font-mono text-xs text-gray-900 bg-white resize-none focus:outline-none leading-relaxed border-none min-h-[440px]"
            />
          </div>
        )}
      </div>

      {/* Editor / Viewer Footer */}
      <div className="px-4 py-2 border-t border-[#E5E7EB] bg-gray-50 text-[11px] text-gray-500 flex items-center justify-between">
        <span>
          {currentFile.isBinary ? (
            <span>Binary Media File • {formatFileSize(currentFile.sizeBytes)}</span>
          ) : (
            <span>
              Lines: {editorContent ? editorContent.split('\n').length : 0} • Characters: {editorContent.length}
            </span>
          )}
        </span>
        <span className="font-mono text-gray-600">
          Mode: <strong className="text-gray-800">{currentFile.language || ext || 'text'}</strong>
        </span>
      </div>
    </div>
  );
};
