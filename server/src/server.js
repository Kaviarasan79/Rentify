import http from 'node:http';
import fs from 'node:fs';
import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { uploadsDir } from './config/paths.js';
import { initializeSocket } from './socket.js';

let httpServer;
let socketServer;

async function bootstrap() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  await connectDatabase();

  const app = createApp();
  httpServer = http.createServer(app);
  socketServer = initializeSocket(httpServer, env.clientUrl);
  app.set('io', socketServer);
  globalThis.__rentifyHttpServer = httpServer;
  globalThis.__rentifySocketServer = socketServer;
  globalThis.__rentifyApp = app;
  globalThis.__rentifyKeepAlive = setInterval(() => {
    if (httpServer?.listening) {
      // Keep the server objects strongly referenced so the process stays alive.
      void socketServer;
    }
  }, 60_000);

  httpServer.listen(env.port, () => {
    console.log(`Rentify API running on http://localhost:${env.port}`);
  });
}

bootstrap().catch(error => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
