import React, { useState } from 'react';
import { Milestone, Project } from '../types';
import { Flag, Calendar, Percent, Plus, FolderGit2 } from 'lucide-react';

interface AddEditMilestoneModalProps {
  milestone?: Milestone | null;
  projects: Project[];
  selectedProjectId?: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: (milestone: Milestone, newProject?: Project) => void;
}

export const AddEditMilestoneModal: React.FC<AddEditMilestoneModalProps> = ({
  milestone,
  projects,
  selectedProjectId,
  isOpen,
  onClose,
  onSave,
}) => {
  const isEditing = !!milestone;

  const [projectId, setProjectId] = useState(
    milestone?.projectId || selectedProjectId || projects[0]?.id || 'new'
  );
  const [isCreatingNewProject, setIsCreatingNewProject] = useState(
    projects.length === 0 || projectId === 'new'
  );
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectTrack, setNewProjectTrack] = useState('Full Stack Software Engineering');

  const [title, setTitle] = useState(milestone?.title || '');
  const [description, setDescription] = useState(milestone?.description || '');
  const [deadline, setDeadline] = useState(
    milestone?.deadline || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0]
  );
  const [weightage, setWeightage] = useState<number>(milestone?.weightage || 25);
  const [status, setStatus] = useState<Milestone['status']>(milestone?.status || 'not_started');
  const [order, setOrder] = useState<number>(milestone?.order || 1);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    let targetProjectId = projectId;
    let createdProject: Project | undefined = undefined;

    if (isCreatingNewProject || !targetProjectId || targetProjectId === 'new') {
      const pTitle = newProjectTitle.trim() || 'General Engineering Project';
      targetProjectId = `proj-${Date.now()}`;
      createdProject = {
        id: targetProjectId,
        title: pTitle,
        description: `Project workspace for ${pTitle}`,
        track: newProjectTrack.trim() || 'Software Engineering',
        techStack: ['TypeScript', 'React', 'Node.js'],
        milestones: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    const savedMilestone: Milestone = {
      id: milestone?.id || `ms-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      projectId: targetProjectId,
      title: title.trim(),
      description: description.trim(),
      deadline,
      weightage: Number(weightage) || 25,
      status,
      order: Number(order) || 1,
      evaluationScore: milestone?.evaluationScore,
      evaluationJustification: milestone?.evaluationJustification,
      evaluatedAt: milestone?.evaluatedAt,
    };

    onSave(savedMilestone, createdProject);
    onClose();
  };

  return (
    <div id="add-edit-milestone-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="add-edit-milestone-modal-card" className="bg-white rounded-xl shadow-xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#E5E7EB]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
              <Flag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                {isEditing ? `Edit Milestone` : 'Add Project Milestone'}
              </h2>
              <p className="text-xs text-gray-500">Set individual project deliverables, deadline, and weightage</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-sm font-semibold p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 overflow-y-auto space-y-4 text-sm">
            {/* Project Selection */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-gray-700">Associated Project *</label>
                {projects.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingNewProject(!isCreatingNewProject);
                      if (!isCreatingNewProject) {
                        setProjectId('new');
                      } else {
                        setProjectId(projects[0]?.id || '');
                      }
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                  >
                    {isCreatingNewProject ? '← Select Existing Project' : '+ New Project'}
                  </button>
                )}
              </div>

              {!isCreatingNewProject && projects.length > 0 ? (
                <select
                  id="select-milestone-project"
                  required
                  value={projectId}
                  onChange={(e) => {
                    if (e.target.value === 'new') {
                      setIsCreatingNewProject(true);
                      setProjectId('new');
                    } else {
                      setProjectId(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.track})
                    </option>
                  ))}
                  <option value="new">+ Create New Project...</option>
                </select>
              ) : (
                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                    <FolderGit2 className="w-4 h-4 text-blue-600" />
                    <span>Create Project for this Milestone</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={newProjectTitle}
                    onChange={(e) => setNewProjectTitle(e.target.value)}
                    placeholder="Project Title (e.g., Cloud-Native Analytics Pipeline)"
                    className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-xs text-gray-800"
                  />
                  <input
                    type="text"
                    value={newProjectTrack}
                    onChange={(e) => setNewProjectTrack(e.target.value)}
                    placeholder="Academic Track / Domain (e.g., Distributed Systems)"
                    className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-xs text-gray-800"
                  />
                </div>
              )}
            </div>

            {/* Milestone Title */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-700">Milestone Title *</label>
              <input
                type="text"
                id="input-milestone-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. M2: Distributed State Machine & Heartbeats"
                className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm"
              />
            </div>

            {/* Milestone Description */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-700">Description & Deliverables</label>
              <textarea
                rows={3}
                id="input-milestone-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specific architectural deliverables, test benchmarks, or modules to implement..."
                className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-xs"
              />
            </div>

            {/* Deadline & Weightage */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-blue-600" /> Deadline Date *
                </label>
                <input
                  type="date"
                  id="input-milestone-deadline"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700 flex items-center gap-1">
                  <Percent className="w-3.5 h-3.5 text-blue-600" /> Weightage (% of Grade)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  id="input-milestone-weight"
                  value={weightage}
                  onChange={(e) => setWeightage(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm"
                />
              </div>
            </div>

            {/* Status & Sequence */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Current Status</label>
                <select
                  id="select-milestone-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Milestone['status'])}
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="submitted">Submitted for Evaluation</option>
                  <option value="completed">Completed & Graded</option>
                  <option value="overdue">Overdue</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Sequence / Order</label>
                <input
                  type="number"
                  min="1"
                  id="input-milestone-order"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E5E7EB] bg-gray-50 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-semibold text-xs rounded-lg hover:bg-gray-200/60 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="btn-save-milestone"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-colors"
            >
              {isEditing ? 'Update Milestone' : 'Save Milestone'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
