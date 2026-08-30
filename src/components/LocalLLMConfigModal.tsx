import React, { useState, useEffect, useCallback } from 'react';
import { LocalLLMConfig } from '../types';
import {
  Server,
  Zap,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Cpu,
  Check,
  ChevronDown,
  Sparkles,
  Globe,
  HelpCircle,
} from 'lucide-react';

interface LocalLLMConfigModalProps {
  config: LocalLLMConfig;
  isOpen?: boolean;
  onSave: (config: LocalLLMConfig) => void;
  onClose: () => void;
}

export const LocalLLMConfigModal: React.FC<LocalLLMConfigModalProps> = ({
  config,
  isOpen = true,
  onSave,
  onClose,
}) => {
  const [formData, setFormData] = useState<LocalLLMConfig>({
    ...config,
    endpoint: config.endpoint || 'http://localhost:11434',
    providerType: config.providerType || 'ollama',
    modelName: config.modelName || 'llama3:latest',
  });
  const [fetchingTags, setFetchingTags] = useState(false);
  const [testing, setTesting] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [useCustomModelInput, setUseCustomModelInput] = useState(false);
  const [showDeploymentHelp, setShowDeploymentHelp] = useState(false);
  const [testResult, setTestResult] = useState<{
    success?: boolean;
    message?: string;
    latencyMs?: number;
    models?: string[];
  } | null>(null);

  // Fetch models directly from Ollama's GET /api/tags (proxied via /api/llm/tags and browser fallback)
  const fetchOllamaTags = useCallback(async (targetEndpoint?: string) => {
    const endpointToUse = (targetEndpoint || formData.endpoint || 'http://localhost:11434').trim().replace(/\/+$/, '');
    if (!endpointToUse) return;

    setFetchingTags(true);
    let foundModels: string[] = [];

    // 1. First try backend proxy /api/llm/tags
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
      // Backend proxy failed, attempt browser-direct fallback below
    }

    // 2. If proxy didn't find models, try direct browser fetch (useful if app is deployed and user runs local Ollama)
    if (foundModels.length === 0) {
      try {
        const directRes = await fetch(`${endpointToUse}/api/tags`, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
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

    // 3. Fallback: try /v1/models (OpenAI compatible endpoint)
    if (foundModels.length === 0) {
      try {
        const v1Url = endpointToUse.endsWith('/v1') ? `${endpointToUse}/models` : `${endpointToUse}/v1/models`;
        const v1Res = await fetch(v1Url, {
          method: 'GET',
          headers: formData.apiKey ? { Authorization: `Bearer ${formData.apiKey}` } : {},
        });
        if (v1Res.ok) {
          const v1Data = await v1Res.json();
          if (Array.isArray(v1Data.data) && v1Data.data.length > 0) {
            foundModels = v1Data.data.map((m: any) => m.id);
          }
        }
      } catch {
        // Silent fallback ignore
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

  // Sync state whenever modal opens or config updates
  useEffect(() => {
    if (isOpen) {
      const initial: LocalLLMConfig = {
        ...config,
        endpoint: config.endpoint || 'http://localhost:11434',
        providerType: config.providerType || 'ollama',
        modelName: config.modelName || 'llama3:latest',
      };
      setFormData(initial);
      setTestResult(null);
      setAvailableModels([]);
      setUseCustomModelInput(false);

      // Auto-fetch Ollama tags on open
      fetchOllamaTags(initial.endpoint);
    }
  }, [isOpen, config, fetchOllamaTags]);

  if (isOpen === false) return null;

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);

    const activeModel = formData.modelName?.trim() || availableModels[0] || 'llama3:latest';
    const targetEndpoint = (formData.endpoint || 'http://localhost:11434').trim().replace(/\/+$/, '');

    try {
      // 1. Try backend server test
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

      // 2. If backend proxy couldn't connect, try browser-direct connection test
      if (!isSuccess) {
        try {
          const directStart = Date.now();
          const directRes = await fetch(`${targetEndpoint}/api/tags`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          });
          if (directRes.ok) {
            const directData = await directRes.json();
            isSuccess = true;
            latency = Date.now() - directStart;
            if (Array.isArray(directData.models) && directData.models.length > 0) {
              detectedModels = directData.models.map((m: any) => m.name || m.model || m.id);
            }
            data.message = `Successfully connected via browser direct bridge to ${targetEndpoint}`;
          }
        } catch {
          // Direct also failed
        }
      }

      setTestResult({
        success: isSuccess,
        message: isSuccess
          ? `Successfully connected to Ollama server at ${targetEndpoint}`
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
        onSave(updated);
      } else {
        setFormData((prev) => ({
          ...prev,
          connectionStatus: 'error',
          lastTestedAt: new Date().toISOString(),
          errorMessage: data.message,
        }));
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: `Network error connecting to LLM: ${err.message}`,
      });
      setFormData((prev) => ({
        ...prev,
        connectionStatus: 'error',
        errorMessage: err.message,
      }));
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    const finalModel = formData.modelName?.trim() || availableModels[0] || 'llama3:latest';
    const finalConfig: LocalLLMConfig = {
      ...formData,
      endpoint: (formData.endpoint || 'http://localhost:11434').trim().replace(/\/+$/, ''),
      modelName: finalModel,
    };
    onSave(finalConfig);
    onClose();
  };

  return (
    <div id="llm-config-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/50 backdrop-blur-xs p-4 overflow-y-auto">
      <div id="llm-config-modal-card" className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-[#E5E7EB] animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-4.5 border-b border-[#E5E7EB] flex items-center justify-between bg-gradient-to-r from-gray-50 to-blue-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#111827]">Connect Ollama & LLM Server</h2>
                {formData.connectionStatus === 'connected' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    ACTIVE
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">Configure your Ollama Server URL and select your model for AI grading</p>
            </div>
          </div>
          <button
            id="btn-close-llm-modal"
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-sm font-semibold p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          {/* Server Protocol / Provider Selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
              LLM Engine / Provider
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setFormData((prev) => ({ ...prev, providerType: 'ollama', endpoint: prev.endpoint || 'http://localhost:11434' }));
                  fetchOllamaTags(formData.endpoint || 'http://localhost:11434');
                }}
                className={`p-3 rounded-lg border text-left transition-all ${
                  formData.providerType === 'ollama'
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-bold ring-1 ring-blue-500 shadow-xs'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Ollama Server</span>
                  {formData.providerType === 'ollama' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <div className="text-[10px] text-gray-500 font-normal mt-0.5">Native /api/tags & generate</div>
              </button>

              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, providerType: 'openai-compatible' }))}
                className={`p-3 rounded-lg border text-left transition-all ${
                  formData.providerType === 'openai-compatible'
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-bold ring-1 ring-blue-500 shadow-xs'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>OpenAI Compatible</span>
                  {formData.providerType === 'openai-compatible' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <div className="text-[10px] text-gray-500 font-normal mt-0.5">/v1/chat/completions</div>
              </button>

              <button
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, providerType: 'lm-studio', endpoint: prev.endpoint || 'http://localhost:1234' }))}
                className={`p-3 rounded-lg border text-left transition-all ${
                  formData.providerType === 'lm-studio'
                    ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-bold ring-1 ring-blue-500 shadow-xs'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700 bg-white'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>LM Studio</span>
                  {formData.providerType === 'lm-studio' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <div className="text-[10px] text-gray-500 font-normal mt-0.5">Local Server Port :1234</div>
              </button>
            </div>
          </div>

          {/* 1. Ollama Server URL */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="input-llm-endpoint" className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                Ollama / LLM Server URL
              </label>
              <button
                type="button"
                onClick={() => setShowDeploymentHelp(!showDeploymentHelp)}
                className="text-[11px] text-blue-600 hover:text-blue-800 flex items-center gap-1 font-medium cursor-pointer"
              >
                <HelpCircle className="w-3 h-3" />
                <span>Deployed App Guide</span>
              </button>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Server className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  id="input-llm-endpoint"
                  value={formData.endpoint}
                  onChange={(e) => {
                    const newEndpoint = e.target.value;
                    setFormData({ ...formData, endpoint: newEndpoint });
                  }}
                  placeholder="http://localhost:11434 or https://your-tunnel-url.ngrok.io"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 text-sm font-mono shadow-xs"
                />
              </div>

              <button
                type="button"
                id="btn-fetch-ollama-tags"
                onClick={() => fetchOllamaTags(formData.endpoint)}
                disabled={fetchingTags}
                className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-60 text-xs border border-gray-300 shrink-0 cursor-pointer"
                title="Call Ollama's GET /api/tags to refresh model list"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-gray-600 ${fetchingTags ? 'animate-spin' : ''}`} />
                <span>{fetchingTags ? 'Scanning...' : 'Fetch Models'}</span>
              </button>
            </div>

            {/* Presets */}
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
                  className={`text-[11px] font-mono px-2 py-0.5 rounded border transition-colors ${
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
                  <span>Connecting to Ollama from Deployed Web App:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-blue-900/90 leading-relaxed">
                  <li>
                    <strong>Public/Tunnel URL:</strong> If this app is deployed on the cloud, you can expose your local Ollama via <code>ngrok http 11434</code> or Cloudflare Tunnel and paste the HTTPS URL above.
                  </li>
                  <li>
                    <strong>Local CORS Access:</strong> To allow the browser to connect to local Ollama directly, start Ollama with: <code className="bg-white px-1 py-0.5 rounded border border-blue-200 font-mono">OLLAMA_ORIGINS="*" ollama serve</code>
                  </li>
                  <li>
                    <strong>Remote Server:</strong> If Ollama runs on a cloud server/GPU instance, enter <code>http://your-server-ip:11434</code> with optional API key.
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* 2. Model Name Dropdown (Populated automatically via Ollama GET /api/tags) */}
          <div className="space-y-2 bg-blue-50/40 p-4 rounded-xl border border-blue-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <label htmlFor="select-llm-model" className="block text-xs font-bold text-gray-900 uppercase tracking-wider">
                  Model Name (Populated via /api/tags)
                </label>
              </div>
              <button
                type="button"
                onClick={() => setUseCustomModelInput(!useCustomModelInput)}
                className="text-[11px] text-blue-700 hover:text-blue-900 font-semibold underline underline-offset-2 cursor-pointer"
              >
                {useCustomModelInput ? '← Choose from dropdown' : '+ Type custom model'}
              </button>
            </div>

            {!useCustomModelInput ? (
              <div className="space-y-2">
                <div className="relative">
                  <select
                    id="select-llm-model"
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
                        <optgroup label={`Detected from Ollama Server (${availableModels.length} models)`}>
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

                <div className="flex items-center justify-between text-[11px] text-gray-500">
                  <span>
                    {availableModels.length > 0
                      ? `✓ Found ${availableModels.length} models from Ollama /api/tags`
                      : 'Tip: Run `ollama run llama3` or click "Fetch Models" to populate detected models.'}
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
                  id="input-llm-model-custom"
                  value={formData.modelName}
                  onChange={(e) => setFormData({ ...formData, modelName: e.target.value })}
                  placeholder="e.g. llama3:8b, mistral, deepseek-r1:7b"
                  className="w-full px-3 py-2 bg-white border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 text-sm font-mono shadow-xs"
                  autoFocus
                />
                <p className="text-[11px] text-gray-500">
                  Enter any custom model tag available in your local Ollama library.
                </p>
              </div>
            )}
          </div>

          {/* Test & Connect Action Button */}
          <div className="pt-1">
            <button
              type="button"
              id="btn-test-and-connect-llm"
              onClick={handleTestConnection}
              disabled={testing}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-60 text-sm shadow-xs cursor-pointer"
            >
              {testing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Connecting to Ollama & Verifying...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                  <span>Connect & Verify Server</span>
                </>
              )}
            </button>
          </div>

          {/* Test Status Feedback Banner */}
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
                    Ollama server is active and ready. Real student commits will be evaluated using model{' '}
                    <span className="font-mono font-bold">{formData.modelName}</span>.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Academic Rubric & Prompt Settings */}
          <div className="space-y-1.5 pt-2 border-t border-gray-100">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
              Evaluation Rubric Prompt (1.0 to 5.0 scale)
            </label>
            <textarea
              id="input-llm-system-prompt"
              rows={2}
              value={formData.customSystemPrompt || 'You are an academic code evaluator. Grade commits objectively on 1-5 scale with detailed code justification.'}
              onChange={(e) => setFormData({ ...formData, customSystemPrompt: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-xs font-mono"
              placeholder="Instructions for grading additions, deletions, and code quality..."
            />
          </div>

          {/* Temperature & Optional API Key */}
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
                className="w-full px-3 py-1.5 bg-white border border-[#E5E7EB] rounded-lg focus:ring-2 focus:ring-blue-500 text-gray-800 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-[#E5E7EB] bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                formData.connectionStatus === 'connected'
                  ? 'bg-emerald-500 shadow-xs shadow-emerald-300 animate-pulse'
                  : formData.connectionStatus === 'error'
                  ? 'bg-amber-500'
                  : 'bg-gray-300'
              }`}
            />
            <span className="font-semibold text-gray-700">
              Status:{' '}
              {formData.connectionStatus === 'connected' ? (
                <span className="text-emerald-700 font-bold">Active & Connected</span>
              ) : formData.connectionStatus === 'error' ? (
                <span className="text-amber-700">Offline / Check Server</span>
              ) : (
                <span className="text-gray-500">Not Connected</span>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-semibold text-xs rounded-lg hover:bg-gray-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              id="btn-save-llm-settings"
              onClick={handleSave}
              className="px-5 py-2 bg-gray-900 hover:bg-black text-white font-bold text-xs rounded-lg transition-all shadow-xs cursor-pointer"
            >
              Save & Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
