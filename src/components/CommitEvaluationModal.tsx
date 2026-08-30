import React from 'react';
import { GitCommit, LLMEvaluation } from '../types';
import {
  Star,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileCode,
  PlusCircle,
  RefreshCw,
  MinusCircle,
  Server,
  Layers,
  Award,
} from 'lucide-react';

interface CommitEvaluationModalProps {
  commit: GitCommit | null;
  isOpen: boolean;
  onClose: () => void;
  onReevaluate?: (commit: GitCommit) => void;
}

export const CommitEvaluationModal: React.FC<CommitEvaluationModalProps> = ({
  commit,
  isOpen,
  onClose,
  onReevaluate,
}) => {
  if (!isOpen || !commit || !commit.evaluation) return null;

  const ev: LLMEvaluation = commit.evaluation;
  const score = ev.score;

  const getScoreColor = (sc: number) => {
    if (sc >= 4.5) return 'from-emerald-500 to-teal-600 text-emerald-700 bg-emerald-50 border-emerald-200';
    if (sc >= 3.8) return 'from-blue-500 to-indigo-600 text-indigo-700 bg-indigo-50 border-indigo-200';
    if (sc >= 3.0) return 'from-amber-500 to-yellow-600 text-amber-700 bg-amber-50 border-amber-200';
    return 'from-rose-500 to-red-600 text-rose-700 bg-rose-50 border-rose-200';
  };

  return (
    <div id="commit-eval-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="commit-eval-modal-card" className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#E5E7EB]">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold border border-blue-100">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#111827]">Local LLM Code Evaluation</h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-semibold">
                  {commit.shortHash}
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate max-w-md">
                "{commit.message}" • By {commit.authorName}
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

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Score Hero Banner */}
          <div className="p-5 rounded-xl bg-gray-900 text-white flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs uppercase tracking-wider text-gray-400 font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Academic Grade / 5.0
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-white">{score.toFixed(1)}</span>
                <span className="text-lg font-medium text-gray-400">/ 5.0</span>
              </div>
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-green-300 text-xs font-medium">
                <span>{ev.codeQuality}</span>
              </div>
            </div>

            {/* Stars visual */}
            <div className="flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(score)
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-gray-600'
                    }`}
                  />
                ))}
              </div>
              <div className="text-[11px] text-gray-400 flex items-center gap-1">
                <Server className="w-3 h-3" /> Model: {ev.evaluatedByModel}
              </div>
            </div>
          </div>

          {/* Academic Justification */}
          <div className="space-y-2 p-4 rounded-xl bg-gray-50 border border-[#E5E7EB]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600" /> Evaluation Justification
            </h3>
            <p className="text-gray-700 text-xs leading-relaxed">{ev.justification}</p>
          </div>

          {/* Point-wise File Explanations Section */}
          {ev.fileExplanations && Object.keys(ev.fileExplanations).length > 0 && (
            <div className="space-y-3 p-4 rounded-xl bg-blue-50/50 border border-blue-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-blue-600" /> Point-Wise File Explanations & Justifications
                </h3>
                <span className="text-[10px] text-blue-600 font-semibold">
                  {Object.keys(ev.fileExplanations).length} file(s) analyzed
                </span>
              </div>
              <div className="space-y-2.5">
                {Object.entries(ev.fileExplanations).map(([filePath, points]) => (
                  <div key={filePath} className="bg-white p-3 rounded-lg border border-blue-200/70 shadow-2xs space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-gray-900 bg-gray-100 px-2 py-0.5 rounded">
                        {filePath}
                      </span>
                    </div>
                    <ul className="space-y-1 text-xs text-gray-700 pl-1">
                      {Array.isArray(points) ? (
                        points.map((pt, idx) => (
                          <li key={idx} className="flex items-start gap-1.5 text-[11px] leading-relaxed">
                            <span className="text-blue-500 font-bold mt-0.5">•</span>
                            <span>{pt}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-[11px] leading-relaxed text-gray-700">{String(points)}</li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Project Milestones Progress Assessment */}
          {ev.milestoneUpdates && ev.milestoneUpdates.length > 0 && (
            <div className="space-y-3 p-4 rounded-xl bg-gray-50 border border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-600" /> Project Milestones Progress Assessment
                </h3>
                <span className="text-[10px] text-gray-500 font-semibold">
                  Rule: &gt;90% = Done (Green) | &le;90% = Pending (Yellow)
                </span>
              </div>
              <div className="space-y-2">
                {ev.milestoneUpdates.map((mu, idx) => {
                  const isDone = (mu.completionPercentage || 0) > 90 || mu.status === 'completed';
                  const pct = Math.min(100, Math.max(0, mu.completionPercentage || 0));

                  return (
                    <div
                      key={mu.milestoneId || idx}
                      className={`p-3 rounded-lg border flex flex-col gap-2 ${
                        isDone
                          ? 'bg-emerald-50/70 border-emerald-200'
                          : 'bg-amber-50/70 border-amber-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-900">
                            {mu.title || `Milestone ${idx + 1}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-gray-900">
                            {pct}%
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md border flex items-center gap-1 ${
                              isDone
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : 'bg-amber-100 text-amber-800 border-amber-300'
                            }`}
                          >
                            {isDone ? (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-white" /> Done
                              </>
                            ) : (
                              <>
                                <AlertCircle className="w-3 h-3 text-amber-700" /> Pending
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-gray-200/80 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full transition-all ${
                            isDone ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {mu.reasoning && (
                        <p className="text-[11px] text-gray-600 italic">
                          {mu.reasoning}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Automatic Marked Actions (Additions, Updations, Deletions) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
              Automated Code Change Breakdown
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Additions */}
              <div className="p-3.5 rounded-lg bg-green-50 border border-green-200 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-green-800">
                  <PlusCircle className="w-4 h-4 text-green-600" /> Additions Marked
                </div>
                <p className="text-[11px] text-green-900 leading-normal">
                  {ev.markedActions?.additionsSummary || 'New code modules verified.'}
                </p>
              </div>

              {/* Updations */}
              <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-blue-800">
                  <RefreshCw className="w-4 h-4 text-blue-600" /> Updations Marked
                </div>
                <p className="text-[11px] text-blue-900 leading-normal">
                  {ev.markedActions?.updationsSummary || 'Code modifications inspected.'}
                </p>
              </div>

              {/* Deletions */}
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-800">
                  <MinusCircle className="w-4 h-4 text-red-600" /> Deletions Marked
                </div>
                <p className="text-[11px] text-red-900 leading-normal">
                  {ev.markedActions?.deletionsSummary || 'Cleaned up deprecated lines.'}
                </p>
              </div>
            </div>
          </div>

          {/* Strengths & Improvements */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 p-3.5 rounded-lg bg-gray-50 border border-[#E5E7EB]">
              <h4 className="text-xs font-bold text-green-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Strengths
              </h4>
              <ul className="space-y-1 text-xs text-gray-600">
                {ev.strengths?.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-[11px]">
                    <span className="text-green-500 font-bold">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 p-3.5 rounded-lg bg-gray-50 border border-[#E5E7EB]">
              <h4 className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" /> Actionable Improvements
              </h4>
              <ul className="space-y-1 text-xs text-gray-600">
                {ev.improvements?.map((imp, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-[11px]">
                    <span className="text-amber-500 font-bold">•</span>
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Metadata Footer */}
          <div className="flex items-center justify-between text-[11px] text-gray-400 pt-2 border-t border-[#E5E7EB]">
            <span>Evaluated on: {new Date(ev.evaluatedAt).toLocaleString()}</span>
            <span>Server Endpoint: {ev.serverEndpoint}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] bg-gray-50 flex items-center justify-between">
          <div>
            {onReevaluate && (
              <button
                type="button"
                id="btn-modal-reevaluate"
                onClick={() => {
                  onReevaluate(commit);
                  onClose();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-blue-600 hover:text-blue-800 font-semibold text-xs rounded-md hover:bg-blue-50 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Re-evaluate with Local LLM
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-gray-900 hover:bg-gray-800 text-white font-semibold text-xs rounded-lg transition-colors"
          >
            Close Evaluation
          </button>
        </div>
      </div>
    </div>
  );
};
