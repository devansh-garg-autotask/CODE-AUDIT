import React, { useState } from 'react';
import { ShieldCheck, GraduationCap, Lock, User, AlertCircle, KeyRound, Sparkles, FolderGit2 } from 'lucide-react';
import { Team, TeamMember, Project, UserRole } from '../types';

interface LoginPageProps {
  onLoginSuccess: (role: UserRole, student?: TeamMember, team?: Team) => void;
  teams: Team[];
  projects: Project[];
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  teams,
  projects,
}) => {
  const [authTab, setAuthTab] = useState<'admin' | 'student'>('admin');
  
  // Admin credentials
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  
  // Student credentials
  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  
  const [errorMessage, setErrorMessage] = useState('');

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    
    // Strict verification: username 'admin', password 'arun1968'
    if (adminUsername.trim() === 'admin' && adminPassword === 'arun1968') {
      onLoginSuccess('admin');
    } else {
      setErrorMessage('Invalid administrator username or password. Check credentials.');
    }
  };

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const query = studentIdentifier.trim().toLowerCase();
    if (!query) {
      setErrorMessage('Please enter your University Roll Number, Student ID, or Email.');
      return;
    }

    let matchedMember: TeamMember | null = null;
    let matchedTeam: Team | null = null;

    for (const team of teams) {
      for (const member of team.members || []) {
        const matchesRoll = member.rollNumber && member.rollNumber.toLowerCase() === query;
        const matchesId = member.studentId && member.studentId.toLowerCase() === query;
        const matchesUsername = (member as any).username && (member as any).username.toLowerCase() === query;
        const matchesEmail = member.email && member.email.toLowerCase() === query;
        const matchesName = member.name.toLowerCase() === query;
        if (matchesRoll || matchesId || matchesUsername || matchesEmail || matchesName) {
          matchedMember = member;
          matchedTeam = team;
          break;
        }
      }
      if (matchedMember) break;
    }

    if (!matchedMember || !matchedTeam) {
      setErrorMessage('No student account found matching provided Roll Number / Student ID or Email. Please check your credentials or contact the administrator.');
      return;
    }

    // Check student password
    const expectedPassword = matchedMember.password || 'student123';
    if (studentPassword !== expectedPassword) {
      setErrorMessage('Invalid student password. Please verify your credentials or contact the project administrator.');
      return;
    }

    onLoginSuccess('student', matchedMember, matchedTeam);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Subtle Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center items-center gap-3 mb-3">
          <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-lg shadow-blue-500/20">
            <FolderGit2 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              CodeAudit<span className="text-blue-500">.</span>
            </h1>
            <p className="text-xs text-slate-400">Git Intermediary & LLM Evaluation Platform</p>
          </div>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-md py-8 px-6 sm:px-10 shadow-2xl rounded-2xl">
          {/* Tab Selector */}
          <div className="flex rounded-xl bg-slate-800/80 p-1 border border-slate-700/60 mb-6">
            <button
              type="button"
              id="tab-login-admin"
              onClick={() => {
                setAuthTab('admin');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                authTab === 'admin'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Login</span>
            </button>

            <button
              type="button"
              id="tab-login-student"
              onClick={() => {
                setAuthTab('student');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                authTab === 'student'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Student Login</span>
            </button>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-lg bg-rose-950/60 border border-rose-800/80 text-rose-200 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Admin Login Form */}
          {authTab === 'admin' ? (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Admin Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    id="admin-username-input"
                    required
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    placeholder="admin"
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Admin Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    id="admin-password-input"
                    required
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-400" /> Default Admin Credentials:
                </div>
                <div>Username: <code className="text-blue-400 bg-slate-800 px-1 py-0.5 rounded">admin</code></div>
                <div>Password: <code className="text-blue-400 bg-slate-800 px-1 py-0.5 rounded">arun1968</code></div>
              </div>

              <button
                type="submit"
                id="btn-admin-login"
                className="w-full mt-2 flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                Sign In as Administrator
              </button>
            </form>
          ) : (
            /* Student Login Form */
            <form onSubmit={handleStudentSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Roll Number / Student ID or University Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    id="student-identifier-input"
                    required
                    value={studentIdentifier}
                    onChange={(e) => setStudentIdentifier(e.target.value)}
                    placeholder="e.g. 24012011001 or STU-2024-8812"
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Student Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="h-4 w-4" />
                  </div>
                  <input
                    type="password"
                    id="student-password-input"
                    required
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-800/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  Each student must log in using their individual university roll number and personal password.
                </p>
              </div>

              <button
                type="submit"
                id="btn-student-login"
                className="w-full mt-2 flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                Sign In to Student Portal
              </button>

              <div className="mt-4 pt-4 border-t border-slate-800 text-center">
                <p className="text-[11px] text-slate-500">
                  Credentials are generated when teams register. Contact your course administrator if you need to retrieve or reset your password.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
