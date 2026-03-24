import { Server as SocketServer, Socket } from 'socket.io';
import { SOCKET_EVENTS, JoinPayload, RejoinPayload, SubmitAnswerPayload } from '../../src/types/shared';
import { GameEngine } from '../game/GameEngine';
import { SubmissionHandler } from '../game/SubmissionHandler';
import { gameEvents } from '../game/GameEventEmitter';
import { scoreQueue } from '../queue/ScoreWriteWorker';
import { ILeaderboardRepository } from '../interfaces/ILeaderboardRepository';
import { PlayerSession } from '../types';

const SCORE_JOB_NAME = 'win' as const;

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
  leaderboard: ILeaderboardRepository,
  persistentLeaderboard: ILeaderboardRepository,
): void {
  // Wire winner events → GameEngine
  gameEvents.onWinner((event) => {
    engine.onWinner(event);

    // Enqueue async DB write for the winner
    void scoreQueue.add(SCORE_JOB_NAME, {
      userId: event.userId,
      username: event.username,
      questionId: event.questionId,
      questionDisplay: event.questionDisplay,
      correctAnswer: event.correctAnswer,
      solveTimeMs: event.solveTimeMs,
      isWinner: true,
    });

    // Enqueue DB attempt records for non-winners (persists streak reset to DB)
    for (const player of engine.getConnectedPlayers()) {
      if (player.userId !== event.userId) {
        void scoreQueue.add(SCORE_JOB_NAME, {
          userId: player.userId,
          username: player.username,
          questionId: event.questionId,
          questionDisplay: event.questionDisplay,
          correctAnswer: event.correctAnswer,
          solveTimeMs: 0,
          isWinner: false,
        });
      }
    }

    // Broadcast updated session leaderboard to all
    void leaderboard.getSorted()
      .then((entries) => { io.emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, entries); })
      .catch((err: unknown) => { console.error('[socketHandler] leaderboard.getSorted failed:', err); });

    // Broadcast updated all-time leaderboard after a short delay so the BullMQ
    // DB write has time to commit before we read it back
    setTimeout(() => {
      void persistentLeaderboard.getSorted()
        .then((entries) => { io.emit(SOCKET_EVENTS.ALL_TIME_LEADERBOARD, entries); })
        .catch((err: unknown) => { console.error('[socketHandler] all-time leaderboard failed:', err); });
    }, 2000);
  });

  // Helper: send current session + all-time leaderboard to one socket
  function emitLeaderboardsTo(socketId: string): void {
    void leaderboard.getSorted()
      .then((entries) => { io.to(socketId).emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, entries); })
      .catch((err: unknown) => { console.error('[socketHandler] session leaderboard failed:', err); });
    void persistentLeaderboard.getSorted()
      .then((entries) => { io.to(socketId).emit(SOCKET_EVENTS.ALL_TIME_LEADERBOARD, entries); })
      .catch((err: unknown) => { console.error('[socketHandler] all-time leaderboard failed:', err); });
  }

  io.on('connection', (socket: Socket) => {
    let currentUserId: string | null = null;

    // ── join ─────────────────────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.JOIN, (payload: JoinPayload) => {
      if (!isValidIdentity(payload)) return;
      currentUserId = payload.userId;
      engine.onPlayerJoin(buildSession(socket.id, payload));
      emitLeaderboardsTo(socket.id);
    });

    // ── rejoin ───────────────────────────────────────────────────────────────
    socket.on(SOCKET_EVENTS.REJOIN, (payload: RejoinPayload) => {
      if (!isValidIdentity(payload)) return;
      currentUserId = payload.userId;
      engine.onPlayerJoin(buildSession(socket.id, payload));
      emitLeaderboardsTo(socket.id);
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
      emitLeaderboardsTo(socket.id);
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

function buildSession(socketId: string, payload: JoinPayload): PlayerSession {
  return {
    socketId,
    userId: payload.userId,
    username: sanitize(payload.username),
    connectedAt: Date.now(),
    lastSeenAt: Date.now(),
    disconnectTimer: null,
  };
}

function isValidIdentity(payload: unknown): payload is JoinPayload {
  if (typeof payload !== 'object' || payload === null) return false;
  const p = payload as Record<string, unknown>;
  return typeof p.userId === 'string' && typeof p.username === 'string' &&
    p.userId.length > 0 && p.username.length > 0;
}

function sanitize(str: string): string {
  return str.replace(/[<>&"']/g, '').slice(0, 30).trim();
}

