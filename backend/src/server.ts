import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { connectRedis, disconnectRedis } from './config/redis.js';

async function bootstrap(): Promise<void> {
  const app = createApp();
  const server = createServer(app);
  const io = new Server(server, { cors: { origin: env.CORS_ORIGIN.split(','), credentials: true } });

  await Promise.all([connectDatabase(), connectRedis()]);
  io.on('connection', (socket) => socket.emit('system:ready', { timestamp: new Date().toISOString() }));

  server.listen(env.PORT, () => console.info(`[api] VoteMind listening on http://localhost:${env.PORT}`));

  const shutdown = async (signal: string) => {
    console.info(`[api] ${signal} received; shutting down`);
    io.close();
    server.close(async () => {
      await Promise.all([disconnectDatabase(), disconnectRedis()]);
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

bootstrap().catch((error: unknown) => {
  console.error('[api] startup failed', error);
  process.exit(1);
});
