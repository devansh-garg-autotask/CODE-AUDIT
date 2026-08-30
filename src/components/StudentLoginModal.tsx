import React, { useState } from 'react';
import { Team, TeamMember, Project } from '../types';
import { GraduationCap, Users, ArrowRight, Search, Check, Sparkles, BookOpen } from 'lucide-react';

interface StudentLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  teams: Team[];
  projects: Project[];
  currentStudent: TeamMember | null;
  onSelectStudent: (student: TeamMember, team: Team) => void;
}

export function StudentLoginModal({
  isOpen,
  onClose,
  teams,
  projects,
  currentStudent,
  onSelectStudent,
}: StudentLoginModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(currentStudent?.id || '');

  if (!isOpen) return null;

  // Flatten all students across all teams
  const allStudents = teams.flatMap((team) =>
    (team.members || []).map((member) => {
      const project = projects.find((p) => p.id === team.assignedProjectId);
      return {
        member,
        team,
        project,
      };
    })
  );

  const filteredStudents = allStudents.filter(
    ({ member, team, project }) =>
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (member.studentId && member.studentId.toLowerCase().includes(searchQuery.toLowerCase())) ||
      team.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (project && project.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleConfirmLogin = (member: TeamMember, team: Team) => {
    onSelectStudent(member, team);
    onClose();
  };

  return (
    <div id="student-login-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="student-login-modal-card" className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#E5E7EB]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111827]">Student Authentication & Portal Login</h2>
              <p className="text-xs text-gray-500">Sign in to access your team repository, project deliverables, and LLM evaluations</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-sm font-semibold p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-sm">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              id="student-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name, roll number, email, or team..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-[#E5E7EB] rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Student Roster List */}
          <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
            {filteredStudents.length === 0 ? (
              <div className="text-center py-10 text-gray-400 text-xs">
                No student accounts found matching "{searchQuery}".
              </div>
            ) : (
              filteredStudents.map(({ member, team, project }) => {
                const isSelected = selectedStudentId === member.id;
                return (
                  <div
                    key={member.id}
                    onClick={() => {
                      setSelectedStudentId(member.id);
                      handleConfirmLogin(member, team);
                    }}
                    className={`p-3.5 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/50'
                        : 'border-[#E5E7EB] bg-white hover:border-gray-300 hover:bg-gray-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-semibold text-xs flex items-center justify-center shrink-0">
                        {member.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-gray-900 truncate">{member.name}</span>
                          {member.studentId && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                              {member.studentId}
                            </span>
                          )}
                          {member.role && (
                            <span className="text-[10px] text-gray-500 truncate">• {member.role}</span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
                          <span className="flex items-center gap-1 font-medium text-gray-700 truncate">
                            <Users className="w-3 h-3 text-gray-400 shrink-0" />
                            {team.name}
                          </span>
                          {project && (
                            <span className="text-gray-400 truncate">• {project.title}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className={`text-xs px-3 py-1.5 rounded-md font-medium flex items-center gap-1 transition-colors ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-blue-600 hover:text-white'
                        }`}
                      >
                        Sign In <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Info Box */}
          <div className="p-3 bg-gray-50 border border-[#E5E7EB] rounded-lg text-[11px] text-gray-600 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-gray-800">Secure Web Intermediary:</span> In the Student Dashboard, you will be able to view your milestone deadlines, check academic grades out of 5.0 with detailed teacher justification, browse repository folders, edit and delete files, and commit directly with automatic LLM evaluation.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] bg-gray-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 font-semibold text-xs rounded-lg hover:bg-gray-200/60 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
