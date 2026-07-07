import React, { useState, useEffect } from "react";
import {
  Cpu,
  Settings as SettingsIcon,
  FolderPlus,
  Layers,
  Sparkles,
  GitBranch,
  ArrowRight,
  Database,
  Terminal,
  RefreshCw,
  Sun,
  Moon,
} from "lucide-react";
import { Project, Workspace } from "./types";
import Settings from "./components/Settings";
import ProjectDetail from "./components/ProjectDetail";

export default function App() {
  const [activeTab, setActiveTab] = useState<"projects" | "settings">("projects");
  const [projects, setProjects] = useState<Record<string, Project>>({});
  const [workspaces, setWorkspaces] = useState<Record<string, Workspace>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // Theme support
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });

  // New project form state
  const [newTitle, setNewTitle] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");

  // New workspace form state
  const [newWSName, setNewWSName] = useState("");
  const [newWSRepoUrl, setNewWSRepoUrl] = useState("");
  const [newWSToken, setNewWSToken] = useState("");
  const [isSimulated, setIsSimulated] = useState(true);

  const [loading, setLoading] = useState(true);
  const [creatingProject, setCreatingProject] = useState(false);
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);

  useEffect(() => {
    fetchDB();
  }, []);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("darkMode", "true");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("darkMode", "false");
    }
  }, [darkMode]);

  const fetchDB = async () => {
    try {
      const res = await fetch("/api/db");
      const data = await res.json();
      if (data) {
        setProjects(data.projects || {});
        setWorkspaces(data.workspaces || {});
        
        // Auto-select first workspace in list if any
        const wsKeys = Object.keys(data.workspaces || {});
        if (wsKeys.length > 0 && !selectedWorkspaceId) {
          setSelectedWorkspaceId(wsKeys[0]);
        }

        // Auto-select first project in list if any and none selected
        const prjKeys = Object.keys(data.projects || {});
        if (prjKeys.length > 0 && !selectedProjectId) {
          setSelectedProjectId(prjKeys[0]);
        }
      }
    } catch (e) {
      console.error("Failed to fetch database state:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingWorkspace(true);
    try {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newWSName,
          repoUrl: isSimulated ? "" : newWSRepoUrl,
          githubToken: isSimulated ? "" : newWSToken,
          isSimulated,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setNewWSName("");
        setNewWSRepoUrl("");
        setNewWSToken("");
        setIsSimulated(true);
        await fetchDB();
        if (data.workspace) {
          setSelectedWorkspaceId(data.workspace.id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingWorkspace(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newGoal || !selectedWorkspaceId) return;

    setCreatingProject(true);
    try {
      const res = await fetch("/api/project", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          goal: newGoal,
          workspaceId: selectedWorkspaceId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setNewTitle("");
        setNewGoal("");
        await fetchDB();
        if (data.projectId) {
          setSelectedProjectId(data.projectId);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingProject(false);
    }
  };

  // Seed default workspaces if empty for easy trial
  const handleQuickSeed = async () => {
    setCreatingWorkspace(true);
    try {
      await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Interview Coach Client",
          isSimulated: true,
        }),
      });
      await fetchDB();
    } catch (e) {
      console.error(e);
    } finally {
      setCreatingWorkspace(false);
    }
  };

  const selectedProject = selectedProjectId ? projects[selectedProjectId] : null;

  return (
    <div className="min-h-screen bg-[#FBFBFC] dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      {/* Dynamic Top bar */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 px-6 py-4 flex items-center justify-between transition-colors">
        <div className="flex items-center space-x-3">
          <div className="bg-slate-950 dark:bg-slate-800 p-2 rounded-xl text-white flex items-center justify-center shadow-md">
            <Cpu className="h-5 w-5 text-indigo-400" />
          </div>
          <div>
            <span className="font-mono text-[9px] font-bold text-indigo-500 dark:text-indigo-400 uppercase tracking-widest block leading-none font-semibold">
              Enterprise
            </span>
            <h1 className="text-base font-medium text-slate-900 dark:text-slate-100 tracking-tight mt-0.5">
              AI Company Orchestrator
            </h1>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {/* Active Tab switches */}
          <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800/70 p-1 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
            <button
              onClick={() => setActiveTab("projects")}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 cursor-pointer ${
                activeTab === "projects"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition flex items-center space-x-1.5 cursor-pointer ${
                activeTab === "settings"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              <SettingsIcon className="h-3.5 w-3.5" />
              <span>Routing Rules</span>
            </button>
          </div>

          {/* Theme Switcher Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Body Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {activeTab === "settings" ? (
          <Settings />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left side sidebars: Workspace Setup and Projects list */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Workspace creation and selection */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-2">
                    <Database className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                    <span>Workspace Hub</span>
                  </h2>
                  {Object.keys(workspaces).length === 0 && (
                    <button
                      onClick={handleQuickSeed}
                      disabled={creatingWorkspace}
                      className="text-[10px] font-mono font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 px-2.5 py-1 rounded border border-indigo-200 dark:border-indigo-800/40 cursor-pointer"
                    >
                      Quick Seed
                    </button>
                  )}
                </div>

                {Object.keys(workspaces).length > 0 ? (
                  <div className="space-y-3">
                    <label className="block text-xs font-mono text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Active Workspace Environment
                    </label>
                    <select
                      value={selectedWorkspaceId}
                      onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 dark:text-slate-200"
                    >
                      {Object.keys(workspaces).map((key) => {
                        const ws = workspaces[key];
                        return (
                          <option key={ws.id} value={ws.id} className="bg-white dark:bg-slate-900">
                            {ws.name} ({ws.isSimulated ? "Simulated" : "Git Repo"})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 dark:text-slate-500 text-center py-4 font-mono bg-slate-50 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/60 rounded-xl">
                    No workspaces configured. Seeding is recommended.
                  </div>
                )}

                {/* Create Workspace Modal-Form */}
                <details className="group">
                  <summary className="list-none flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer select-none">
                    <span className="flex items-center space-x-1.5">
                      <FolderPlus className="h-3.5 w-3.5 text-indigo-500" />
                      <span>Register New Workspace</span>
                    </span>
                    <span className="text-[10px] group-open:rotate-180 transition-transform">▼</span>
                  </summary>

                  <form onSubmit={handleCreateWorkspace} className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800/80 mt-3">
                    <div>
                      <label className="block text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase mb-1">Workspace Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. My Express App"
                        value={newWSName}
                        onChange={(e) => setNewWSName(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="flex items-center space-x-2 py-1">
                      <input
                        type="checkbox"
                        id="isSimulated"
                        checked={isSimulated}
                        onChange={(e) => setIsSimulated(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500 h-3.5 w-3.5 cursor-pointer bg-white dark:bg-slate-800"
                      />
                      <label htmlFor="isSimulated" className="text-xs text-slate-600 dark:text-slate-400 font-mono select-none cursor-pointer">
                        Simulated Local Sandbox
                      </label>
                    </div>

                    {!isSimulated && (
                      <div className="space-y-3 animate-fadeIn">
                        <div>
                          <label className="block text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase mb-1">GitHub Repo URL</label>
                          <input
                            type="url"
                            required
                            placeholder="https://github.com/owner/repo"
                            value={newWSRepoUrl}
                            onChange={(e) => setNewWSRepoUrl(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase mb-1">GitHub PAT (Token)</label>
                          <input
                            type="password"
                            required
                            placeholder="Fine-grained Personal Access Token"
                            value={newWSToken}
                            onChange={(e) => setNewWSToken(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs bg-slate-50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={creatingWorkspace}
                      className="w-full text-center py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-medium text-xs rounded-lg transition cursor-pointer"
                    >
                      {creatingWorkspace ? "Creating..." : "Add Workspace"}
                    </button>
                  </form>
                </details>
              </div>

              {/* Start new features / orchestrations */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <span>Request AI Project Run</span>
                </h2>

                <form onSubmit={handleCreateProject} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase mb-1">Project Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Add Database Support"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono text-slate-400 dark:text-slate-500 uppercase mb-1">Plain English Request</label>
                    <textarea
                      required
                      rows={3}
                      placeholder="e.g. Create a user registration database migration, secure JWT auth route on the backend, and standard login layouts."
                      value={newGoal}
                      onChange={(e) => setNewGoal(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none leading-relaxed"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={creatingProject || !selectedWorkspaceId}
                    className="w-full py-2.5 bg-slate-950 dark:bg-indigo-600 hover:bg-slate-900 dark:hover:bg-indigo-500 text-white font-medium text-xs rounded-xl transition flex items-center justify-center space-x-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <span>{creatingProject ? "Kicking off Agents..." : "Run Multi-Model Company Pipeline"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>

              {/* Existing Projects List Sidebar selection */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-5 space-y-3">
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center space-x-2">
                  <GitBranch className="h-4 w-4 text-indigo-500" />
                  <span>Projects History</span>
                </h2>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {Object.keys(projects).length === 0 ? (
                    <p className="text-xs text-slate-400 dark:text-slate-500 text-center py-6 font-mono bg-slate-50 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/60 rounded-xl">
                      No active pipelines. Run one above to initiate!
                    </p>
                  ) : (
                    Object.keys(projects)
                      .map((key) => projects[key])
                      .sort((a, b) => b.createdAt - a.createdAt)
                      .map((p) => {
                        const isSelected = selectedProjectId === p.id;
                        return (
                          <button
                            key={p.id}
                            onClick={() => setSelectedProjectId(p.id)}
                            className={`w-full text-left p-3 rounded-xl border text-xs transition flex flex-col space-y-1 cursor-pointer ${
                              isSelected
                                ? "bg-slate-950 dark:bg-indigo-650 border-slate-950 dark:border-indigo-600 text-white shadow-md"
                                : "bg-white dark:bg-slate-800/40 border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-750 text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            <span className="font-medium truncate">{p.title}</span>
                            <div className="flex items-center justify-between w-full text-[10px] font-mono mt-1 opacity-75">
                              <span className="font-semibold">{p.status.toUpperCase()}</span>
                              <span className="opacity-60">{p.id}</span>
                            </div>
                          </button>
                        );
                      })
                  )}
                </div>
              </div>

            </div>

            {/* Right side board details and task pipeline */}
            <div className="lg:col-span-8">
              {loading ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 p-16 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 dark:border-white mx-auto"></div>
                  <span className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-4 block">Loading environment states...</span>
                </div>
              ) : selectedProject ? (
                <ProjectDetail project={selectedProject} onRefresh={fetchDB} />
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-16 text-center flex flex-col justify-center items-center space-y-4">
                  <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-full text-slate-400 dark:text-slate-500 border border-slate-100 dark:border-slate-800 shadow-inner">
                    <Terminal className="h-10 w-10 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-medium text-slate-800 dark:text-slate-200">Ready to Orchestrate</h3>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-sm">
                      Select an existing project from the history or define a new goal in the sidebar to watch AI agent employees collaborate on real codebases.
                    </p>
                  </div>
                  <button
                    onClick={handleQuickSeed}
                    className="text-xs bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white px-4 py-2 rounded-xl font-medium transition shadow-sm cursor-pointer"
                  >
                    Quick Seed Template Workspace
                  </button>
                </div>
              )}
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
