import React, { useState } from 'react';
import { Project, Milestone, Team, GitCommit } from '../types';
import {
  Flag,
  Calendar,
  Clock,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  AlertTriangle,
  FileSpreadsheet,
  Award,
  ChevronRight,
  Sparkles,
  Layers,
  FolderGit2,
} from 'lucide-react';

interface MilestonesManagerProps {
  projects: Project[];
  teams: Team[];
  commits: GitCommit[];
  onOpenAddMilestoneModal: (projectId?: string) => void;
  onOpenEditMilestoneModal: (milestone: Milestone) => void;
  onDeleteMilestone: (projectId: string, milestoneId: string) => void;
  onUpdateMilestoneStatus: (projectId: string, milestoneId: string, status: Milestone['status']) => void;
  onOpenExcelImport: () => void;
  onEvaluateMilestone: (project: Project, milestone: Milestone) => void;
}

export const MilestonesManager: React.FC<MilestonesManagerProps> = ({
  projects,
  teams,
  commits,
  onOpenAddMilestoneModal,
  onOpenEditMilestoneModal,
  onDeleteMilestone,
  onUpdateMilestoneStatus,
  onOpenExcelImport,
  onEvaluateMilestone,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('all');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const getDeadlineStatus = (deadlineStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadline = new Date(deadlineStr);
    deadline.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { text: `Overdue by ${Math.abs(diffDays)}d`, color: 'text-rose-700 bg-rose-50 border-rose-200' };
    } else if (diffDays === 0) {
      return { text: 'Due Today', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    } else if (diffDays <= 3) {
      return { text: `${diffDays} days remaining`, color: 'text-amber-700 bg-amber-50 border-amber-200' };
    } else {
      return { text: `${diffDays} days left`, color: 'text-gray-600 bg-gray-100 border-gray-200' };
    }
  };

  const getStatusBadge = (status: Milestone['status']) => {
    switch (status) {
      case 'completed':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-green-50 text-green-700 border border-green-200">Completed & Graded</span>;
      case 'submitted':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">Submitted</span>;
      case 'in_progress':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">In Progress</span>;
      case 'overdue':
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">Overdue</span>;
      default:
        return <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200">Not Started</span>;
    }
  };

  const activeProjects = selectedProjectId === 'all'
    ? projects
    : projects.filter((p) => p.id === selectedProjectId);

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-6 rounded-xl border border-[#E5E7EB]">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#111827]">Project Milestones & Deliverables</h2>
          <p className="text-xs text-gray-500">
            Configure per-project deliverable milestones, submission deadlines, and evaluation criteria.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Project Filter */}
          {projects.length > 0 && (
            <select
              id="select-milestone-project-filter"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="text-xs font-medium text-gray-800 bg-white border border-[#E5E7EB] rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Projects ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            id="btn-import-milestones-excel"
            onClick={onOpenExcelImport}
            className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-[#E5E7EB] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-gray-500" />
            <span>Import Milestones (Excel)</span>
          </button>

          <button
            type="button"
            id="btn-add-milestone"
            onClick={() => onOpenAddMilestoneModal(selectedProjectId === 'all' ? undefined : selectedProjectId)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Milestone</span>
          </button>
        </div>
      </div>

      {/* Projects and their Milestones */}
      {projects.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-[#E5E7EB] p-8 space-y-4">
          <Flag className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="text-base font-bold text-gray-800">No Project Milestones Defined</h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Get started by creating your first deliverable milestone or importing milestone criteria from an Excel spreadsheet.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              id="btn-empty-add-milestone"
              onClick={() => onOpenAddMilestoneModal()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Milestone</span>
            </button>
            <button
              type="button"
              id="btn-empty-import-milestone"
              onClick={onOpenExcelImport}
              className="px-4 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-[#E5E7EB] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-gray-500" />
              <span>Import via Excel</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {activeProjects.map((project) => {
            const assignedTeams = teams.filter((t) => t.assignedProjectId === project.id);
            const totalWeight = (project.milestones || []).reduce((acc, m) => acc + (m.weightage || 0), 0);

            return (
              <div
                key={project.id}
                id={`project-milestones-card-${project.id}`}
                className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
              >
                {/* Project Heading */}
                <div className="p-5 bg-gray-50/60 border-b border-[#E5E7EB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                        {project.track}
                      </span>
                      <h3 className="font-bold text-base text-[#111827]">{project.title}</h3>
                    </div>
                    <p className="text-xs text-gray-500">
                      {assignedTeams.length > 0
                        ? `Assigned to: ${assignedTeams.map((t) => t.name).join(', ')}`
                        : 'No team currently assigned to this project track'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded bg-gray-100 text-gray-700 border border-gray-200">
                      Weight: <strong className={totalWeight === 100 ? 'text-green-600' : 'text-amber-600'}>{totalWeight}%</strong> / 100%
                    </span>
                    <button
                      type="button"
                      id={`btn-add-ms-to-${project.id}`}
                      onClick={() => onOpenAddMilestoneModal(project.id)}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 flex items-center gap-1 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Milestone</span>
                    </button>
                  </div>
                </div>

                {/* Milestones List */}
                {!project.milestones || project.milestones.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <p className="text-xs text-gray-400 italic">No milestones defined for this project.</p>
                    <button
                      type="button"
                      onClick={() => onOpenAddMilestoneModal(project.id)}
                      className="text-xs text-blue-600 font-semibold hover:underline"
                    >
                      + Add the first milestone deliverable
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-[#E5E7EB]">
                    {project.milestones.map((milestone) => {
                      const deadlineInfo = getDeadlineStatus(milestone.deadline);

                      return (
                        <div
                          key={milestone.id}
                          id={`milestone-row-${milestone.id}`}
                          className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors"
                        >
                          <div className="space-y-1.5 max-w-xl">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="w-6 h-6 rounded-full bg-gray-100 text-gray-700 text-xs font-bold flex items-center justify-center">
                                #{milestone.order}
                              </span>
                              <h4 className="font-bold text-sm text-[#111827]">{milestone.title}</h4>
                              {getStatusBadge(milestone.status)}
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${deadlineInfo.color}`}>
                                {deadlineInfo.text}
                              </span>
                            </div>

                            <p className="text-xs text-gray-600 leading-relaxed">
                              {milestone.description || 'No detailed deliverable criteria provided.'}
                            </p>

                            <div className="flex items-center gap-4 text-xs text-gray-500 pt-1 flex-wrap">
                              <span className="flex items-center gap-1 font-mono">
                                <Calendar className="w-3.5 h-3.5 text-gray-400" /> Due: {milestone.deadline}
                              </span>
                              <span>Weight: <strong>{milestone.weightage}%</strong></span>

                              {milestone.completionPercentage !== undefined && (
                                <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border ${
                                  milestone.completionPercentage > 90 || milestone.status === 'completed'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                    : 'bg-amber-50 text-amber-700 border-amber-300'
                                }`}>
                                  <Sparkles className="w-3 h-3" /> Progress: {milestone.completionPercentage}% ({milestone.completionPercentage > 90 || milestone.status === 'completed' ? 'Done' : 'Pending'})
                                </span>
                              )}

                              {milestone.evaluationScore !== undefined && (
                                <span className="flex items-center gap-1 text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded border border-green-200">
                                  <Award className="w-3.5 h-3.5" /> Score: {milestone.evaluationScore.toFixed(1)} / 5.0
                                </span>
                              )}
                            </div>

                            {milestone.completionPercentage !== undefined && (
                              <div className="w-full max-w-md bg-gray-100 rounded-full h-1.5 overflow-hidden mt-2">
                                <div
                                  className={`h-1.5 rounded-full transition-all ${
                                    milestone.completionPercentage > 90 || milestone.status === 'completed'
                                      ? 'bg-emerald-500'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${Math.min(100, Math.max(0, milestone.completionPercentage))}%` }}
                                />
                              </div>
                            )}
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-2 shrink-0">
                            {/* Quick Status Toggle */}
                            <select
                              value={milestone.status}
                              onChange={(e) =>
                                onUpdateMilestoneStatus(project.id, milestone.id, e.target.value as Milestone['status'])
                              }
                              className="text-xs font-semibold text-gray-700 bg-white border border-[#E5E7EB] rounded-lg p-1.5 focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="not_started">Not Started</option>
                              <option value="in_progress">In Progress</option>
                              <option value="submitted">Submitted</option>
                              <option value="completed">Completed</option>
                              <option value="overdue">Overdue</option>
                            </select>

                            {/* Evaluate Milestone */}
                            <button
                              type="button"
                              id={`btn-eval-milestone-${milestone.id}`}
                              onClick={() => onEvaluateMilestone(project, milestone)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="Evaluate Milestone with AI Rubric"
                            >
                              <Award className="w-4 h-4" />
                            </button>

                            {/* Edit / Delete */}
                            <button
                              type="button"
                              id={`btn-edit-ms-${milestone.id}`}
                              onClick={() => onOpenEditMilestoneModal(milestone)}
                              className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Edit Milestone"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              id={`btn-delete-ms-${milestone.id}`}
                              onClick={() => onDeleteMilestone(project.id, milestone.id)}
                              className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete Milestone"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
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
