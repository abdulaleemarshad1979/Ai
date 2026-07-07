import React, { useState, useEffect } from "react";
import { Key, Shield, HardDrive, Cpu, Save, CheckCircle, HelpCircle } from "lucide-react";
import { APIKeys, RoutingRule, RoleType } from "../types";

const ROLE_LABELS: Record<RoleType, { title: string; desc: string }> = {
  ceo: { title: "Planner & Architect", desc: "Deconstructs goal into tasks, assigns roles." },
  backend_engineer: { title: "Backend Engineer", desc: "Generates robust server/API code." },
  frontend_engineer: { title: "Frontend Engineer", desc: "Generates components & interactive templates." },
  database_engineer: { title: "Database Engineer", desc: "Creates tables, migrations, and schema edits." },
  ai_engineer: { title: "AI/ML Engineer", desc: "Refines prompts, instructions, and agent flows." },
  qa_engineer: { title: "QA Analyst", desc: "Validates code structure and implements specs." },
  security_engineer: { title: "Security Specialist", desc: "Sanitizes fields and checks vulnerabilities." },
  docs_engineer: { title: "Docs Engineer", desc: "Builds Pull Request logs and markdown changelogs." },
};

const PROVIDERS = [
  { value: "gemini", label: "Google Gemini" },
  { value: "openai", label: "OpenAI GPT" },
  { value: "anthropic", label: "Anthropic Claude" },
  { value: "ollama", label: "Local Ollama" },
];

const MODELS: Record<string, string[]> = {
  gemini: ["gemini-3.5-flash", "gemini-3.1-pro-preview", "gemini-3.1-flash-lite"],
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "o1-mini"],
  anthropic: ["claude-3-5-sonnet-latest", "claude-3-5-haiku-latest", "claude-3-opus-20240229"],
  ollama: ["llama3", "mistral", "codegemma", "qwen2.5-coder"],
};

export default function Settings() {
  const [apiKeys, setApiKeys] = useState<APIKeys>({
    geminiKey: "",
    openaiKey: "",
    anthropicKey: "",
    ollamaUrl: "",
  });

  const [rules, setRules] = useState<Record<string, RoutingRule>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/db");
      const data = await res.json();
      if (data) {
        setApiKeys(data.apiKeys);
        setRules(data.routingRules);
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyChange = (field: keyof APIKeys, val: string) => {
    setApiKeys((prev) => ({ ...prev, [field]: val }));
  };

  const handleRuleChange = (role: string, field: "provider" | "model", value: string) => {
    setRules((prev) => {
      const current = prev[role] || { role: role as RoleType, provider: "gemini", model: "gemini-3.5-flash" };
      const updated = { ...current, [field]: value };
      
      // Auto-set first model of new provider
      if (field === "provider") {
        updated.model = MODELS[value]?.[0] || "";
      }
      
      return { ...prev, [role]: updated };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKeys, routingRules: rules }),
      });
      if (res.ok) {
        setSaveStatus("success");
        setTimeout(() => setSaveStatus(null), 3500);
      } else {
        setSaveStatus("error");
      }
    } catch (e) {
      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 dark:border-white"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-sans font-medium tracking-tight text-slate-900 dark:text-slate-100">
          Company Settings
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          Configure your LLM model endpoints, routing tables, and API secrets securely.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Credentials Section */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <Shield className="h-5 w-5 text-indigo-500" />
            <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">Secure API Credentials</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Google Gemini API Key
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="Injected automatically if set in Secrets"
                  value={apiKeys.geminiKey}
                  onChange={(e) => handleKeyChange("geminiKey", e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Stored safely on the backend server. Leave blank to use AI Studio Secrets.
              </p>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                OpenAI API Key
              </label>
              <input
                type="password"
                placeholder={apiKeys.openaiKey ? "********" : "Enter OpenAI key (sk-...)"}
                value={apiKeys.openaiKey}
                onChange={(e) => handleKeyChange("openaiKey", e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Anthropic API Key
              </label>
              <input
                type="password"
                placeholder={apiKeys.anthropicKey ? "********" : "Enter Anthropic key"}
                value={apiKeys.anthropicKey}
                onChange={(e) => handleKeyChange("anthropicKey", e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Ollama Local Endpoint
              </label>
              <input
                type="text"
                placeholder="e.g. http://localhost:11434"
                value={apiKeys.ollamaUrl}
                onChange={(e) => handleKeyChange("ollamaUrl", e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Model Routing Section */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/80 shadow-sm p-6 space-y-4">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <Cpu className="h-5 w-5 text-violet-500" />
            <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">Agent Routing Table</h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {Object.keys(ROLE_LABELS).map((roleKey) => {
              const rule = rules[roleKey] || { role: roleKey as RoleType, provider: "gemini", model: "gemini-3.5-flash" };
              const meta = ROLE_LABELS[roleKey as RoleType];

              return (
                <div key={roleKey} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 first:pt-0">
                  <div className="max-w-md">
                    <h3 className="text-sm font-medium text-slate-800 dark:text-slate-200">{meta.title}</h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{meta.desc}</p>
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Provider Select */}
                    <select
                      value={rule.provider}
                      onChange={(e) => handleRuleChange(roleKey, "provider", e.target.value)}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-850 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    >
                      {PROVIDERS.map((p) => (
                        <option key={p.value} value={p.value} className="bg-white dark:bg-slate-900">
                          {p.label}
                        </option>
                      ))}
                    </select>

                    {/* Model Select */}
                    <select
                      value={rule.model}
                      onChange={(e) => handleRuleChange(roleKey, "model", e.target.value)}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-white dark:bg-slate-850 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 min-w-[150px]"
                    >
                      {MODELS[rule.provider]?.map((m) => (
                        <option key={m} value={m} className="bg-white dark:bg-slate-900">
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action controls */}
        <div className="flex items-center space-x-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center space-x-2 px-5 py-2.5 bg-indigo-600 dark:bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium text-sm transition shadow-sm disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? "Saving Changes..." : "Save Configuration"}</span>
          </button>

          {saveStatus === "success" && (
            <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400 text-sm animate-fadeIn">
              <CheckCircle className="h-4 w-4" />
              <span>Settings successfully persisted to server disk.</span>
            </div>
          )}

          {saveStatus === "error" && (
            <div className="text-rose-600 dark:text-rose-400 text-sm animate-fadeIn">
              ⚠️ An error occurred saving configuration. Verify server link.
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
