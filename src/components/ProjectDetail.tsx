import React, { useState, useEffect } from "react";
import {
  Play,
  CheckCircle,
  Clock,
  Code,
  AlertTriangle,
  GitPullRequest,
  DollarSign,
  ChevronDown,
  ChevronUp,
  FileText,
  Terminal,
  RefreshCw,
  Cpu,
} from "lucide-react";
import { Project, Task, RoleType } from "../types";
import WorkspaceViewer from "./WorkspaceViewer";

interface ProjectDetailProps {
  project: Project;
  onRefresh: () => void;
}

const ROLE_BADGES: Record<RoleType, { label: string; bg: string; text: string }> = {
  ceo: { 
    label: "CEO / Planner", 
    bg: "bg-slate-100 dark:bg-slate-800 border border-slate-200/50 dark:border-slate-700/50", 
    text: "text-slate-700 dark:text-slate-300" 
  },
  backend_engineer: { 
    label: "Backend Dev", 
    bg: "bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/50 dark:border-blue-900/40", 
    text: "text-blue-700 dark:text-blue-300" 
  },
  frontend_engineer: { 
    label: "Frontend UI", 
    bg: "bg-pink-50/70 dark:bg-pink-950/40 border border-pink-200/50 dark:border-pink-900/40", 
    text: "text-pink-700 dark:text-pink-300" 
  },
  database_engineer: { 
    label: "Database DBA", 
    bg: "bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/50 dark:border-indigo-900/40", 
    text: "text-indigo-700 dark:text-indigo-300" 
  },
  ai_engineer: { 
    label: "AI Specialist", 
    bg: "bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200/50 dark:border-violet-900/40", 
    text: "text-violet-700 dark:text-violet-300" 
  },
  qa_engineer: { 
    label: "QA Tester", 
    bg: "bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/40", 
    text: "text-emerald-700 dark:text-emerald-300" 
  },
  security_engineer: { 
    label: "Security Sec", 
    bg: "bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200/50 dark:border-amber-900/40", 
    text: "text-amber-700 dark:text-amber-300" 
  },
  docs_engineer: { 
    label: "Docs Writer", 
    bg: "bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200/50 dark:border-teal-900/40", 
    text: "text-teal-700 dark:text-teal-300" 
  },
};

