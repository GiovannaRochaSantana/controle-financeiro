import "dotenv/config";
import { createServer } from "http";
import { pingDatabase } from "../db";
import { createApp } from "./app";
import { serveStatic, setupVite } from "./vite";

function listenOnAvailablePort(
  server: ReturnType<typeof createServer>,
  startPort: number = 3000
): Promise<number> {
  return new Promise((resolve, reject) => {
    let currentPort = startPort;

    const tryListen = () => {
      server.once("error", onError);
      server.listen(currentPort, () => {
        server.removeListener("error", onError);
        resolve(currentPort);
      });
    };

    const onError = (err: NodeJS.ErrnoException) => {
      server.removeListener("error", onError);
      if (err.code === "EADDRINUSE" && currentPort < startPort + 20) {
        currentPort++;
        tryListen();
      } else {
        reject(err);
      }
    };

    tryListen();
  });
}

async function startServer() {
  const app = createApp();
  const server = createServer(app);

  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await listenOnAvailablePort(server, preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  console.log(`Server running on http://localhost:${port}/`);

  // Verifica status do banco de dados PostgreSQL de forma assíncrona
  pingDatabase().then((connected) => {
    if (connected) {
      console.log("[Database] ✓ Conexão com o banco PostgreSQL estabelecida com sucesso.");
    } else {
      console.warn(
        "[Database] ⚠️ PostgreSQL ainda não está respondendo. Verifique se o Docker está ativo (docker compose up -d) ou se a DATABASE_URL está configurada."
      );
    }
  });
}

startServer().catch(console.error);
