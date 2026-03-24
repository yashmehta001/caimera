"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const http_1 = __importDefault(require("http"));
const express_1 = __importDefault(require("express"));
const next_1 = __importDefault(require("next"));
const socket_io_1 = require("socket.io");
const dataSource_1 = require("./db/dataSource");
const redisClient_1 = require("./redis/redisClient");
const GameEngine_1 = require("./game/GameEngine");
const QuestionGenerator_1 = require("./game/QuestionGenerator");
const SubmissionHandler_1 = require("./game/SubmissionHandler");
const InMemoryLeaderboardRepository_1 = require("./leaderboard/InMemoryLeaderboardRepository");
const LeaderboardRepository_1 = require("./leaderboard/LeaderboardRepository");
const ScoreWriteWorker_1 = require("./queue/ScoreWriteWorker");
const socketHandler_1 = require("./socket/socketHandler");
const PORT = parseInt(process.env.PORT ?? '3000', 10);
const isDev = process.env.NODE_ENV !== 'production';
async function bootstrap() {
    // ── Database ───────────────────────────────────────────────────────────────
    await dataSource_1.AppDataSource.initialize();
    console.log('[DB] PostgreSQL connected, migrations applied.');
    // ── Redis ──────────────────────────────────────────────────────────────────
    await redisClient_1.redis.connect();
    console.log('[Redis] connected.');
    // ── Next.js ────────────────────────────────────────────────────────────────
    const app = (0, next_1.default)({ dev: isDev });
    const nextHandler = app.getRequestHandler();
    await app.prepare();
    // ── Express ────────────────────────────────────────────────────────────────
    const expressApp = (0, express_1.default)();
    expressApp.use(express_1.default.json());
    // Health check
    expressApp.get('/api/health', (_req, res) => {
        res.json({ status: 'ok', uptime: process.uptime() });
    });
    // Delegate all other routes to Next.js
    expressApp.all('/{*path}', (req, res) => nextHandler(req, res));
    // ── HTTP + Socket.io ───────────────────────────────────────────────────────
    const httpServer = http_1.default.createServer(expressApp);
    const io = new socket_io_1.Server(httpServer, {
        cors: { origin: '*', methods: ['GET', 'POST'] },
        transports: ['websocket', 'polling'],
    });
    // ── Game layer ─────────────────────────────────────────────────────────────
    const inMemoryLeaderboard = new InMemoryLeaderboardRepository_1.InMemoryLeaderboardRepository();
    const persistentLeaderboard = new LeaderboardRepository_1.LeaderboardRepository(dataSource_1.AppDataSource);
    const questionGenerator = new QuestionGenerator_1.QuestionGenerator();
    // Broadcast function: emits to all clients, or a specific socket if toSocketId is given
    const broadcast = (event, data, toSocketId) => {
        if (toSocketId) {
            io.to(toSocketId).emit(event, data);
        }
        else {
            io.emit(event, data);
        }
    };
    const engine = new GameEngine_1.GameEngine(questionGenerator, inMemoryLeaderboard, broadcast);
    const submissionHandler = new SubmissionHandler_1.SubmissionHandler();
    (0, socketHandler_1.registerSocketHandlers)(io, engine, submissionHandler);
    // BullMQ worker for async DB writes
    (0, ScoreWriteWorker_1.createScoreWriteWorker)(persistentLeaderboard);
    // ── Listen ─────────────────────────────────────────────────────────────────
    httpServer.listen(PORT, () => {
        console.log(`[Server] Running on http://localhost:${PORT}`);
    });
}
bootstrap().catch((err) => {
    console.error('[Server] Fatal error during bootstrap:', err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map