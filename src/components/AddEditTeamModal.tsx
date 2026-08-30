import React, { useState } from 'react';
import { Team, Project, TeamMember } from '../types';
import { Users, Plus, Trash2, GitBranch, FolderGit2, Sparkles, User, GraduationCap, Phone, Mail, ShieldCheck, KeyRound } from 'lucide-react';
import { ensureMemberCredentials } from '../utils/credentialUtils';

interface AddEditTeamModalProps {
  team?: Team | null;
  projects: Project[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (team: Team, newProject?: Project) => void;
}

export const AddEditTeamModal: React.FC<AddEditTeamModalProps> = ({
  team,
  projects,
  isOpen,
  onClose,
  onSave,
}) => {
  const isEditing = !!team;

  const [name, setName] = useState(team ? team.name : '');
  const [assignedProjectId, setAssignedProjectId] = useState(
    team ? team.assignedProjectId : (projects[0]?.id || 'new')
  );
  const [isCreatingNewProject, setIsCreatingNewProject] = useState(
    projects.length === 0 || assignedProjectId === 'new'
  );
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [newProjectTrack, setNewProjectTrack] = useState('Full Stack Software Engineering');
  const [projectApproach, setProjectApproach] = useState(team?.projectApproach || '');
  const [facultyMentor, setFacultyMentor] = useState(team?.preferredFacultyMentor || '');

  // Calculate default auto-slug
  const defaultSlug = (team?.name || name || 'team')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'team';
  
  const [teamId, setTeamId] = useState(
    team ? team.id : `KRMU-2026-T${Math.floor(Math.random() * 900 + 100)}-${defaultSlug}`
  );
  
  const [gitRepoUrl, setGitRepoUrl] = useState(
    team ? team.gitRepoUrl : `https://github.com/KRMU-AI-CLUB-2026/${defaultSlug}-project`
  );
  const [gitBranch, setGitBranch] = useState(team ? team.gitBranch : 'main');

  const [members, setMembers] = useState<TeamMember[]>(
    team && team.members.length > 0
      ? [...team.members]
      : [
          {
            id: `mem-${Date.now()}-1`,
            name: '',
            email: '',
            studentId: '',
            rollNumber: '',
            phone: '',
            course: 'B-Tech CS FSD',
            section: 'A',
            role: 'Team Lead',
          },
        ]
  );

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing) {
      const slug = val.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'team';
      setGitRepoUrl(`https://github.com/KRMU-AI-CLUB-2026/${slug}-project`);
      if (!teamId || teamId.startsWith('KRMU-2026-T')) {
        setTeamId(`KRMU-2026-T${Math.floor(Math.random() * 900 + 100)}-${slug}`);
      }
    }
  };

  const handleAddMember = () => {
    const memNum = members.length + 1;
    setMembers([
      ...members,
      {
        id: `mem-${Date.now()}-${memNum}`,
        name: '',
        email: '',
        studentId: '',
        rollNumber: '',
        phone: '',
        course: members[0]?.course || 'B-Tech CS FSD',
        section: members[0]?.section || 'A',
        role: memNum === 1 ? 'Team Lead' : 'Developer',
      },
    ]);
  };

  const handleRemoveMember = (index: number) => {
    setMembers(members.filter((_, i) => i !== index));
  };

  const handleMemberChange = (index: number, field: keyof TeamMember, value: string) => {
    const updated = [...members];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'rollNumber') {
      updated[index].studentId = value;
      if (!updated[index].email && value) {
        updated[index].email = `${value}@krmu.edu.in`;
      }
    }
    setMembers(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let targetProjectId = assignedProjectId;
    let createdProject: Project | undefined = undefined;

    if (isCreatingNewProject || !targetProjectId || targetProjectId === 'new') {
      const pTitle = newProjectTitle.trim() || `${name.trim()} Capstone Project`;
      targetProjectId = `proj-${Date.now()}`;
      createdProject = {
        id: targetProjectId,
        title: pTitle,
        description: projectApproach.trim() || `Project repository for ${name.trim()}`,
        track: newProjectTrack.trim() || members[0]?.course || 'Software Engineering',
        techStack: ['TypeScript', 'React', 'Node.js', 'Python'],
        milestones: [
          {
            id: `ms-${Date.now()}-1`,
            projectId: targetProjectId,
            title: 'M1: Problem Formulation & Scaffolding',
            description: 'Repository structure, requirements specification, and core boilerplate.',
            deadline: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
            weightage: 30,
            status: 'in_progress',
            order: 1,
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }

    // Filter out completely blank members and assign credentials
    const validMembers = members
      .filter((m) => m.name.trim() !== '')
      .map((m) => ({
        ...m,
        studentId: m.studentId || m.rollNumber || '',
        rollNumber: m.rollNumber || m.studentId || '',
      }));

    const securedMembers = ensureMemberCredentials(validMembers);

    const cleanSlug = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'team';
    const repoName = `${cleanSlug}-project`;

    const savedTeam: Team = {
      id: team ? team.id : (teamId.trim() || `KRMU-2026-T001-${cleanSlug}`),
      name: name.trim(),
      assignedProjectId: targetProjectId,
      projectApproach: projectApproach.trim() || undefined,
      preferredFacultyMentor: facultyMentor.trim() || undefined,
      members: securedMembers,
      gitRepoUrl: team?.gitRepoUrl || '',
      gitRepoName: team?.gitRepoName || repoName,
      gitOrg: team?.gitOrg || 'KRMU-AI-CLUB-2026',
      gitBranch: gitBranch.trim() || 'main',
      repoCreatedInGithub: team?.repoCreatedInGithub || false,
      repoStatus: team?.repoCreatedInGithub ? 'created' : 'pending_token_sync',
      createdAt: team ? team.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      totalCommits: team?.totalCommits || 0,
      avgEvaluationScore: team?.avgEvaluationScore || 0,
    };

    onSave(savedTeam, createdProject);
    onClose();
  };

  return (
    <div id="add-edit-team-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="add-edit-team-modal-card" className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#E5E7EB]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">
                {isEditing ? `Modify Team: ${team?.name}` : 'Create New Student Team'}
              </h2>
              <p className="text-xs text-gray-500">
                Configure team roster, academic details, and auto-provision repository in <strong className="text-gray-700">KRMU-AI-CLUB-2026</strong>
              </p>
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
          <div className="p-6 overflow-y-auto space-y-5 text-sm">
            {/* Top Row: Team Name and Team ID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Team Name *</label>
                <input
                  type="text"
                  id="input-team-name"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Ruchika or SoleristicAI"
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Unique Team ID *</label>
                <input
                  type="text"
                  id="input-unique-team-id"
                  required
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                  placeholder="e.g. KRMU-2026-T001-ruchika"
                  className="w-full px-3.5 py-2 bg-gray-50 border border-[#E5E7EB] rounded-lg text-gray-800 text-xs font-mono"
                />
              </div>
            </div>

            {/* Project Selection & Mentors */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-gray-700">Select Project *</label>
                  {projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingNewProject(!isCreatingNewProject);
                        if (!isCreatingNewProject) {
                          setAssignedProjectId('new');
                        } else {
                          setAssignedProjectId(projects[0]?.id || '');
                        }
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-semibold"
                    >
                      {isCreatingNewProject ? '← Select Existing' : '+ Custom Project'}
                    </button>
                  )}
                </div>

                {!isCreatingNewProject && projects.length > 0 ? (
                  <select
                    id="select-assigned-project"
                    value={assignedProjectId}
                    onChange={(e) => {
                      if (e.target.value === 'new') {
                        setIsCreatingNewProject(true);
                        setAssignedProjectId('new');
                      } else {
                        setAssignedProjectId(e.target.value);
                      }
                    }}
                    className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-xs"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.track})
                      </option>
                    ))}
                    <option value="new">+ Define New Project...</option>
                  </select>
                ) : (
                  <div className="space-y-2 p-3 bg-blue-50/50 rounded-lg border border-blue-100">
                    <input
                      type="text"
                      required
                      value={newProjectTitle}
                      onChange={(e) => setNewProjectTitle(e.target.value)}
                      placeholder="e.g. 29 - AI Financial Advisory & Diligence System"
                      className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-xs text-gray-800"
                    />
                    <input
                      type="text"
                      value={newProjectTrack}
                      onChange={(e) => setNewProjectTrack(e.target.value)}
                      placeholder="Course / Track (e.g. BCA AI & DS / B-Tech CS)"
                      className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-xs text-gray-800"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-700">Preferred Faculty Mentor (Optional)</label>
                <input
                  type="text"
                  value={facultyMentor}
                  onChange={(e) => setFacultyMentor(e.target.value)}
                  placeholder="e.g. Dr. A. Sharma / Prof. K. Verma"
                  className="w-full px-3.5 py-2 bg-white border border-[#E5E7EB] rounded-lg text-gray-800 text-xs"
                />
              </div>
            </div>

            {/* Project Approach / Why Team Selected This */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Brief Project Approach / Why your team selected this project
              </label>
              <textarea
                rows={2}
                value={projectApproach}
                onChange={(e) => setProjectApproach(e.target.value)}
                placeholder="Describe project problem statement, data pipeline, and deliverables..."
                className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs text-gray-800"
              />
            </div>

            {/* GitHub Organization Repo Banner & Config */}
            <div className="p-4 rounded-xl bg-gray-50 border border-[#E5E7EB] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FolderGit2 className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-gray-900">
                    GitHub Organization Repository (krmu-ai-club-2026)
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">
                  <ShieldCheck className="w-3 h-3 text-green-600" />
                  Admin Backend Managed
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label className="block text-[11px] font-semibold text-gray-600">Assigned Repository URL</label>
                  <input
                    type="url"
                    id="input-team-git-url"
                    value={gitRepoUrl}
                    onChange={(e) => setGitRepoUrl(e.target.value)}
                    placeholder="https://github.com/krmu-ai-club-2026/team-project"
                    className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-gray-800 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-gray-600 flex items-center gap-1">
                    <GitBranch className="w-3.5 h-3.5 text-blue-600" /> Branch
                  </label>
                  <input
                    type="text"
                    id="input-team-git-branch"
                    value={gitBranch}
                    onChange={(e) => setGitBranch(e.target.value)}
                    placeholder="main"
                    className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-md text-gray-800 text-xs font-mono"
                  />
                </div>
              </div>
              <p className="text-[11px] text-gray-500">
                🔒 When saved, backend will create or link the repo in <strong className="text-gray-700">krmu-ai-club-2026</strong> using the server-side PAT token. Students receive read, write & download permissions only.
              </p>
            </div>

            {/* Team Members Roster (Up to 5 members) */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="block text-xs font-semibold text-gray-700">
                    Student Member Details ({members.length})
                  </label>
                  <p className="text-[11px] text-gray-500">
                    🔑 Each member's login username will be their <strong>University Roll Number</strong> with an auto-generated secure password stored in the database.
                  </p>
                </div>
                {members.length < 5 && (
                  <button
                    type="button"
                    id="btn-add-member-row"
                    onClick={handleAddMember}
                    className="text-xs text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Member ({members.length + 1}/5)</span>
                  </button>
                )}
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto p-1">
                {members.map((member, index) => (
                  <div
                    key={member.id || index}
                    className="bg-gray-50 p-3 rounded-lg border border-[#E5E7EB] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-gray-700">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                        <span>Member {index + 1} {index === 0 ? '(Team Lead)' : ''}</span>
                        {member.password && (
                          <span className="text-[10px] bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded border border-amber-200 font-mono font-normal">
                            Pass: {member.password}
                          </span>
                        )}
                      </div>
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(index)}
                          className="p-1 text-gray-400 hover:text-rose-600 transition-colors"
                          title="Remove member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Full Name *"
                        value={member.name}
                        onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800"
                      />
                      <input
                        type="text"
                        placeholder="University Roll Number (Username) *"
                        value={member.rollNumber || member.studentId || ''}
                        onChange={(e) => handleMemberChange(index, 'rollNumber', e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800 font-mono font-medium"
                      />
                      <input
                        type="email"
                        placeholder="University Email"
                        value={member.email}
                        onChange={(e) => handleMemberChange(index, 'email', e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Phone Number"
                        value={member.phone || ''}
                        onChange={(e) => handleMemberChange(index, 'phone', e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800"
                      />
                      <input
                        type="text"
                        placeholder="Course (e.g. B-Tech CS FSD)"
                        value={member.course || ''}
                        onChange={(e) => handleMemberChange(index, 'course', e.target.value)}
                        className="px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800"
                      />
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Section (e.g. A, B)"
                          value={member.section || ''}
                          onChange={(e) => handleMemberChange(index, 'section', e.target.value)}
                          className="w-1/2 px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800"
                        />
                        <input
                          type="text"
                          placeholder="Role"
                          value={member.role || ''}
                          onChange={(e) => handleMemberChange(index, 'role', e.target.value)}
                          className="w-1/2 px-2.5 py-1.5 bg-white border border-[#E5E7EB] rounded text-xs text-gray-800"
                        />
                      </div>
                    </div>
                  </div>
                ))}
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
              id="btn-save-team-submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg transition-colors"
            >
              {isEditing ? 'Save Changes' : 'Create Team & Provision Repo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
