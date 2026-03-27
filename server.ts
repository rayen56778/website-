import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(cors());
  app.use(helmet({
    contentSecurityPolicy: false, // Disable CSP for development with Vite
  }));
  app.use(morgan("dev"));
  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // API Router Service (Fallback Chain Logic)
  app.post("/api/generate/:featureId", async (req, res) => {
    const { featureId } = req.params;
    const { inputData, userId } = req.body;

    try {
      // 1. Fetch active providers for this feature ordered by priority
      // In a real app, we'd query Firestore here. Mocking for now.
      const providers = [
        { id: 'p1', name: 'Primary API', priority: 1, is_active: true },
        { id: 'p2', name: 'Secondary API', priority: 2, is_active: true },
      ];

      let result = null;
      let usedProvider = null;
      let errorLogs = [];

      for (const provider of providers) {
        try {
          console.log(`Attempting generation with ${provider.name}...`);
          // Simulate API call
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          // Simulate random failure for testing fallback
          if (Math.random() < 0.2) throw new Error("API Timeout");

          result = { url: "https://example.com/output.mp4", status: "completed" };
          usedProvider = provider;
          break;
        } catch (err) {
          console.error(`Provider ${provider.name} failed:`, err);
          errorLogs.push({ provider: provider.name, error: err.message });
        }
      }

      if (!result) {
        return res.status(500).json({ 
          error: "All providers failed", 
          logs: errorLogs 
        });
      }

      res.json({
        ...result,
        provider: usedProvider.name,
        featureId
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
