import 'reflect-metadata';
import http from 'http';
import express from 'express';
import next from 'next';
import { Server as SocketServer } from 'socket.io';
import { AppDataSource } from './db/dataSource';
import { redis } from './redis/redisClient';
import { GameEngine } from './game/GameEngine';
import { QuestionGenerator } from './game/QuestionGenerator';
import { SubmissionHandler } from './game/SubmissionHandler';
import { InMemoryLeaderboardRepository } from './leaderboard/InMemoryLeaderboardRepository';
import { LeaderboardRepository } from './leaderboard/LeaderboardRepository';
import { createScoreWriteWorker } from './queue/ScoreWriteWorker';
import { registerSocketHandlers } from './socket/socketHandler';
import { SOCKET_EVENTS } from '../src/types/shared';

const PORT = parseInt(process.env.PORT ?? '3000', 10);
const isDev = process.env.NODE_ENV !== 'production';

async function bootstrap(): Promise<void> {
  // ── Database ───────────────────────────────────────────────────────────────
  await AppDataSource.initialize();
  console.log('[DB] PostgreSQL connected, migrations applied.');

  // ── Redis ──────────────────────────────────────────────────────────────────
  await redis.connect();
  console.log('[Redis] connected.');

  // ── Next.js ────────────────────────────────────────────────────────────────
  const app = next({ dev: isDev });
  const nextHandler = app.getRequestHandler();
  await app.prepare();

  // ── Express ────────────────────────────────────────────────────────────────
  const expressApp = express();
  expressApp.use(express.json());

  // Health check — verifies DB and Redis are reachable
  expressApp.get('/api/health', (_req, res) => {
    const dbOk = AppDataSource.isInitialized;
    const redisOk = redis.status === 'ready';
    const ok = dbOk && redisOk;
    res.status(ok ? 200 : 503).json({
      status: ok ? 'ok' : 'degraded',
      db: dbOk,
      redis: redisOk,
      uptime: process.uptime(),
    });
  });

  // Delegate all other routes to Next.js
  expressApp.all('/{*path}', (req, res) => nextHandler(req, res));

  // ── HTTP + Socket.io ───────────────────────────────────────────────────────
  const httpServer = http.createServer(expressApp);

  const io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN ?? '*',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  // ── Game layer ─────────────────────────────────────────────────────────────
  const inMemoryLeaderboard = new InMemoryLeaderboardRepository();
  const persistentLeaderboard = new LeaderboardRepository(AppDataSource);
  const questionGenerator = new QuestionGenerator();

  // Broadcast function: emits to all clients, or a specific socket if toSocketId is given
  const broadcast = (event: string, data: unknown, toSocketId?: string): void => {
    if (toSocketId) {
      io.to(toSocketId).emit(event, data);
    } else {
      io.emit(event, data);
    }
  };

  const engine = new GameEngine(questionGenerator, inMemoryLeaderboard, broadcast);
  const submissionHandler = new SubmissionHandler();

  registerSocketHandlers(io, engine, submissionHandler, inMemoryLeaderboard, persistentLeaderboard);

  // BullMQ worker for async DB writes
  const worker = createScoreWriteWorker(persistentLeaderboard);

  // ── Graceful shutdown ──────────────────────────────────────────────────────
  async function shutdown(signal: string): Promise<void> {
    console.log(`[Server] ${signal} received — shutting down gracefully`);
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    io.close();
    await worker.close();
    await redis.quit();
    await AppDataSource.destroy();
    console.log('[Server] Clean exit');
    process.exit(0);
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT',  () => void shutdown('SIGINT'));

  // ── Listen ─────────────────────────────────────────────────────────────────
  httpServer.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Server] Fatal error during bootstrap:', err);
  process.exit(1);
});
