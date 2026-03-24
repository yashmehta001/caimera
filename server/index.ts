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

  // Health check
  expressApp.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
  });

  // Delegate all other routes to Next.js
  expressApp.all('/{*path}', (req, res) => nextHandler(req, res));

  // ── HTTP + Socket.io ───────────────────────────────────────────────────────
  const httpServer = http.createServer(expressApp);

  const io = new SocketServer(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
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
  createScoreWriteWorker(persistentLeaderboard);

  // ── Listen ─────────────────────────────────────────────────────────────────
  httpServer.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Server] Fatal error during bootstrap:', err);
  process.exit(1);
});
