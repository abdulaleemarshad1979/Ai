import fs from "fs";
import path from "path";
import { DatabaseState, RoutingRule, APIKeys, Project, Workspace } from "../src/types";

const DB_FILE = path.join(process.cwd(), "db.json");

const defaultRoutingRules: Record<string, RoutingRule> = {
  ceo: { role: "ceo", provider: "gemini", model: "gemini-3.1-pro-preview" },
  backend_engineer: { role: "backend_engineer", provider: "gemini", model: "gemini-3.1-pro-preview" },
  frontend_engineer: { role: "frontend_engineer", provider: "gemini", model: "gemini-3.5-flash" },
  database_engineer: { role: "database_engineer", provider: "gemini", model: "gemini-3.1-pro-preview" },
  ai_engineer: { role: "ai_engineer", provider: "gemini", model: "gemini-3.1-pro-preview" },
  qa_engineer: { role: "qa_engineer", provider: "gemini", model: "gemini-3.5-flash" },
  security_engineer: { role: "security_engineer", provider: "gemini", model: "gemini-3.1-pro-preview" },
  docs_engineer: { role: "docs_engineer", provider: "gemini", model: "gemini-3.5-flash" },
};

const defaultAPIKeys: APIKeys = {
  geminiKey: process.env.GEMINI_API_KEY || "",
  openaiKey: "",
  anthropicKey: "",
  ollamaUrl: "http://localhost:11434",
};

export class LocalDB {
  private static state: DatabaseState | null = null;

  static load(): DatabaseState {
    if (this.state) return this.state;

    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        this.state = JSON.parse(raw);
      }
    } catch (e) {
      console.error("Error reading db.json, resetting to default state", e);
    }

    if (!this.state) {
      this.state = {
        projects: {},
        workspaces: {},
        routingRules: { ...defaultRoutingRules },
        apiKeys: { ...defaultAPIKeys },
      };
      this.save();
    }

    // Ensure system API key gets injected if empty but present in env
    if (!this.state.apiKeys.geminiKey && process.env.GEMINI_API_KEY) {
      this.state.apiKeys.geminiKey = process.env.GEMINI_API_KEY;
      this.save();
    }

    return this.state;
  }

  static save(): void {
    if (!this.state) return;
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.state, null, 2), "utf-8");
    } catch (e) {
      console.error("Error writing db.json", e);
    }
  }

  static getProjects(): Record<string, Project> {
    return this.load().projects;
  }

  static getProject(id: string): Project | undefined {
    return this.getProjects()[id];
  }

  static saveProject(project: Project): void {
    const state = this.load();
    state.projects[project.id] = project;
    this.save();
  }

  static getWorkspaces(): Record<string, Workspace> {
    return this.load().workspaces;
  }

  static getWorkspace(id: string): Workspace | undefined {
    return this.getWorkspaces()[id];
  }

  static saveWorkspace(workspace: Workspace): void {
    const state = this.load();
    state.workspaces[workspace.id] = workspace;
    this.save();
  }

  static getRoutingRules(): Record<string, RoutingRule> {
    return this.load().routingRules;
  }

  static updateRoutingRule(role: string, rule: RoutingRule): void {
    const state = this.load();
    state.routingRules[role] = rule;
    this.save();
  }

  static getAPIKeys(): APIKeys {
    return this.load().apiKeys;
  }

  static updateAPIKeys(keys: Partial<APIKeys>): void {
    const state = this.load();
    state.apiKeys = { ...state.apiKeys, ...keys };
    this.save();
  }
}
