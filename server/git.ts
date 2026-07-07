import fs from "fs";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import { Workspace } from "../src/types";

const execAsync = promisify(exec);
const WORKSPACES_DIR = path.join(process.cwd(), "workspaces");

// Guarantee workspaces folder exists
if (!fs.existsSync(WORKSPACES_DIR)) {
  fs.mkdirSync(WORKSPACES_DIR, { recursive: true });
}

export class WorkspaceManager {
  static getWorkspacePath(workspaceId: string): string {
    return path.join(WORKSPACES_DIR, workspaceId);
  }

  /**
   * Initialize a workspace. Either clones a real GitHub repository or sets up a simulated starter template.
   */
  static async initWorkspace(workspace: Workspace, logsCallback?: (log: string) => void): Promise<void> {
    const wsPath = this.getWorkspacePath(workspace.id);
    
    if (fs.existsSync(wsPath)) {
      logsCallback?.(`📁 Workspace directory already exists at ${wsPath}`);
      return;
    }

    fs.mkdirSync(wsPath, { recursive: true });

    if (workspace.isSimulated || !workspace.repoUrl) {
      logsCallback?.(`⚙️ Setting up simulated workspace with client templates...`);
      await this.seedSimulatedTemplate(wsPath);
      logsCallback?.(`✅ Simulated workspace seeded successfully.`);
    } else {
      logsCallback?.(`🌐 Real Git requested. Preparing clone of ${workspace.repoUrl}...`);
      try {
        // Authenticate clone URL if fine-grained token is provided
        let cloneUrl = workspace.repoUrl;
        if (workspace.githubToken) {
          const urlObj = new URL(workspace.repoUrl);
          urlObj.username = "oauth2";
          urlObj.password = workspace.githubToken;
          cloneUrl = urlObj.toString();
        }

        logsCallback?.(`📥 Executing: git clone ${workspace.repoUrl} ...`);
        await execAsync(`git clone "${cloneUrl}" "${wsPath}"`);
        logsCallback?.(`✅ Successfully cloned repository.`);

        // Setup baseline branch config
        try {
          await execAsync(`git config user.name "AI Company Orchestrator"`, { cwd: wsPath });
          await execAsync(`git config user.email "orchestrator@ai-company.local"`, { cwd: wsPath });
        } catch (e: any) {
          logsCallback?.(`⚠️ Failed to configure git user identity inside repo: ${e.message}`);
        }
      } catch (error: any) {
        logsCallback?.(`❌ Failed to clone repository: ${error.message}`);
        throw error;
      }
    }
  }

  /**
   * Create a branch in the workspace.
   */
  static async createBranch(workspaceId: string, branchName: string, isSimulated: boolean, logsCallback?: (log: string) => void): Promise<void> {
    const wsPath = this.getWorkspacePath(workspaceId);
    logsCallback?.(`🌿 Checking out branch [${branchName}]...`);

    if (isSimulated) {
      // Create a virtual marker file for tracking active simulation branch
      fs.writeFileSync(path.join(wsPath, ".git_sim_branch"), branchName, "utf-8");
      logsCallback?.(`✅ [Simulated Git] Switched to branch ${branchName}`);
    } else {
      try {
        await execAsync(`git checkout -b "${branchName}" || git checkout "${branchName}"`, { cwd: wsPath });
        logsCallback?.(`✅ Switched to git branch ${branchName}`);
      } catch (e: any) {
        logsCallback?.(`❌ Failed to checkout branch: ${e.message}`);
        throw e;
      }
    }
  }

  /**
   * Save branch state back to main branch in simulated mode or standard checkout
   */
  static async getCurrentBranch(workspaceId: string, isSimulated: boolean): Promise<string> {
    const wsPath = this.getWorkspacePath(workspaceId);
    if (isSimulated) {
      const marker = path.join(wsPath, ".git_sim_branch");
      if (fs.existsSync(marker)) {
        return fs.readFileSync(marker, "utf-8").trim();
      }
      return "main";
    } else {
      try {
        const { stdout } = await execAsync("git branch --show-current", { cwd: wsPath });
        return stdout.trim();
      } catch {
        return "main";
      }
    }
  }

