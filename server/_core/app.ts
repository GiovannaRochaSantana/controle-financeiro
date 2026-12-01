import "dotenv/config";
import express, { type Express } from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { pingDatabase } from "../db";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";

export function createApp(): Express {
  const app = express();

  // Trust Vercel / reverse proxy headers (x-forwarded-proto, x-forwarded-for)
  // so Secure session cookies work accurately over HTTPS.
  app.set("trust proxy", 1);

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  app.get("/api/health", async (_req, res) => {
    const connected = await pingDatabase();
    if (connected) {
      res.status(200).json({ ok: true, database: "connected" });
      return;
    }
    res.status(503).json({ ok: false, database: "unavailable" });
  });

  registerStorageProxy(app);
  registerOAuthRoutes(app);

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  return app;
}
