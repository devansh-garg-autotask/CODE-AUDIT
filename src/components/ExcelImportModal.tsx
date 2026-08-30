import React, { useState, useRef } from 'react';
import { Team, Project, Milestone } from '../types';
import {
  downloadTeamsProjectsTemplate,
  downloadMilestonesTemplate,
  parseTeamsProjectsExcel,
  parseMilestonesExcel,
} from '../utils/excelUtils';
import {
  FileSpreadsheet,
  Download,
  UploadCloud,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Users,
  Flag,
  FileCheck,
} from 'lucide-react';

interface ExcelImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingProjects: Project[];
  onImportTeamsAndProjects: (imported: Array<{ team: Team; project?: Project }>) => void;
  onImportMilestones: (imported: Milestone[]) => void;
}

export const ExcelImportModal: React.FC<ExcelImportModalProps> = ({
  isOpen,
  onClose,
  existingProjects,
  onImportTeamsAndProjects,
  onImportMilestones,
}) => {
  const [activeTab, setActiveTab] = useState<'teams' | 'milestones'>('teams');
  const [file, setFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedData, setParsedData] = useState<any>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleReset = () => {
    setFile(null);
    setParsedData(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTabChange = (tab: 'teams' | 'milestones') => {
    setActiveTab(tab);
    handleReset();
  };

  const handleFile = async (uploadedFile: File) => {
    setFile(uploadedFile);
    setIsParsing(true);
    setParsedData(null);

    try {
      if (activeTab === 'teams') {
        const result = await parseTeamsProjectsExcel(uploadedFile);
        setParsedData(result);
      } else {
        const result = await parseMilestonesExcel(uploadedFile, existingProjects);
        setParsedData(result);
      }
    } catch (err: any) {
      setParsedData({
        success: false,
        importedCount: 0,
        items: [],
        errors: [{ row: 0, message: err.message || 'Failed to read Excel file' }],
        warnings: [],
      });
    } finally {
      setIsParsing(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedData || !parsedData.items) return;

    if (activeTab === 'teams') {
      onImportTeamsAndProjects(parsedData.items);
    } else {
      onImportMilestones(parsedData.items);
    }
    onClose();
  };

  return (
    <div id="excel-import-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="excel-import-modal-card" className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#E5E7EB]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center font-bold border border-green-100">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">Excel Batch Import</h2>
              <p className="text-xs text-gray-500">
                Import Teams, Student Members, Projects, and Milestones via spreadsheet
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-sm font-semibold p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-3 border-b border-[#E5E7EB] flex items-center justify-between">
          <div className="flex gap-2">
            <button
              id="tab-import-teams"
              onClick={() => handleTabChange('teams')}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                activeTab === 'teams'
                  ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-md'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              1. Teams, Members & Projects
            </button>
            <button
              id="tab-import-milestones"
              onClick={() => handleTabChange('milestones')}
              className={`flex items-center gap-2 px-3 py-2 text-xs font-semibold border-b-2 transition-all ${
                activeTab === 'milestones'
                  ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-md'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              <Flag className="w-3.5 h-3.5" />
              2. Project Milestones & Deadlines
            </button>
          </div>

          <button
            id="btn-download-template"
            type="button"
            onClick={activeTab === 'teams' ? downloadTeamsProjectsTemplate : downloadMilestonesTemplate}
            className="flex items-center gap-1.5 text-xs text-gray-700 font-semibold px-2.5 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-md border border-[#E5E7EB] transition-colors mb-1.5"
          >
            <Download className="w-3.5 h-3.5 text-gray-500" />
            Download Template (.xlsx)
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* File Upload Dropzone */}
          {!parsedData ? (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                dragActive
                  ? 'border-blue-500 bg-blue-50/50'
                  : 'border-[#E5E7EB] hover:border-gray-400 bg-gray-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFile(e.target.files[0]);
                  }
                }}
              />
              <div className="w-12 h-12 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3 border border-blue-100">
                <UploadCloud className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-gray-900 text-sm mb-1">
                Drag and drop your Excel file here, or click to browse
              </h3>
              <p className="text-xs text-gray-500 max-w-sm mb-3">
                Supports Microsoft Excel (.xlsx, .xls) and standard CSV files.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                <span>Matching format: {activeTab === 'teams' ? 'Teams & Projects' : 'Milestones'}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Info Bar */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-[#E5E7EB]">
                <div className="flex items-center gap-2.5">
                  <FileCheck className="w-4 h-4 text-green-600" />
                  <div>
                    <span className="font-semibold text-gray-900 text-xs">{file?.name}</span>
                    <span className="text-[11px] text-gray-500 ml-2">
                      ({parsedData.importedCount} {activeTab === 'teams' ? 'teams' : 'milestones'} parsed)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs text-gray-600 hover:text-gray-900 font-semibold px-2 py-1 rounded hover:bg-gray-200"
                >
                  Choose Different File
                </button>
              </div>

              {/* Status & Errors/Warnings */}
              {parsedData.errors && parsedData.errors.length > 0 && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    {parsedData.errors.length} Validation Errors Encountered:
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-red-700 max-h-24 overflow-y-auto">
                    {parsedData.errors.map((err: any, idx: number) => (
                      <li key={idx}>
                        Row {err.row}: {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {parsedData.warnings && parsedData.warnings.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    {parsedData.warnings.length} Warnings / Auto-adjustments:
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-700 max-h-20 overflow-y-auto">
                    {parsedData.warnings.slice(0, 3).map((w: any, idx: number) => (
                      <li key={idx}>
                        Row {w.row}: {w.message}
                      </li>
                    ))}
                    {parsedData.warnings.length > 3 && (
                      <li>...and {parsedData.warnings.length - 3} more minor notices</li>
                    )}
                  </ul>
                </div>
              )}

              {/* Preview Table */}
              <div className="border border-[#E5E7EB] rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-gray-50 text-gray-600 font-semibold sticky top-0 border-b border-[#E5E7EB]">
                    {activeTab === 'teams' ? (
                      <tr>
                        <th className="p-2.5">Team Name</th>
                        <th className="p-2.5">Project Title</th>
                        <th className="p-2.5">Members</th>
                        <th className="p-2.5">Git Repo</th>
                      </tr>
                    ) : (
                      <tr>
                        <th className="p-2.5">Milestone</th>
                        <th className="p-2.5">Assigned Project</th>
                        <th className="p-2.5">Deadline</th>
                        <th className="p-2.5">Weight</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] text-gray-700">
                    {activeTab === 'teams' ? (
                      parsedData.items.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="p-2.5 font-semibold text-gray-900">{item.team.name}</td>
                          <td className="p-2.5">{item.project?.title || 'Unassigned'}</td>
                          <td className="p-2.5">
                            {item.team.members.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {item.team.members.map((m: any, mIdx: number) => (
                                  <span
                                    key={mIdx}
                                    className="px-1.5 py-0.5 rounded bg-gray-100 text-[10px] text-gray-700 font-medium"
                                  >
                                    {m.name}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-gray-400 italic">No members listed</span>
                            )}
                          </td>
                          <td className="p-2.5 font-mono text-[11px] text-gray-500 truncate max-w-xs">
                            {item.team.gitRepoUrl || 'N/A'}
                          </td>
                        </tr>
                      ))
                    ) : (
                      parsedData.items.map((item: any, idx: number) => {
                        const matchedProj = existingProjects.find((p) => p.id === item.projectId);
                        return (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="p-2.5 font-semibold text-gray-900">{item.title}</td>
                            <td className="p-2.5">
                              {matchedProj ? (
                                <span className="text-blue-600 font-medium">{matchedProj.title}</span>
                              ) : (
                                <span className="text-amber-700 font-medium">{item.projectTitleRef || 'General'}</span>
                              )}
                            </td>
                            <td className="p-2.5 font-mono text-gray-600">{item.deadline}</td>
                            <td className="p-2.5 text-gray-600">{item.weightage}%</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] bg-gray-50 flex items-center justify-between">
          <div className="text-xs text-gray-500">
            {parsedData && parsedData.items && (
              <span>
                Ready to import <strong className="text-gray-900">{parsedData.items.length}</strong> {activeTab === 'teams' ? 'teams/projects' : 'milestones'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-semibold text-xs rounded-lg hover:bg-gray-200/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              id="btn-confirm-excel-import"
              disabled={!parsedData || !parsedData.items || parsedData.items.length === 0}
              onClick={handleConfirmImport}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              Confirm & Merge Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