export default function ProjectDetail({ project, onRefresh }: ProjectDetailProps) {
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [retriggering, setRetriggering] = useState(false);
  const [showWorkspaceExplorer, setShowWorkspaceExplorer] = useState(false);

  // Auto-refresh while pipeline is running
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (project.status === "planning" || project.status === "executing") {
      interval = setInterval(() => {
        onRefresh();
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [project.status]);

  const toggleTask = (taskId: string) => {
    setExpandedTask(expandedTask === taskId ? null : taskId);
  };

  const handleRetrigger = async () => {
    setRetriggering(true);
    try {
      const res = await fetch(`/api/project/${project.id}/run`, {
        method: "POST",
      });
      if (res.ok) {
        onRefresh();
      }
    } catch (e) {
      console.error("Retrigger failed:", e);
    } finally {
      setRetriggering(false);
    }
  };

  // Calculate total project statistics
  const totalCost = project.tasks.reduce((sum, t) => sum + (t.costUsd || 0), 0);
  const completedTasks = project.tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Project Banner Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2.5">
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                project.status === "completed"
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/50"
                  : project.status === "failed"
                  ? "bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50"
                  : "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50 animate-pulse"
              }`}
            >
              {project.status === "planning" && "CEO is Planning Tasks..."}
              {project.status === "executing" && "Agents Working..."}
              {project.status === "completed" && "Project Completed & PR Opened"}
              {project.status === "failed" && "Pipeline Halted / Error"}
            </span>
            <span className="text-xs font-mono text-slate-400 dark:text-slate-500">ID: {project.id}</span>
          </div>
          <h1 className="text-2xl font-sans font-medium tracking-tight text-slate-900 dark:text-slate-100">
            {project.title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Goal:</span> {project.goal}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            onClick={() => setShowWorkspaceExplorer(!showWorkspaceExplorer)}
            className="flex items-center space-x-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-medium transition cursor-pointer"
          >
            <Code className="h-4 w-4 text-slate-400 dark:text-slate-500" />
            <span>{showWorkspaceExplorer ? "Hide Codebase" : "Inspect Codebase"}</span>
          </button>

          {(project.status === "completed" || project.status === "failed") && (
            <button
              onClick={handleRetrigger}
              disabled={retriggering}
              className="flex items-center space-x-1.5 px-4 py-2 bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white rounded-xl text-xs font-medium transition disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${retriggering ? "animate-spin" : ""}`} />
              <span>{retriggering ? "Re-triggering..." : "Re-run Pipeline"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Workspace Explorer */}
      {showWorkspaceExplorer && (
        <div className="animate-slideDown">
          <WorkspaceViewer workspaceId={project.workspaceId} onClose={() => setShowWorkspaceExplorer(false)} />
        </div>
      )}

      {/* Stats Summary Line */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-4">
          <span className="text-[10px] font-mono font-medium tracking-wider text-slate-400 dark:text-slate-500 uppercase">Total Tasks</span>
          <p className="text-xl font-medium text-slate-900 dark:text-slate-100 mt-1">{project.tasks.length || "-"}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-4">
          <span className="text-[10px] font-mono font-medium tracking-wider text-slate-400 dark:text-slate-500 uppercase">Completed</span>
          <p className="text-xl font-medium text-slate-900 dark:text-slate-100 mt-1">
            {completedTasks} / {project.tasks.length || "-"}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-4">
          <span className="text-[10px] font-mono font-medium tracking-wider text-slate-400 dark:text-slate-500 uppercase">Estimated Costs</span>
          <p className="text-xl font-medium text-slate-900 dark:text-slate-100 mt-1 flex items-center text-slate-700 dark:text-slate-300">
            <DollarSign className="h-4 w-4 shrink-0 -mr-0.5 text-slate-400" />
            <span>{totalCost.toFixed(5)}</span>
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/60 shadow-sm p-4">
          <span className="text-[10px] font-mono font-medium tracking-wider text-slate-400 dark:text-slate-500 uppercase">Working Space</span>
          <p className="text-xs font-mono text-indigo-500 dark:text-indigo-400 mt-2 truncate bg-indigo-500/5 dark:bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/10 dark:border-indigo-500/20">
            {project.workspaceId}
          </p>
        </div>
      </div>

      {/* Pipeline Board and Tasks Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">Orchestrated Task Lifecycle</h2>

        {project.tasks.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800/60 p-12 text-center flex flex-col justify-center items-center space-y-3">
            <Cpu className="h-10 w-10 text-indigo-400 animate-pulse" />
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Deconstructing Project Goal</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-md mx-auto">
                The Planner model (CEO) is evaluating requirements, referencing starter files, and structuring dependency trees...
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {project.tasks.map((task) => {
              const isExpanded = expandedTask === task.id;
              const meta = ROLE_BADGES[task.role] || { label: task.role, bg: "bg-slate-100 dark:bg-slate-800", text: "text-slate-700 dark:text-slate-300" };

              return (
                <div
                  key={task.id}
                  className={`bg-white dark:bg-slate-900 rounded-xl border transition-all overflow-hidden ${
                    isExpanded 
                      ? "border-slate-300 dark:border-slate-700 ring-2 ring-slate-950/5 dark:ring-indigo-500/5" 
                      : "border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700 shadow-sm"
                  }`}
                >
                  {/* Task Header */}
                  <button
                    onClick={() => toggleTask(task.id)}
                    className="w-full text-left px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-start space-x-3.5">
                      {/* Status icon */}
                      <div className="mt-0.5">
                        {task.status === "completed" && <CheckCircle className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />}
                        {task.status === "running" && <Clock className="h-5 w-5 text-amber-500 animate-spin" />}
                        {task.status === "pending" && <Clock className="h-5 w-5 text-slate-300 dark:text-slate-600" />}
                        {task.status === "failed" && <AlertTriangle className="h-5 w-5 text-rose-500 animate-bounce" />}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono font-medium text-slate-400 dark:text-slate-500">{task.id}</span>
                          <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{task.title}</span>
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-slate-400 dark:text-slate-500">
                          <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-400 text-[10px]">
                            {task.branch}
                          </span>
                          {task.completedAt && (
                            <span>
                              Completed in {((task.completedAt - task.createdAt) / 1000).toFixed(0)}s
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2.5 shrink-0 self-end sm:self-center">
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${meta.bg} ${meta.text}`}>
                        {meta.label}
                      </span>
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                    </div>
                  </button>

                  {/* Task Body Inspector */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 px-5 py-5 space-y-5 text-xs animate-slideDown">
                      {/* Metadata Line */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100 dark:border-slate-800/80">
                        <div>
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                            Model Employee
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300 block mt-1 font-mono">{task.assignedModel}</span>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                            Files Impacted
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300 block mt-1">
                            {task.filesTouched.length ? task.filesTouched.join(", ") : "None"}
                          </span>
                        </div>
                        <div>
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 block uppercase tracking-wider">
                            Execution Costs
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300 block mt-1 font-mono">${task.costUsd.toFixed(5)}</span>
                        </div>
                      </div>

                      {/* Prompt Sent Context */}
                      {task.promptSent && (
                        <div className="space-y-2">
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                            Prompt payload dispatched
                          </span>
                          <div className="bg-slate-100/60 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 rounded-lg p-3 font-mono text-[11px] max-h-32 overflow-y-auto leading-relaxed border border-slate-200/50 dark:border-slate-800">
                            {task.promptSent}
                          </div>
                        </div>
                      )}

                      {/* AI Code Diff preview */}
                      {task.resultDiff && (
                        <div className="space-y-2">
                          <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                            Calculated file changeset
                          </span>
                          <div className="bg-slate-900 dark:bg-slate-950 text-slate-100 dark:text-slate-300 rounded-lg p-3 font-mono text-[11px] max-h-48 overflow-y-auto border border-slate-800 dark:border-slate-800/80">
                            <pre>{task.resultDiff}</pre>
                          </div>
                        </div>
                      )}

                      {/* Interactive Logs */}
                      <div className="space-y-2">
                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                          Agent Activity & Build Terminal Logs
                        </span>
                        <div className="bg-slate-950 dark:bg-slate-950 text-slate-300 dark:text-slate-400 rounded-lg p-4 font-mono text-[11px] leading-relaxed border border-slate-800 dark:border-slate-800 flex flex-col space-y-1.5 max-h-56 overflow-y-auto">
                          {task.logs.map((log, i) => (
                            <div key={i} className="flex items-start">
                              <span className="text-slate-600 select-none mr-2.5">$</span>
                              <span className="flex-1 whitespace-pre-wrap">{log}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Open Pull Request Details */}
      {project.prUrl && (
        <div className="bg-slate-950 dark:bg-slate-900 border border-slate-800 dark:border-slate-700/80 rounded-2xl p-6 text-slate-200 dark:text-slate-300 space-y-4 shadow-xl animate-fadeIn">
          <div className="flex items-center space-x-2 pb-3 border-b border-slate-800 dark:border-slate-800">
            <GitPullRequest className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-medium text-white">AI Generated Pull Request Open</h3>
          </div>

          <div className="space-y-2">
            <span className="font-mono text-[10px] text-slate-500 uppercase tracking-wider block">
              Pull Request Target
            </span>
            <a
              href={project.prUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium text-emerald-400 dark:text-emerald-400 hover:underline inline-flex items-center space-x-1 font-mono"
            >
              <span>{project.prTitle || "Submitting merge request"}</span>
            </a>
          </div>

          {project.prBody && (
            <div className="space-y-2">
              <span className="font-mono text-[10px] text-slate-500 uppercase tracking-wider block">
                PR Summary (Compiled by Docs Engineer)
              </span>
              <div className="bg-slate-900 dark:bg-slate-950 text-slate-300 dark:text-slate-400 p-4 rounded-xl text-xs font-mono border border-slate-800 dark:border-slate-800/80 whitespace-pre-wrap max-h-72 overflow-y-auto leading-relaxed">
                {project.prBody}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
