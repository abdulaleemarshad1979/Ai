import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { LocalDB } from "./server/db";
import { WorkspaceManager } from "./server/git";
import { Orchestrator } from "./server/orchestrator";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(express.json());

  // ----------------------------------------------------
  // API Routes (Prefix with /api/)
  // ----------------------------------------------------

  // Get current DB config, state, and list of items
  app.get("/api/db", (req, res) => {
    try {
      const state = LocalDB.load();
      // Mask keys before returning to browser
      const maskedKeys = {
        geminiKey: state.apiKeys.geminiKey ? "********" : "",
        openaiKey: state.apiKeys.openaiKey ? "********" : "",
        anthropicKey: state.apiKeys.anthropicKey ? "********" : "",
        ollamaUrl: state.apiKeys.ollamaUrl,
      };

      res.json({
        projects: state.projects,
        workspaces: state.workspaces,
        routingRules: state.routingRules,
        apiKeys: maskedKeys,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Save Keys and Routing settings
  app.post("/api/settings", (req, res) => {
    try {
      const { apiKeys, routingRules } = req.body;

      if (apiKeys) {
        // Only update if key is supplied and not "********"
        const updateKeys: any = {};
        if (apiKeys.geminiKey && apiKeys.geminiKey !== "********") updateKeys.geminiKey = apiKeys.geminiKey;
        if (apiKeys.openaiKey && apiKeys.openaiKey !== "********") updateKeys.openaiKey = apiKeys.openaiKey;
        if (apiKeys.anthropicKey && apiKeys.anthropicKey !== "********") updateKeys.anthropicKey = apiKeys.anthropicKey;
        if (apiKeys.ollamaUrl) updateKeys.ollamaUrl = apiKeys.ollamaUrl;

        LocalDB.updateAPIKeys(updateKeys);
      }

      if (routingRules) {
        for (const [role, rule] of Object.entries(routingRules)) {
          LocalDB.updateRoutingRule(role, rule as any);
        }
      }

      res.json({ success: true, message: "Settings saved successfully" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Create workspace
  app.post("/api/workspace", async (req, res) => {
    try {
      const { name, repoUrl, githubToken, isSimulated } = req.body;
      const workspaceId = `WS-${Date.now().toString(36).toUpperCase()}`;

      const workspace = {
        id: workspaceId,
        name: name || "Simulated App",
        repoUrl: repoUrl || "",
        githubToken: githubToken || "",
        branch: "main",
        status: "cloned" as const,
        isSimulated: !!isSimulated,
        createdAt: Date.now(),
      };

      LocalDB.saveWorkspace(workspace);

      // Async initialize the workspace folder
      WorkspaceManager.initWorkspace(workspace).catch((err) => {
        console.error("Workspace init failed:", err);
      });

      res.json({ success: true, workspace });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Get workspace files tree
  app.get("/api/workspace/:id/files", async (req, res) => {
    try {
      const { id } = req.params;
      const files = await WorkspaceManager.getFilesList(id);
      res.json({ files });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Get file content
  app.get("/api/workspace/:id/file", async (req, res) => {
    try {
      const { id } = req.params;
      const filePath = req.query.path as string;
      if (!filePath) {
        return res.status(400).json({ error: "Missing file path query parameter" });
      }

      const content = await WorkspaceManager.readFile(id, filePath);
      res.json({ content });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Create project and run orchestrator pipeline
  app.post("/api/project", async (req, res) => {
    try {
      const { title, goal, workspaceId } = req.body;
      if (!title || !goal || !workspaceId) {
        return res.status(400).json({ error: "Missing required fields (title, goal, workspaceId)" });
      }

      const projectId = `PRJ-${Date.now().toString(36).toUpperCase()}`;
      const project = {
        id: projectId,
        title,
        goal,
        workspaceId,
        status: "planning" as const,
        tasks: [],
        createdAt: Date.now(),
      };

      LocalDB.saveProject(project);

      // Trigger orchestrator asynchronously
      Orchestrator.startPipeline(projectId, workspaceId, goal).catch((err) => {
        console.error("Orchestrator pipeline failed:", err);
      });

      res.json({ success: true, projectId });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Retrigger execution of existing project
  app.post("/api/project/:id/run", async (req, res) => {
    try {
      const { id } = req.params;
      const project = LocalDB.getProject(id);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }

      if (Orchestrator.isJobRunning(id)) {
        return res.status(400).json({ error: "Pipeline is already active for this project" });
      }

      Orchestrator.startPipeline(id, project.workspaceId, project.goal).catch((err) => {
        console.error("Pipeline run failed:", err);
      });

      res.json({ success: true, message: "Pipeline re-triggered successfully" });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // ----------------------------------------------------
  // Vite Integration & Static Files Serving
  // ----------------------------------------------------

  if (process.env.NODE_ENV !== "production") {
    // In dev mode, mount Vite middleware so full hot code reload works
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files from compiled dist in production
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bind exclusively to 0.0.0.0 and port 3000
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running successfully on http://0.0.0.0:${PORT}`);
  });
}

startServer();
