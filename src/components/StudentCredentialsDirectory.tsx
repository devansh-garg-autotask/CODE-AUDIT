import React, { useState, useMemo } from 'react';
import {
  KeyRound,
  Users,
  Search,
  Copy,
  Check,
  RefreshCw,
  Download,
  Eye,
  EyeOff,
  Phone,
  Mail,
  GraduationCap,
  ExternalLink,
  ShieldCheck,
  Share2,
  Lock,
  Sparkles,
  UserCheck,
  FolderGit2,
  Edit2,
  Save,
} from 'lucide-react';
import { Team, TeamMember, Project } from '../types';
import {
  getAllStudentCredentials,
  exportCredentialsCSV,
  generateStudentPassword,
  StudentCredentialRecord,
} from '../utils/credentialUtils';

interface StudentCredentialsDirectoryProps {
  teams?: Team[];
  projects?: Project[];
  onUpdateTeamMemberPassword?: (teamId: string, memberId: string, newPassword: string) => Promise<void>;
  onLoginAsStudent?: (student: TeamMember, team: Team) => void;
  onOpenAddTeamModal?: () => void;
  onOpenExcelImport?: () => void;
}

export const StudentCredentialsDirectory: React.FC<StudentCredentialsDirectoryProps> = ({
  teams = [],
  projects = [],
  onUpdateTeamMemberPassword,
  onLoginAsStudent,
  onOpenAddTeamModal,
  onOpenExcelImport,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAllText, setCopiedAllText] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [selectedShareRecord, setSelectedShareRecord] = useState<StudentCredentialRecord | null>(null);

  // Manual Password Edit Modal State
  const [editingRecord, setEditingRecord] = useState<StudentCredentialRecord | null>(null);
  const [customPasswordInput, setCustomPasswordInput] = useState('');
  const [isSavingCustomPassword, setIsSavingCustomPassword] = useState(false);

  const safeTeams = useMemo(() => teams || [], [teams]);
  const safeProjects = useMemo(() => projects || [], [projects]);

  const allCredentials = useMemo(() => {
    return getAllStudentCredentials(safeTeams, safeProjects);
  }, [safeTeams, safeProjects]);

  const filteredCredentials = useMemo(() => {
    return allCredentials.filter((c) => {
      const matchesTeam = selectedTeamFilter === 'ALL' || c.teamId === selectedTeamFilter;
      const q = searchTerm.toLowerCase().trim();
      if (!q) return matchesTeam;

      const matchesSearch =
        c.studentName.toLowerCase().includes(q) ||
        c.username.toLowerCase().includes(q) ||
        c.teamName.toLowerCase().includes(q) ||
        (c.rollNumber && c.rollNumber.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.projectTitle && c.projectTitle.toLowerCase().includes(q));

      return matchesTeam && matchesSearch;
    });
  }, [allCredentials, selectedTeamFilter, searchTerm]);

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyAll = () => {
    if (allCredentials.length === 0) return;
    const lines = allCredentials.map(
      (c) =>
        `👤 Student: ${c.studentName}\n🎓 Username (Roll No): ${c.username}\n🔑 Password: ${c.password}\n👥 Team: ${c.teamName} (${c.teamId})\n📧 Email: ${c.email || 'N/A'}\n----------------------------------`
    );
    const summary = `🎓 Student Portal Login Credentials (${allCredentials.length} Accounts)\nPortal URL: ${window.location.origin}\n\n${lines.join('\n')}`;
    navigator.clipboard.writeText(summary);
    setCopiedAllText(true);
    setTimeout(() => setCopiedAllText(false), 2500);
  };

  const handleRegeneratePassword = async (record: StudentCredentialRecord) => {
    setRegeneratingId(record.memberId);
    try {
      const newPassword = generateStudentPassword();
      if (onUpdateTeamMemberPassword) {
        await onUpdateTeamMemberPassword(record.teamId, record.memberId, newPassword);
      }
      // Auto show newly generated password
      setVisiblePasswords((prev) => ({ ...prev, [record.memberId]: true }));
    } finally {
      setRegeneratingId(null);
    }
  };

  const handleOpenEditPasswordModal = (record: StudentCredentialRecord) => {
    setEditingRecord(record);
    setCustomPasswordInput(record.password);
  };

  const handleSaveCustomPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord || !customPasswordInput.trim()) return;

    setIsSavingCustomPassword(true);
    try {
      if (onUpdateTeamMemberPassword) {
        await onUpdateTeamMemberPassword(editingRecord.teamId, editingRecord.memberId, customPasswordInput.trim());
      }
      setVisiblePasswords((prev) => ({ ...prev, [editingRecord.memberId]: true }));
      setEditingRecord(null);
    } finally {
      setIsSavingCustomPassword(false);
    }
  };

  const handleTestLogin = (record: StudentCredentialRecord) => {
    const targetTeam = (teams || []).find((t) => t.id === record.teamId);
    if (!targetTeam) return;
    const targetMember = (targetTeam.members || []).find((m) => m.id === record.memberId);
    if (!targetMember) return;
    if (onLoginAsStudent) {
      onLoginAsStudent(targetMember, targetTeam);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white p-6 rounded-xl border border-[#E5E7EB] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shadow-2xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-[#111827]">Student Login Credentials Directory</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  {allCredentials.length} Accounts Registered
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Usernames are standardized to student <strong className="text-gray-800">University Roll Numbers</strong> with auto-generated secure credentials stored in the database.
              </p>
            </div>
          </div>
        </div>

        {/* Top Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            id="btn-copy-all-credentials"
            onClick={handleCopyAll}
            disabled={allCredentials.length === 0}
            className="px-3.5 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-[#E5E7EB] text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-2xs disabled:opacity-50"
            title="Copy all student credentials formatted for distribution"
          >
            {copiedAllText ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
            <span>{copiedAllText ? 'Copied Full Roster!' : 'Copy All Credentials'}</span>
          </button>

          <button
            type="button"
            id="btn-export-credentials-csv"
            onClick={() => exportCredentialsCSV(teams, projects)}
            disabled={allCredentials.length === 0}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV (.csv)</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900">{allCredentials.length}</div>
            <div className="text-xs text-gray-500 font-medium">Total Student Credentials</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900">{teams.length}</div>
            <div className="text-xs text-gray-500 font-medium">Registered Teams</div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] flex items-center gap-3.5 shadow-2xs">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-gray-900">Database Synced</div>
            <div className="text-xs text-gray-500 font-medium">Cloud Firestore Persistence</div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#E5E7EB] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            id="search-credentials-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by student name, roll number username, email, or team..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50/50 border border-[#E5E7EB] rounded-lg text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
          />
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-gray-600 whitespace-nowrap">Filter Team:</label>
          <select
            id="select-credentials-team-filter"
            value={selectedTeamFilter}
            onChange={(e) => setSelectedTeamFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg text-xs font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Teams ({teams.length})</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({(t.members || []).length} students)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Credentials Table */}
      {allCredentials.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
          <KeyRound className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="text-sm font-bold text-gray-700">No Student Accounts Found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Create a team or import an Excel spreadsheet in the Teams tab. Student login credentials and passwords will automatically generate and persist to the database.
          </p>
          <button
            onClick={onOpenAddTeamModal}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors inline-block mt-2"
          >
            Register Team Now
          </button>
        </div>
      ) : filteredCredentials.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-2">
          <Search className="w-8 h-8 text-gray-300 mx-auto" />
          <h3 className="text-sm font-bold text-gray-700">No Students Matched Your Query</h3>
          <p className="text-xs text-gray-500">Try clearing the search term or choosing "All Teams".</p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedTeamFilter('ALL');
            }}
            className="text-xs text-blue-600 font-semibold hover:underline"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50/75 border-b border-[#E5E7EB] text-gray-600 font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3.5 px-4">Student Name & Role</th>
                  <th className="py-3.5 px-4">Team & Project</th>
                  <th className="py-3.5 px-4">Username (Roll No)</th>
                  <th className="py-3.5 px-4">Generated Password</th>
                  <th className="py-3.5 px-4">Contact Info</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredCredentials.map((c) => {
                  const isVisible = Boolean(visiblePasswords[c.memberId]);
                  const isRegenerating = regeneratingId === c.memberId;
                  const isCopiedUser = copiedId === `user-${c.memberId}`;
                  const isCopiedPass = copiedId === `pass-${c.memberId}`;

                  return (
                    <tr key={c.memberId} className="hover:bg-blue-50/30 transition-colors">
                      {/* Name & Role */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                            {c.studentName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900">{c.studentName}</div>
                            <span className="inline-block text-[10px] px-1.5 py-0.2 rounded bg-gray-100 text-gray-600 font-medium">
                              {c.role || 'Member'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Team & Project */}
                      <td className="py-3 px-4">
                        <div>
                          <span className="font-semibold text-gray-800">{c.teamName}</span>
                          <div className="text-[11px] text-gray-500 truncate max-w-[180px]" title={c.projectTitle}>
                            {c.projectTitle}
                          </div>
                        </div>
                      </td>

                      {/* Username (Roll Number) */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200/80 px-2.5 py-1 rounded font-mono font-bold text-slate-800 text-xs">
                            <GraduationCap className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span>{c.username}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.username, `user-${c.memberId}`)}
                            className="p-1 text-gray-400 hover:text-blue-600 rounded transition-colors"
                            title="Copy Username (Roll Number)"
                          >
                            {isCopiedUser ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>

                      {/* Generated Password */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded font-mono font-bold text-amber-900 text-xs">
                            <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>{isVisible ? c.password : '••••••••'}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility(c.memberId)}
                            className="p-1 text-gray-400 hover:text-gray-700 rounded transition-colors"
                            title={isVisible ? 'Hide Password' : 'Show Password'}
                          >
                            {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.password, `pass-${c.memberId}`)}
                            className="p-1 text-gray-400 hover:text-blue-600 rounded transition-colors"
                            title="Copy Password"
                          >
                            {isCopiedPass ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>

                          <button
                            type="button"
                            disabled={isRegenerating}
                            onClick={() => handleRegeneratePassword(c)}
                            className="p-1 text-gray-400 hover:text-indigo-600 rounded transition-colors disabled:opacity-50"
                            title="Generate New Random Password"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin text-indigo-600' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditPasswordModal(c)}
                            className="p-1 text-gray-400 hover:text-blue-600 rounded transition-colors"
                            title="Set Custom Password"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <div className="text-gray-700 truncate max-w-[160px]" title={c.email}>
                            {c.email || 'N/A'}
                          </div>
                          {c.phone && (
                            <div className="text-[11px] text-gray-400 flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3 text-gray-400 shrink-0" />
                              <span>{c.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedShareRecord(c)}
                            className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="View Student Login Slip"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTestLogin(c)}
                            className="px-2.5 py-1 bg-gray-100 hover:bg-blue-600 hover:text-white text-gray-700 text-[11px] font-semibold rounded-md transition-colors flex items-center gap-1"
                            title="Sign in to student workspace as this user"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Login Portal</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manual Edit Password Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-[#E5E7EB] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-gray-900 text-sm">Update Student Password</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-xs space-y-1">
              <div><span className="font-semibold text-gray-600">Student:</span> <span className="font-bold text-gray-900">{editingRecord.studentName}</span></div>
              <div><span className="font-semibold text-gray-600">Username (Roll No):</span> <span className="font-mono font-bold text-blue-700">{editingRecord.username}</span></div>
              <div><span className="font-semibold text-gray-600">Team:</span> <span className="text-gray-700">{editingRecord.teamName}</span></div>
            </div>

            <form onSubmit={handleSaveCustomPasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  New Password
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customPasswordInput}
                    onChange={(e) => setCustomPasswordInput(e.target.value)}
                    required
                    minLength={4}
                    placeholder="Enter password..."
                    className="flex-1 px-3 py-2 border border-[#E5E7EB] rounded-lg text-xs font-mono font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setCustomPasswordInput(generateStudentPassword())}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
                    title="Generate Random"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Random</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCustomPassword || !customPasswordInput.trim()}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingCustomPassword ? 'Saving to Database...' : 'Save Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Share / Access Slip Modal */}
      {selectedShareRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-[#E5E7EB] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-gray-900 text-sm">Student Access Slip</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShareRecord(null)}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 rounded-xl space-y-3 font-sans shadow-inner">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400">
                  Student Project Portal
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-700 text-slate-300">
                  {selectedShareRecord.teamName}
                </span>
              </div>

              <div>
                <h4 className="text-base font-bold text-white">{selectedShareRecord.studentName}</h4>
                <p className="text-xs text-slate-400">{selectedShareRecord.course || 'B-Tech CS'} • {selectedShareRecord.role || 'Member'}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-700 text-xs">
                <div className="flex items-center justify-between bg-slate-800/80 p-2 rounded">
                  <span className="text-slate-400 font-medium">Username (Roll No):</span>
                  <span className="font-mono font-bold text-blue-300">{selectedShareRecord.username}</span>
                </div>
                <div className="flex items-center justify-between bg-slate-800/80 p-2 rounded">
                  <span className="text-slate-400 font-medium">Password:</span>
                  <span className="font-mono font-bold text-amber-300">{selectedShareRecord.password}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const cardText = `🎓 Student Portal Login Slip\n👤 Name: ${selectedShareRecord.studentName}\n🎓 Username (Roll No): ${selectedShareRecord.username}\n🔑 Password: ${selectedShareRecord.password}\n👥 Team: ${selectedShareRecord.teamName}\n🔗 Portal URL: ${window.location.origin}`;
                  navigator.clipboard.writeText(cardText);
                  alert('Login details copied to clipboard!');
                }}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Slip</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const record = selectedShareRecord;
                  setSelectedShareRecord(null);
                  handleTestLogin(record);
                }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold text-xs rounded-lg transition-colors"
              >
                Launch Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
