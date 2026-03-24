import { Server as SocketServer, Socket } from 'socket.io';
import { SOCKET_EVENTS, JoinPayload, RejoinPayload, SubmitAnswerPayload } from '../../src/types/shared';
import { GameEngine } from '../game/GameEngine';
import { SubmissionHandler } from '../game/SubmissionHandler';
import { gameEvents } from '../game/GameEventEmitter';
import { scoreQueue } from '../queue/ScoreWriteWorker';
import { PlayerSession } from '../types';

// ─── Rate limiter (per userId, in-memory) ────────────────────────────────────

const RATE_LIMIT_WINDOW_MS = 1000;
const RATE_LIMIT_MAX = 5;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(userId: string): boolean {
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

export function registerSocketHandlers(
  io: SocketServer,
  engine: GameEngine,
  submissionHandler: SubmissionHandler,
): void {
  // Wire winner events → GameEngine
  gameEvents.onWinner((event) => {
    engine.onWinner(event);

    // Enqueue async DB write (fire-and-forget)
    void scoreQueue.add(String('win'), {
      userId: event.userId,
      username: event.username,
      questionId: event.questionId,
      solveTimeMs: event.solveTimeMs,
      isWinner: true,
    });

    // Broadcast updated leaderboard after win
    // (leaderboard is read from in-memory store, which GameEngine updates synchronously)
    io.emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, []);
  });

  io.on('connection', (socket: Socket) => {
    let currentUserId: string | null = null;

    // ── join ─────────────────────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.JOIN, (payload: JoinPayload) => {
      if (!isValidIdentity(payload)) return;
      currentUserId = payload.userId;

      const session: PlayerSession = {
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
    socket.on(SOCKET_EVENTS.REJOIN, (payload: RejoinPayload) => {
      if (!isValidIdentity(payload)) return;
      currentUserId = payload.userId;

      const session: PlayerSession = {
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
    socket.on(SOCKET_EVENTS.SUBMIT_ANSWER, async (payload: SubmitAnswerPayload) => {
      if (!currentUserId) return;
      if (isRateLimited(currentUserId)) {
        socket.emit(SOCKET_EVENTS.ERROR, { code: 'RATE_LIMITED', message: 'Too many requests.' });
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

      socket.emit(SOCKET_EVENTS.SUBMISSION_ACK, {
        questionId: payload.questionId,
        accepted: result.accepted,
        message: result.message ?? (result.accepted ? 'Correct!' : 'Try again.'),
      });

      if (result.accepted && result.winner) {
        gameEvents.emitWinner(result.winner);
      }
    });

    // ── request_state ────────────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.REQUEST_STATE, () => {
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

function isValidIdentity(payload: unknown): payload is JoinPayload {
  if (typeof payload !== 'object' || payload === null) return false;
  const p = payload as Record<string, unknown>;
  return typeof p.userId === 'string' && typeof p.username === 'string' &&
    p.userId.length > 0 && p.username.length > 0;
}

function sanitize(str: string): string {
  return str.replace(/[<>&"']/g, '').slice(0, 30).trim();
}