  /**
   * Read file from the workspace.
   */
  static async readFile(workspaceId: string, relativePath: string): Promise<string> {
    const fullPath = path.join(this.getWorkspacePath(workspaceId), relativePath);
    if (fs.existsSync(fullPath)) {
      return fs.readFileSync(fullPath, "utf-8");
    }
    return "";
  }

  /**
   * Write file to the workspace.
   */
  static async writeFile(workspaceId: string, relativePath: string, content: string): Promise<void> {
    const fullPath = path.join(this.getWorkspacePath(workspaceId), relativePath);
    const parentDir = path.dirname(fullPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(fullPath, content, "utf-8");
  }

  /**
   * Commit modifications.
   */
  static async commitChanges(
    workspaceId: string,
    message: string,
    isSimulated: boolean,
    logsCallback?: (log: string) => void
  ): Promise<{ hash: string }> {
    const wsPath = this.getWorkspacePath(workspaceId);
    const mockHash = Math.random().toString(16).substring(2, 9);

    if (isSimulated) {
      const commitLogFile = path.join(wsPath, ".git_sim_commits");
      const currentBranch = await this.getCurrentBranch(workspaceId, true);
      const commitEntry = `${new Date().toISOString()} [${currentBranch}] - ${message} (Hash: ${mockHash})\n`;
      fs.appendFileSync(commitLogFile, commitEntry, "utf-8");
      logsCallback?.(`📝 [Simulated Git] Committed changes: "${message}" [hash: ${mockHash}]`);
      return { hash: mockHash };
    } else {
      try {
        logsCallback?.(`📤 Executing: git add .`);
        await execAsync(`git add .`, { cwd: wsPath });
        logsCallback?.(`📤 Executing: git commit -m "${message}"`);
        const { stdout } = await execAsync(`git commit -m "${message}"`, { cwd: wsPath });
        logsCallback?.(`✅ Git Commit success.\n${stdout}`);
        
        const hashResult = await execAsync(`git rev-parse --short HEAD`, { cwd: wsPath });
        return { hash: hashResult.stdout.trim() };
      } catch (e: any) {
        if (e.message.includes("nothing to commit")) {
          logsCallback?.(`ℹ️ Git reports nothing to commit (no changes detected).`);
          return { hash: "unchanged" };
        }
        logsCallback?.(`❌ Git commit failed: ${e.message}`);
        throw e;
      }
    }
  }

  /**
   * Open Pull Request using GitHub API or return a beautiful simulation summary.
   */
  static async createPR(
    workspace: Workspace,
    title: string,
    body: string,
    branchName: string,
    logsCallback?: (log: string) => void
  ): Promise<string> {
    const wsPath = this.getWorkspacePath(workspace.id);

    if (workspace.isSimulated || !workspace.githubToken || !workspace.repoUrl) {
      logsCallback?.(`🚀 [Simulated PR] Creating Pull Request for branch [${branchName}] into [main]...`);
      logsCallback?.(`📦 PR Title: ${title}`);
      logsCallback?.(`📄 PR Body has been compiled.`);
      const simUrl = `https://github.com/simulated-owner/simulated-repo/pull/${Math.floor(Math.random() * 900) + 100}`;
      logsCallback?.(`🔗 Simulated Pull Request opened at: ${simUrl}`);
      return simUrl;
    } else {
      try {
        logsCallback?.(`🚀 Pushing branch [${branchName}] to origin...`);
        // Push branch
        await execAsync(`git push -u origin "${branchName}"`, { cwd: wsPath });
        logsCallback?.(`✅ Branch pushed successfully.`);

        // Parse owner and repo from URL: https://github.com/owner/repo or similar
        const cleanUrl = workspace.repoUrl.replace(/\.git$/, "");
        const parts = cleanUrl.split("github.com/")[1]?.split("/");
        if (!parts || parts.length < 2) {
          throw new Error("Could not parse GitHub owner/repo from URL: " + workspace.repoUrl);
        }
        const [owner, repo] = parts;

        logsCallback?.(`📡 Submitting PR payload to GitHub API (repos/${owner}/${repo}/pulls)...`);
        const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls`, {
          method: "POST",
          headers: {
            Accept: "application/vnd.github.v3+json",
            Authorization: `token ${workspace.githubToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title,
            body,
            head: branchName,
            base: "main",
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`GitHub API returned ${response.status}: ${errText}`);
        }

        const data = await response.json();
        logsCallback?.(`🎉 Real GitHub Pull Request created: ${data.html_url}`);
        return data.html_url;
      } catch (e: any) {
        logsCallback?.(`❌ Failed to create Pull Request: ${e.message}`);
        throw e;
      }
    }
  }

