"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerSocketHandlers = registerSocketHandlers;
const shared_1 = require("../../src/types/shared");
const GameEventEmitter_1 = require("../game/GameEventEmitter");
const ScoreWriteWorker_1 = require("../queue/ScoreWriteWorker");
// ─── Rate limiter (per userId, in-memory) ────────────────────────────────────
const RATE_LIMIT_WINDOW_MS = 1000;
const RATE_LIMIT_MAX = 5;
const rateLimitMap = new Map();
function isRateLimited(userId) {
    const now = Date.now();
    const entry = rateLimitMap.get(userId);
    if (!entry || now > entry.resetAt) {
        rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
        return false;
    }
    entry.count += 1;
    return entry.count > RATE_LIMIT_MAX;
}
// ─── Socket handler ───────────────────────────────────────────────────────────
function registerSocketHandlers(io, engine, submissionHandler) {
    // Wire winner events → GameEngine
    GameEventEmitter_1.gameEvents.onWinner((event) => {
        engine.onWinner(event);
        // Enqueue async DB write (fire-and-forget)
        void ScoreWriteWorker_1.scoreQueue.add(String('win'), {
            userId: event.userId,
            username: event.username,
            questionId: event.questionId,
            solveTimeMs: event.solveTimeMs,
            isWinner: true,
        });
        // Broadcast updated leaderboard after win
        // (leaderboard is read from in-memory store, which GameEngine updates synchronously)
        io.emit(shared_1.SOCKET_EVENTS.LEADERBOARD_UPDATE, []);
    });
    io.on('connection', (socket) => {
        let currentUserId = null;
        // ── join ─────────────────────────────────────────────────────────────────
        socket.on(shared_1.SOCKET_EVENTS.JOIN, (payload) => {
            if (!isValidIdentity(payload))
                return;
            currentUserId = payload.userId;
            const session = {
                socketId: socket.id,
                userId: payload.userId,
                username: sanitize(payload.username),
                connectedAt: Date.now(),
                lastSeenAt: Date.now(),
                disconnectTimer: null,
            };
            engine.onPlayerJoin(session);
        });
        // ── rejoin ───────────────────────────────────────────────────────────────
        socket.on(shared_1.SOCKET_EVENTS.REJOIN, (payload) => {
            if (!isValidIdentity(payload))
                return;
            currentUserId = payload.userId;
            const session = {
                socketId: socket.id,
                userId: payload.userId,
                username: sanitize(payload.username),
                connectedAt: Date.now(),
                lastSeenAt: Date.now(),
                disconnectTimer: null,
            };
            engine.onPlayerJoin(session);
        });
        // ── submit_answer ────────────────────────────────────────────────────────
        socket.on(shared_1.SOCKET_EVENTS.SUBMIT_ANSWER, async (payload) => {
            if (!currentUserId)
                return;
            if (isRateLimited(currentUserId)) {
                socket.emit(shared_1.SOCKET_EVENTS.ERROR, { code: 'RATE_LIMITED', message: 'Too many requests.' });
                return;
            }
            const state = engine.getClientState();
            const currentQuestion = engine.getCurrentQuestion();
            const result = await submissionHandler.handle({
                phase: state.phase,
                currentQuestion,
                userId: currentUserId,
                username: engine.getPlayerUsername(currentUserId),
                questionId: payload.questionId,
                answer: payload.answer,
            });
            socket.emit(shared_1.SOCKET_EVENTS.SUBMISSION_ACK, {
                questionId: payload.questionId,
                accepted: result.accepted,
                message: result.message ?? (result.accepted ? 'Correct!' : 'Try again.'),
            });
            if (result.accepted && result.winner) {
                GameEventEmitter_1.gameEvents.emitWinner(result.winner);
            }
        });
        // ── request_state ────────────────────────────────────────────────────────
        socket.on(shared_1.SOCKET_EVENTS.REQUEST_STATE, () => {
            engine.broadcastState(socket.id);
        });
        // ── disconnect ───────────────────────────────────────────────────────────
        socket.on('disconnect', () => {
            if (currentUserId) {
                engine.onPlayerDisconnect(currentUserId);
            }
        });
    });
}
// ─── Helpers ─────────────────────────────────────────────────────────────────
function isValidIdentity(payload) {
    if (typeof payload !== 'object' || payload === null)
        return false;
    const p = payload;
    return typeof p.userId === 'string' && typeof p.username === 'string' &&
        p.userId.length > 0 && p.username.length > 0;
}
function sanitize(str) {
    return str.replace(/[<>&"']/g, '').slice(0, 30).trim();
}
//# sourceMappingURL=socketHandler.js.map