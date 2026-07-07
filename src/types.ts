/**
 * Shared Type Definitions
 */

export type RoleType =
  | "ceo"
  | "backend_engineer"
  | "frontend_engineer"
  | "database_engineer"
  | "ai_engineer"
  | "qa_engineer"
  | "security_engineer"
  | "docs_engineer";

export interface Task {
  id: string;
  title: string;
  role: RoleType;
  assignedModel: string;
  priority: "low" | "medium" | "high";
  dependencies: string[];
  status: "pending" | "running" | "completed" | "failed";
  branch: string;
  filesTouched: string[];
  costUsd: number;
  promptSent?: string;
  resultDiff?: string;
  resultSummary?: string;
  logs: string[];
  createdAt: number;
  completedAt?: number;
}

export interface Workspace {
  id: string;
  name: string;
  repoUrl: string;
  githubToken: string;
  branch: string;
  status: "cloned" | "cloning" | "error";
  isSimulated: boolean;
  createdAt: number;
}

export interface Project {
  id: string;
  title: string;
  goal: string;
  workspaceId: string;
  status: "planning" | "executing" | "completed" | "failed";
  tasks: Task[];
  prUrl?: string | null;
  prTitle?: string;
  prBody?: string;
  createdAt: number;
}

export interface RoutingRule {
  role: RoleType;
  provider: "gemini" | "openai" | "anthropic" | "ollama";
  model: string;
}

export interface APIKeys {
  geminiKey: string;
  openaiKey: string;
  anthropicKey: string;
  ollamaUrl: string;
}

export interface DatabaseState {
  projects: Record<string, Project>;
  workspaces: Record<string, Workspace>;
  routingRules: Record<string, RoutingRule>;
  apiKeys: APIKeys;
}
