import React, { useState, useEffect, useCallback } from 'react';
import { LocalLLMConfig, GitCommit, Team, Project } from '../types';
import {
  Cpu,
  Server,
  Zap,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Check,
  ChevronDown,
  Sparkles,
  Globe,
  Sliders,
  Play,
  RotateCcw,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';

interface LLMManagerScreenProps {
  config: LocalLLMConfig;
  commits: GitCommit[];
  teams: Team[];
  projects: Project[];
  onSaveConfig: (config: LocalLLMConfig) => Promise<void> | void;
  onEvaluateCommit?: (commit: GitCommit) => Promise<void>;
  onBatchEvaluateAll?: () => Promise<void>;
  isBatchEvaluating?: boolean;
  evaluatingCommitId?: string | null;
  onViewEvaluation?: (commit: GitCommit) => void;
}

export const LLMManagerScreen: React.FC<LLMManagerScreenProps> = ({
  config,
  commits,
  teams,
  projects,
  onSaveConfig,
  onEvaluateCommit,
  onBatchEvaluateAll,
  isBatchEvaluating = false,
  evaluatingCommitId = null,
  onViewEvaluation,
}) => {
  const [formData, setFormData] = useState<LocalLLMConfig>({
    ...config,
    endpoint: config.endpoint || 'http://localhost:11434',
    providerType: config.providerType || 'ollama',
    modelName: config.modelName || 'llama3:latest',
  });
  const [testing, setTesting] = useState(false);
  const [fetchingTags, setFetchingTags] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [useCustomModelInput, setUseCustomModelInput] = useState(false);
  const [showDeploymentHelp, setShowDeploymentHelp] = useState(false);
  const [savedSuccessBanner, setSavedSuccessBanner] = useState(false);
  const [testResult, setTestResult] = useState<{
    success?: boolean;
    message?: string;
    latencyMs?: number;
    models?: string[];
  } | null>(null);

  // Auto sync with parent config
  useEffect(() => {
    setFormData({
      ...config,
      endpoint: config.endpoint || 'http://localhost:11434',
      providerType: config.providerType || 'ollama',
      modelName: config.modelName || 'llama3:latest',
    });
  }, [config]);

  // Fetch models directly from Ollama's GET /api/tags
  const fetchOllamaTags = useCallback(async (targetEndpoint?: string) => {
    const endpointToUse = (targetEndpoint || formData.endpoint || 'http://localhost:11434').trim().replace(/\/+$/, '');
    if (!endpointToUse) return;

    setFetchingTags(true);
    let foundModels: string[] = [];

    // 1. Try backend proxy
    try {
      const res = await fetch('/api/llm/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: endpointToUse,
          apiKey: formData.apiKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.modelNames) && data.modelNames.length > 0) {
        foundModels = data.modelNames;
      }
    } catch {
      // Backend proxy failed
    }

    // 2. Try direct browser fetch (if deployed & user has local Ollama with CORS)
    if (foundModels.length === 0) {
      try {
        const directRes = await fetch(`${endpointToUse}/api/tags`);
        if (directRes.ok) {
          const directData = await directRes.json();
          if (Array.isArray(directData.models) && directData.models.length > 0) {
            foundModels = directData.models.map((m: any) => m.name || m.model || m.id);
          }
        }
      } catch {
        // Direct browser fetch failed
      }
    }

    if (foundModels.length > 0) {
      setAvailableModels(foundModels);
      setFormData((prev) => {
        const current = prev.modelName?.trim();
        const shouldPickFirst = !current || !foundModels.includes(current);
        return {
          ...prev,
          modelName: shouldPickFirst ? foundModels[0] : prev.modelName,
        };
      });
    }

    setFetchingTags(false);
  }, [formData.endpoint, formData.apiKey]);

  // Initial tags fetch
  useEffect(() => {
    fetchOllamaTags(config.endpoint);
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setSavedSuccessBanner(false);

    const activeModel = formData.modelName?.trim() || availableModels[0] || 'llama3:latest';
    const targetEndpoint = (formData.endpoint || 'http://localhost:11434').trim().replace(/\/+$/, '');

    try {
      const res = await fetch('/api/llm/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: targetEndpoint,
          providerType: formData.providerType || 'ollama',
          modelName: activeModel,
          apiKey: formData.apiKey,
        }),
      });

      const data = await res.json();
      let isSuccess = data.success || data.connected;
      let latency = data.latencyMs || 20;
      let detectedModels = data.models || availableModels || [];

      // Browser direct fallback
      if (!isSuccess) {
        try {
          const directStart = Date.now();
          const directRes = await fetch(`${targetEndpoint}/api/tags`);
          if (directRes.ok) {
            const directData = await directRes.json();
            isSuccess = true;
            latency = Date.now() - directStart;
            if (Array.isArray(directData.models) && directData.models.length > 0) {
              detectedModels = directData.models.map((m: any) => m.name || m.model || m.id);
            }
          }
        } catch {
          // Ignore
        }
      }

      setTestResult({
        success: isSuccess,
        message: isSuccess
          ? `Successfully connected to server at ${targetEndpoint}`
          : (data.message || `Could not connect to ${targetEndpoint}`),
        latencyMs: latency,
        models: detectedModels,
      });

      if (isSuccess) {
        if (detectedModels.length > 0) {
          setAvailableModels(detectedModels);
        }

        const updated: LocalLLMConfig = {
          ...formData,
          endpoint: targetEndpoint,
          modelName: activeModel,
          connectionStatus: 'connected',
          lastTestedAt: new Date().toISOString(),
          latencyMs: latency,
          errorMessage: undefined,
        };

        setFormData(updated);
        await onSaveConfig(updated);
        setSavedSuccessBanner(true);
      } else {
        const updated: LocalLLMConfig = {
          ...formData,
          connectionStatus: 'error',
          lastTestedAt: new Date().toISOString(),
          errorMessage: data.message,
        };
        setFormData(updated);
        await onSaveConfig(updated);
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Network connection failed: ${err.message}`,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleApplyConfig = async () => {
    const finalModel = formData.modelName?.trim() || availableModels[0] || 'llama3:latest';
    const finalConfig: LocalLLMConfig = {
      ...formData,
      endpoint: (formData.endpoint || 'http://localhost:11434').trim().replace(/\/+$/, ''),
      modelName: finalModel,
    };
    await onSaveConfig(finalConfig);
    setSavedSuccessBanner(true);
    setTimeout(() => setSavedSuccessBanner(false), 4000);
  };

  const evaluatedCount = commits.filter((c) => c.evaluation).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
              <Cpu className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
              Ollama & LLM Evaluation Server
            </h2>
            {formData.connectionStatus === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                ACTIVE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                OFFLINE / NOT CONNECTED
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            Set your Ollama server URL (local or remote/tunnel) and select model to grade student commits on a 1.0 to 5.0 academic rubric.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => fetchOllamaTags(formData.endpoint)}
            disabled={fetchingTags}
            className="px-3.5 py-2 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fetchingTags ? 'animate-spin' : ''}`} />
            <span>Scan Models (/api/tags)</span>
          </button>

          {commits.length > 0 && onBatchEvaluateAll && (
            <button
              type="button"
              onClick={onBatchEvaluateAll}
              disabled={isBatchEvaluating}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
            >
              {isBatchEvaluating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Grading All Commits...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  <span>Grade All Commits ({commits.length})</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {savedSuccessBanner && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
            <span>LLM configuration saved and applied successfully!</span>
          </div>
        </div>
      )}

      {/* Main 2-Column Configuration Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Server URL & Model Settings */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <Server className="w-4 h-4 text-blue-600" />
                <span>Server Endpoint & Model Selection</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowDeploymentHelp(!showDeploymentHelp)}
                className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 font-semibold cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Deployed App Guide</span>
              </button>
            </div>

            {/* Provider Type */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                LLM Provider Engine
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'ollama', title: 'Ollama Server', desc: 'Native /api/tags & /api/generate' },
                  { id: 'openai-compatible', title: 'OpenAI Compatible', desc: '/v1/chat/completions' },
                  { id: 'lm-studio', title: 'LM Studio', desc: 'Local Server :1234' },
                ].map((prov) => (
                  <button
                    key={prov.id}
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, providerType: prov.id as any }));
                      if (prov.id === 'ollama') fetchOllamaTags(formData.endpoint);
                    }}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      formData.providerType === prov.id
                        ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-bold ring-1 ring-blue-500 shadow-xs'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{prov.title}</span>
                      {formData.providerType === prov.id && <Check className="w-3.5 h-3.5 text-blue-600" />}
                    </div>
                    <div className="text-[11px] text-gray-500 font-normal mt-0.5">{prov.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 1. Server URL */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="llm-screen-endpoint" className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Ollama / Server URL
                </label>
                <span className="text-xs text-gray-500">
                  Default: <code className="font-mono bg-gray-100 px-1 py-0.5 rounded text-gray-800">http://localhost:11434</code>
                </span>
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Server className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    id="llm-screen-endpoint"
                    value={formData.endpoint}
                    onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                    placeholder="http://localhost:11434 or https://your-tunnel.ngrok.io"
                    className="w-full pl-9 pr-3 py-2.5 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 text-sm font-mono shadow-xs"
                  />
                </div>

                <button
                  type="button"
                  id="btn-screen-fetch-tags"
                  onClick={() => fetchOllamaTags(formData.endpoint)}
                  disabled={fetchingTags}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-60 text-xs border border-gray-300 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-gray-600 ${fetchingTags ? 'animate-spin' : ''}`} />
                  <span>{fetchingTags ? 'Scanning...' : 'Fetch Models'}</span>
                </button>
              </div>

              {/* Quick URL Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[11px] text-gray-400 font-medium">Quick Presets:</span>
                {[
                  { label: 'Localhost (11434)', url: 'http://localhost:11434' },
                  { label: '127.0.0.1:11434', url: 'http://127.0.0.1:11434' },
                  { label: 'LM Studio (:1234)', url: 'http://localhost:1234' },
                ].map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, endpoint: preset.url }));
                      fetchOllamaTags(preset.url);
                    }}
                    className={`text-[11px] font-mono px-2.5 py-1 rounded border transition-colors ${
                      formData.endpoint === preset.url
                        ? 'bg-blue-100 text-blue-800 border-blue-300 font-semibold'
                        : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {showDeploymentHelp && (
                <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-xl space-y-2 text-xs text-blue-950 animate-in fade-in duration-150">
                  <div className="flex items-center gap-1.5 font-bold text-blue-900">
                    <Globe className="w-4 h-4 text-blue-600" />
                    <span>Connecting Ollama from Deployed Web App:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-[11px] text-blue-900/90 leading-relaxed">
                    <li>
                      <strong>Tunnel URL:</strong> When deployed on the cloud, run <code>ngrok http 11434</code> or Cloudflare Tunnel on your laptop and paste the HTTPS URL above.
                    </li>
                    <li>
                      <strong>Local Direct Connection:</strong> Start Ollama with origin permission: <code className="bg-white px-1 py-0.5 rounded border border-blue-200 font-mono">OLLAMA_ORIGINS="*" ollama serve</code>
                    </li>
                    <li>
                      <strong>Cloud GPU Server:</strong> Set <code>http://your-server-ip:11434</code> with optional API key.
                    </li>
                  </ul>
                </div>
              )}
            </div>

            {/* 2. Model Name Selector */}
            <div className="space-y-2 bg-blue-50/40 p-4 rounded-xl border border-blue-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <label htmlFor="llm-screen-model" className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                    Model Name (Populated via /api/tags)
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => setUseCustomModelInput(!useCustomModelInput)}
                  className="text-xs text-blue-700 hover:text-blue-900 font-semibold underline underline-offset-2 cursor-pointer"
                >
                  {useCustomModelInput ? '← Select from detected list' : '+ Type custom model tag'}
                </button>
              </div>

              {!useCustomModelInput ? (
                <div className="space-y-2">
                  <div className="relative">
                    <select
                      id="llm-screen-model"
                      value={formData.modelName}
                      onChange={(e) => {
                        if (e.target.value === '__custom__') {
                          setUseCustomModelInput(true);
                        } else {
                          setFormData({ ...formData, modelName: e.target.value });
                        }
                      }}
                      className="w-full pl-3 pr-9 py-2.5 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 text-sm font-mono appearance-none font-medium cursor-pointer shadow-xs"
                    >
                      {availableModels.length > 0 ? (
                        <>
                          <optgroup label={`Detected Models from Server (${availableModels.length})`}>
                            {availableModels.map((model) => (
                              <option key={model} value={model}>
                                {model}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Custom Option">
                            <option value="__custom__">+ Enter custom model name...</option>
                          </optgroup>
                        </>
                      ) : (
                        <>
                          {formData.modelName && (
                            <option value={formData.modelName}>{formData.modelName} (Current)</option>
                          )}
                          <option value="llama3:latest">llama3:latest (Default)</option>
                          <option value="llama3.2:latest">llama3.2:latest</option>
                          <option value="deepseek-r1:8b">deepseek-r1:8b</option>
                          <option value="deepseek-r1:latest">deepseek-r1:latest</option>
                          <option value="mistral:latest">mistral:latest</option>
                          <option value="codellama:latest">codellama:latest</option>
                          <option value="qwen2.5-coder:latest">qwen2.5-coder:latest</option>
                          <option value="__custom__">+ Enter custom model name...</option>
                        </>
                      )}
                    </select>
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                      <ChevronDown className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {availableModels.length > 0
                        ? `✓ Found ${availableModels.length} models from Ollama /api/tags`
                        : 'Tip: Run `ollama run llama3` or click "Fetch Models" to scan available models.'}
                    </span>
                    {availableModels.length > 0 && (
                      <span className="font-mono text-blue-700 font-semibold">Active: {formData.modelName}</span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    id="llm-screen-model-custom"
                    value={formData.modelName}
                    onChange={(e) => setFormData({ ...formData, modelName: e.target.value })}
                    placeholder="e.g. llama3:8b, mistral, deepseek-r1:7b"
                    className="w-full px-3 py-2 bg-white border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-900 text-sm font-mono shadow-xs"
                    autoFocus
                  />
                  <p className="text-[11px] text-gray-500">
                    Enter any custom model identifier from your local or remote LLM server.
                  </p>
                </div>
              )}
            </div>

            {/* Test and Save Actions */}
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                id="btn-screen-test-connect"
                onClick={handleTestConnection}
                disabled={testing}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-60 text-sm shadow-xs cursor-pointer"
              >
                {testing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Testing Connection...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    <span>Connect & Verify Server</span>
                  </>
                )}
              </button>

              <button
                type="button"
                id="btn-screen-save-config"
                onClick={handleApplyConfig}
                className="px-6 py-2.5 bg-gray-900 hover:bg-black text-white font-bold rounded-lg text-sm transition-all shadow-xs cursor-pointer"
              >
                Save Settings
              </button>
            </div>

            {/* Test Status Banner */}
            {testResult && (
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs animate-in fade-in duration-200 ${
                  testResult.success
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-amber-50 border-amber-300 text-amber-900'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between font-bold">
                    <span>{testResult.message}</span>
                    {testResult.latencyMs && (
                      <span className="text-[10px] bg-white px-2 py-0.5 rounded-md font-mono border border-emerald-200 text-emerald-700">
                        {testResult.latencyMs}ms
                      </span>
                    )}
                  </div>
                  {testResult.success && (
                    <p className="text-[11px] text-emerald-700">
                      Server is verified and ready. Student commits will be evaluated with model{' '}
                      <span className="font-mono font-bold">{formData.modelName}</span>.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Prompt & Rubric */}
            <div className="space-y-1.5 pt-3 border-t border-gray-100">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Academic Rubric System Prompt (1.0 to 5.0 scale)
              </label>
              <textarea
                id="llm-screen-system-prompt"
                rows={3}
                value={formData.customSystemPrompt || 'You are an academic code evaluator. Grade commits objectively on 1-5 scale with detailed code justification.'}
                onChange={(e) => setFormData({ ...formData, customSystemPrompt: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-xs font-mono"
                placeholder="Instructions for grading additions, deletions, code quality and rubric scale..."
              />
            </div>

            {/* Temperature & API Key */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <label className="text-xs font-semibold text-gray-700">Temperature</label>
                  <span className="text-xs font-mono text-gray-500">{formData.temperature ?? 0.2}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={formData.temperature ?? 0.2}
                  onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-700">API Key (Optional / If Remote)</label>
                <input
                  type="password"
                  value={formData.apiKey || ''}
                  onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Status & Evaluated Commits Quick View */}
        <div className="space-y-6">
          {/* Status Box */}
          <div className="bg-[#111827] text-white p-6 rounded-xl shadow-xs border border-gray-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-base text-white">Live Evaluator Status</h3>
              </div>
              <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 ${
                formData.connectionStatus === 'connected'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                  : formData.connectionStatus === 'error'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                  : 'bg-gray-700/50 text-gray-300 border-gray-600'
              }`}>
                {formData.connectionStatus === 'connected' && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
                {formData.connectionStatus === 'connected' ? 'CONNECTED' : 'OFFLINE'}
              </span>
            </div>

            <div className="p-3.5 bg-gray-800/80 rounded-lg border border-gray-700/80 space-y-2 text-xs text-gray-300">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Server Endpoint:</span>
                <span className="font-mono text-gray-200 text-[11px] bg-gray-900 px-1.5 py-0.5 rounded border border-gray-700 truncate max-w-[160px]">
                  {formData.endpoint}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Selected Model:</span>
                <span className="font-mono text-blue-300 font-bold text-[11px]">
                  {formData.modelName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Graded Commits:</span>
                <span className="font-mono text-emerald-400 font-bold text-xs">
                  {evaluatedCount} / {commits.length}
                </span>
              </div>
            </div>

            {commits.length > 0 && onBatchEvaluateAll && (
              <button
                type="button"
                onClick={onBatchEvaluateAll}
                disabled={isBatchEvaluating}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                <span>Evaluate All {commits.length} Commits</span>
              </button>
            )}
          </div>

          {/* Recent Evaluations list */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3">
            <h4 className="font-bold text-sm text-gray-900">Recent Graded Commits</h4>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {commits.filter((c) => c.evaluation).length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">
                  No commits graded yet. Click "Connect & Verify" above or "Grade" on any commit.
                </p>
              ) : (
                commits
                  .filter((c) => c.evaluation)
                  .slice(0, 5)
                  .map((commit) => (
                    <div
                      key={commit.id}
                      onClick={() => onViewEvaluation && onViewEvaluation(commit)}
                      className="p-3 bg-gray-50 hover:bg-blue-50/50 rounded-lg border border-gray-200 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-gray-900">
                          {commit.shortHash}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {commit.evaluation?.score.toFixed(1)} / 5.0
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 truncate">{commit.message}</p>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