  /**
   * Fetch file list from workspace recursively (ignoring node_modules, .git, etc.)
   */
  static async getFilesList(workspaceId: string): Promise<string[]> {
    const wsPath = this.getWorkspacePath(workspaceId);
    if (!fs.existsSync(wsPath)) return [];

    const list: string[] = [];
    const traverse = (dir: string, base: string) => {
      const files = fs.readdirSync(dir);
      for (const f of files) {
        if (f === "node_modules" || f === ".git" || f.startsWith(".git_sim") || f === ".DS_Store") {
          continue;
        }
        const rel = base ? `${base}/${f}` : f;
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) {
          traverse(p, rel);
        } else {
          list.push(rel);
        }
      }
    };

    traverse(wsPath, "");
    return list;
  }

  /**
   * Helper to seed starter files inside simulated workspace
   */
  private static async seedSimulatedTemplate(wsPath: string): Promise<void> {
    const files: Record<string, string> = {
      "README.md": `# Interview Coach Client\n\nThis is a client application generated and managed by the Multi-Model AI Orchestrator.`,
      "package.json": `{
  "name": "interview-coach-client",
  "version": "1.0.0",
  "dependencies": {
    "express": "^4.18.2",
    "dotenv": "^16.0.3"
  }
}`,
      "server.js": `const express = require('express');\nconst app = express();\nconst PORT = process.env.PORT || 4000;\n\napp.use(express.json());\n\napp.get('/api/health', (req, res) => {\n  res.json({ status: 'healthy', timestamp: new Date() });\n});\n\napp.listen(PORT, () => {\n  console.log('Interview Coach Client server listening on port ' + PORT);\n});`,
      "src/db/schema.sql": `CREATE TABLE IF NOT EXISTS users (\n  id SERIAL PRIMARY KEY,\n  email VARCHAR(255) UNIQUE NOT NULL,\n  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n);\n\nCREATE TABLE IF NOT EXISTS resume_uploads (\n  id SERIAL PRIMARY KEY,\n  user_id INT REFERENCES users(id),\n  file_name VARCHAR(255) NOT NULL,\n  parsed_text TEXT,\n  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n);`,
      "src/api/auth.js": `/**\n * Auth Handlers\n */\nfunction login(req, res) {\n  res.json({ token: 'mock-jwt-token' });\n}\n\nmodule.exports = { login };`,
    };

    for (const [relPath, content] of Object.entries(files)) {
      const p = path.join(wsPath, relPath);
      const d = path.dirname(p);
      if (!fs.existsSync(d)) {
        fs.mkdirSync(d, { recursive: true });
      }
      fs.writeFileSync(p, content, "utf-8");
    }

    // Switched to main branch by default
    fs.writeFileSync(path.join(wsPath, ".git_sim_branch"), "main", "utf-8");
    fs.writeFileSync(path.join(wsPath, ".git_sim_commits"), `${new Date().toISOString()} [main] - Initial repo creation\n`, "utf-8");
  }
}
