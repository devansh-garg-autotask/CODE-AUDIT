import React from 'react';
import {
  LayoutDashboard,
  Users,
  Flag,
  GitCommit,
  Cpu,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  FolderGit2,
  GraduationCap,
  ShieldCheck,
  ChevronDown,
  UserCheck,
  LogOut,
  RotateCcw,
  KeyRound,
} from 'lucide-react';
import { LocalLLMConfig, TeamMember, Team, UserRole } from '../types';

interface NavbarProps {
  userRole: UserRole;
  currentStudent: TeamMember | null;
  currentTeam: Team | null;
  activeTab: 'dashboard' | 'teams' | 'milestones' | 'repositories' | 'commits' | 'credentials' | 'llm';
  onSelectTab: (tab: 'dashboard' | 'teams' | 'milestones' | 'repositories' | 'commits' | 'credentials' | 'llm') => void;
  llmConfig: LocalLLMConfig;
  onOpenLLMModal: () => void;
  onOpenExcelImport: () => void;
  onOpenStudentLogin: () => void;
  onLogout: () => void;
  onResetDatabase?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userRole,
  currentStudent,
  currentTeam,
  activeTab,
  onSelectTab,
  llmConfig,
  onOpenLLMModal,
  onOpenExcelImport,
  onOpenStudentLogin,
  onLogout,
  onResetDatabase,
}) => {
  const isConfigured = Boolean(llmConfig.modelName && llmConfig.modelName.trim());
  const isConnected = isConfigured && llmConfig.connectionStatus === 'connected';
  const isTesting = isConfigured && llmConfig.connectionStatus === 'testing';

  return (
    <header className="bg-white border-b border-[#E5E7EB] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left: Logo & Role Badge */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-xs">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#111827] text-base tracking-tight">
                    CodeAudit<span className="text-blue-600">.</span>
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 font-normal">Git Intermediary & LLM Evaluator</p>
              </div>
            </div>

            {/* Role Badge Indicator */}
            {userRole === 'admin' ? (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 rounded-lg border border-blue-200 text-xs font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Admin Console</span>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg border border-emerald-200 text-xs font-bold">
                <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                <span>Student Workspace</span>
              </div>
            )}
          </div>

          {/* Middle: Navigation Links (If in Admin Role) */}
          {userRole === 'admin' && (
            <nav className="hidden lg:flex items-center gap-1">
              <button
                id="nav-tab-dashboard"
                onClick={() => onSelectTab('dashboard')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'dashboard' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <button
                id="nav-tab-teams"
                onClick={() => onSelectTab('teams')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'teams'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'teams' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <Users className="w-4 h-4" />
                <span>Teams</span>
              </button>

              <button
                id="nav-tab-milestones"
                onClick={() => onSelectTab('milestones')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'milestones'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'milestones' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <Flag className="w-4 h-4" />
                <span>Milestones</span>
              </button>

              <button
                id="nav-tab-repositories"
                onClick={() => onSelectTab('repositories')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'repositories'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'repositories' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <FolderGit2 className="w-4 h-4" />
                <span>Student Repositories</span>
              </button>

              <button
                id="nav-tab-commits"
                onClick={() => onSelectTab('commits')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'commits'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'commits' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <GitCommit className="w-4 h-4" />
                <span>Global Commits & LLM</span>
              </button>

              <button
                id="nav-tab-credentials"
                onClick={() => onSelectTab('credentials')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'credentials'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'credentials' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <KeyRound className="w-4 h-4 text-blue-600" />
                <span>Student Credentials</span>
              </button>

              <button
                id="nav-tab-llm"
                onClick={() => onSelectTab('llm')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === 'llm'
                    ? 'bg-blue-50 text-blue-700 font-semibold'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {activeTab === 'llm' && <div className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                <Cpu className="w-4 h-4 text-purple-600" />
                <span>Ollama / LLM</span>
              </button>
            </nav>
          )}

          {/* Right Header Actions */}
          <div className="flex items-center gap-2.5">
            {/* If Student mode: show logged-in student info */}
            {userRole === 'student' ? (
              <div className="flex items-center gap-2">
                {currentStudent && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-left">
                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center">
                      {currentStudent.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="hidden sm:block">
                      <div className="text-xs font-semibold text-gray-900 truncate max-w-[140px]">
                        {currentStudent.name}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate max-w-[140px]">
                        {currentTeam?.name || 'Student'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Admin Tools */
              <>
                <button
                  type="button"
                  id="btn-nav-excel"
                  onClick={onOpenExcelImport}
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 rounded-lg border border-[#E5E7EB] transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-gray-500" />
                  <span>Import Excel</span>
                </button>

                {onResetDatabase && (
                  <button
                    type="button"
                    id="btn-nav-reset-db"
                    onClick={onResetDatabase}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-colors"
                    title="Wipe Firestore Cloud Database"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                    <span>Wipe DB</span>
                  </button>
                )}
              </>
            )}

            {/* Local LLM Server Status Indicator (Admin Only) */}
            {userRole === 'admin' && (
              <button
                type="button"
                id="btn-nav-llm-status"
                onClick={onOpenLLMModal}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E5E7EB] bg-white hover:bg-gray-50 transition-all text-gray-700 cursor-pointer"
                title="LLM Server Configuration & Connection Status"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    !isConfigured
                      ? 'bg-amber-400'
                      : isConnected
                      ? 'bg-green-500'
                      : isTesting
                      ? 'bg-blue-500 animate-pulse'
                      : 'bg-red-500'
                  }`}
                />
                {isConfigured && llmConfig.modelName && (
                  <span className="text-[11px] text-gray-500 font-mono hidden md:inline">
                    {llmConfig.modelName}
                  </span>
                )}
                <span
                  className={`text-[10px] font-bold uppercase ${
                    !isConfigured
                      ? 'text-amber-700'
                      : isConnected
                      ? 'text-green-600'
                      : isTesting
                      ? 'text-blue-600'
                      : 'text-red-500'
                  }`}
                >
                  {!isConfigured ? 'Configure LLM' : isConnected ? 'AI Active' : isTesting ? 'Testing...' : 'AI Offline'}
                </span>
              </button>
            )}

            {/* Logout Button */}
            <button
              type="button"
              id="btn-nav-logout"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Row for Admin */}
        {userRole === 'admin' && (
          <div className="flex lg:hidden items-center gap-1 py-2 border-t border-[#E5E7EB] overflow-x-auto">
            <button
              onClick={() => onSelectTab('dashboard')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'dashboard' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => onSelectTab('teams')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'teams' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Teams
            </button>
            <button
              onClick={() => onSelectTab('milestones')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'milestones' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Milestones
            </button>
            <button
              onClick={() => onSelectTab('repositories')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'repositories' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Repositories
            </button>
            <button
              onClick={() => onSelectTab('commits')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'commits' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Global Commits
            </button>
            <button
              onClick={() => onSelectTab('credentials')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'credentials' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Credentials
            </button>
            <button
              onClick={() => onSelectTab('llm')}
              className={`px-3 py-1 text-xs rounded-lg whitespace-nowrap font-medium ${
                activeTab === 'llm' ? 'bg-blue-600 text-white font-semibold' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Ollama / LLM
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
