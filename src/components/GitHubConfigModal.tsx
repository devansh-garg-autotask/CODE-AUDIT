import React, { useState, useEffect } from 'react';
import { Key, Building2, CheckCircle2, AlertCircle, RefreshCw, X, ExternalLink, ShieldCheck, ShieldAlert } from 'lucide-react';

interface GitHubConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigUpdated?: () => void;
}

export const GitHubConfigModal: React.FC<GitHubConfigModalProps> = ({
  isOpen,
  onClose,
  onConfigUpdated,
}) => {
  const [token, setToken] = useState('');
  const [org, setOrg] = useState('KRMU-AI-CLUB-2026');
  const [status, setStatus] = useState<{
    configured: boolean;
    org: string;
    message: string;
    orgName?: string;
    user?: string;
    avatarUrl?: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const fetchStatus = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/github/status');
      const data = await res.json();
      setStatus(data);
      if (data.org) setOrg(data.org);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
      setTestResult(null);
    }
  }, [isOpen]);

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTestResult(null);

    try {
      const res = await fetch('/api/github/configure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token.trim() || undefined,
          org: org.trim() || 'KRMU-AI-CLUB-2026',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setTestResult({
          success: true,
          message: data.message || `Successfully connected to GitHub! Authenticated as @${data.user || 'user'}.`,
        });
        fetchStatus();
        if (onConfigUpdated) onConfigUpdated();
      } else {
        setTestResult({
          success: false,
          message: data.error || data.message || 'Failed to authenticate with GitHub token.',
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Network error: ${err.message}`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="font-bold text-base">GitHub Organization Integration</h3>
              <p className="text-xs text-slate-400">Configure PAT to automatically create team repositories</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSaveAndTest} className="p-6 space-y-5">
          {/* Current Status Card */}
          <div
            className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
              status?.configured
                ? 'bg-green-50/80 border-green-200 text-green-900'
                : 'bg-amber-50/80 border-amber-200 text-amber-900'
            }`}
          >
            {status?.configured ? (
              <ShieldCheck className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-bold flex items-center gap-2">
                <span>{status?.configured ? 'GitHub Integration Active' : 'GitHub Token Not Configured'}</span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-white/80 border">
                  {status?.org || 'KRMU-AI-CLUB-2026'}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed opacity-90">{status?.message}</p>
            </div>
          </div>

          {/* Test Result Feedback */}
          {testResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                testResult.success
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <span className="font-bold">{testResult.success ? 'Connection Verified' : 'Connection Failed'}</span>
                <p className="text-[11px]">{testResult.message}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {/* Target Org */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Target GitHub Organization / Owner
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={org}
                  onChange={(e) => setOrg(e.target.value)}
                  placeholder="e.g. KRMU-AI-CLUB-2026"
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Repositories will be created as private repositories inside this organization.
              </p>
            </div>

            {/* Token Input */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5 flex items-center justify-between">
                <span>Personal Access Token (Classic or Fine-Grained PAT)</span>
                <a
                  href="https://github.com/settings/tokens"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline flex items-center gap-1 text-[11px] font-normal"
                >
                  Generate on GitHub <ExternalLink className="w-3 h-3" />
                </a>
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder={status?.configured ? '•••••••••••••••••••••••••••• (Leave blank to keep existing)' : 'ghp_xxxxxxxxxxxxxxxxxxxx'}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-hidden font-mono"
                />
              </div>
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mt-2 text-[11px] text-slate-600 space-y-1">
                <span className="font-semibold text-slate-800">Required Scopes:</span>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li><strong className="text-slate-900">repo</strong> (Full control of private repositories)</li>
                  <li><strong className="text-slate-900">admin:org</strong> (Read/Write access if creating under organization)</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Testing & Saving...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verify & Save Token</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
