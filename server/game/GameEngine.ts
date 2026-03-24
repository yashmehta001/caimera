import { randomUUID } from 'crypto';
import { Server as SocketServer } from 'socket.io';
import {
  ClientQuestion,
  GamePhase,
  GameState,
  LeaderboardEntry,
  SOCKET_EVENTS,
  WinnerInfo,
} from '../../src/types/shared';
import { GameEngineState, PlayerSession, ServerQuestion, WinnerEvent } from '../types';
import { IGameEngine } from '../interfaces/IGameEngine';
import { IQuestionGenerator } from '../interfaces/IQuestionGenerator';
import { ILeaderboardRepository } from '../interfaces/ILeaderboardRepository';

const NEXT_QUESTION_DELAY_MS = parseInt(process.env.NEXT_QUESTION_DELAY_MS ?? '5000', 10);
const ANSWERED_DISPLAY_MS = 2000; // show winner banner before countdown starts
const PLAYER_GRACE_MS = 30_000;
const QUESTION_TIME_LIMIT_MS = parseInt(process.env.QUESTION_TIME_LIMIT_MS ?? '30000', 10);

type BroadcastFn = (event: string, data: unknown, toSocketId?: string) => void;

export class GameEngine implements IGameEngine {
  private state: GameEngineState = {
    phase: 'waiting',
    currentQuestion: null,
    nextQuestionTimeout: null,
    countdownInterval: null,
  };

  private readonly players = new Map<string, PlayerSession>();
  private currentWinner: WinnerInfo | null = null;
  private timedOutAnswer: number | null = null;
  private nextQuestionIn: number | null = null;
  private answeredDisplayTimeout: ReturnType<typeof setTimeout> | null = null;
  private questionTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly questionGenerator: IQuestionGenerator,
    private readonly leaderboard: ILeaderboardRepository,
    private readonly broadcast: BroadcastFn,
  ) {}

  // ─── Public API ────────────────────────────────────────────────────────────

  onPlayerJoin(session: PlayerSession): void {
    const existing = this.players.get(session.userId);
    if (existing?.disconnectTimer) {
      clearTimeout(existing.disconnectTimer);
    }
    this.players.set(session.userId, { ...session, disconnectTimer: null });
    this.broadcast(SOCKET_EVENTS.PLAYER_COUNT_UPDATE, { count: this.players.size });

    if (this.state.phase === 'waiting') {
      this.startNextQuestion();
    }

    this.broadcastState(session.socketId);
  }

  onPlayerDisconnect(userId: string): void {
    const session = this.players.get(userId);
    if (!session) return;

    const timer = setTimeout(() => {
      this.players.delete(userId);
      this.broadcast(SOCKET_EVENTS.PLAYER_COUNT_UPDATE, { count: this.players.size });

      if (this.players.size === 0) {
        this.transitionTo('waiting');
      }
    }, PLAYER_GRACE_MS);

    this.players.set(userId, { ...session, disconnectTimer: timer });
  }

  onWinner(event: WinnerEvent): void {
    if (this.state.phase !== 'question_active') return;

    // A winner arrived — cancel the question timer so it doesn't fire afterwards
    if (this.questionTimer) {
      clearTimeout(this.questionTimer);
      this.questionTimer = null;
    }

    this.transitionTo('answered');
    this.currentWinner = {
      userId: event.userId,
      username: event.username,
      correctAnswer: event.correctAnswer,
      solveTimeMs: event.solveTimeMs,
    };

    // Record win for the winner; reset streak for everyone else
    void this.leaderboard.recordWin(event.userId, event.username);
    for (const [uid, session] of this.players) {
      if (uid !== event.userId) {
        void this.leaderboard.recordAttempt(uid, session.username);
      }
    }

    this.broadcast(SOCKET_EVENTS.QUESTION_ANSWERED, {
      winner: this.currentWinner,
      correctAnswer: event.correctAnswer,
    });

    // Show winner banner briefly, then begin the countdown
    this.answeredDisplayTimeout = setTimeout(() => this.scheduleNextQuestion(), ANSWERED_DISPLAY_MS);
  }

  getClientState(): GameState {
    return {
      phase: this.state.phase,
      question: this.state.currentQuestion
        ? this.toClientQuestion(this.state.currentQuestion)
        : null,
      currentWinner: this.currentWinner,
      timedOutAnswer: this.timedOutAnswer,
      connectedCount: this.players.size,
      nextQuestionIn: this.nextQuestionIn,
    };
  }

  getConnectedCount(): number {
    return this.players.size;
  }

  getCurrentQuestion(): ServerQuestion | null {
    return this.state.currentQuestion;
  }

  getPlayerUsername(userId: string): string {
    return this.players.get(userId)?.username ?? 'Unknown';
  }

  broadcastState(toSocketId?: string): void {
    this.broadcast(SOCKET_EVENTS.STATE_SYNC, this.getClientState(), toSocketId);
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private startNextQuestion(): void {
    const generated = this.questionGenerator.generateRandom();
    const question: ServerQuestion = {
      id: randomUUID(),
      display: generated.display,
      difficulty: generated.difficulty,
      answer: generated.answer,
      issuedAt: Date.now(),
      answered: false,
      answeredBy: null,
    };

    this.state.currentQuestion = question;
    this.currentWinner = null;
    this.timedOutAnswer = null;
    this.nextQuestionIn = null;
    this.transitionTo('question_active');

    this.broadcast(SOCKET_EVENTS.NEW_QUESTION, this.toClientQuestion(question));

    // Enforce a hard time limit — if nobody answers, advance automatically
    this.questionTimer = setTimeout(() => this.onQuestionTimeout(), QUESTION_TIME_LIMIT_MS);
  }

  private scheduleNextQuestion(): void {
    this.transitionTo('next_question');

    let remaining = NEXT_QUESTION_DELAY_MS;

    const interval = setInterval(() => {
      remaining -= 1000;
      this.nextQuestionIn = remaining;
      this.broadcast(SOCKET_EVENTS.NEXT_QUESTION_COUNTDOWN, { startsIn: remaining });

      if (remaining <= 0) {
        clearInterval(interval);
        this.state.countdownInterval = null;
        // Start next question from within the interval to guarantee COUNTDOWN(0)
        // is always emitted before STATE_SYNC(question_active) in the same tick.
        // Using a separate setTimeout at the same delay caused a race condition
        // where the setTimeout could fire first and emit STATE_SYNC before COUNTDOWN(0).
        if (this.players.size > 0) {
          this.startNextQuestion();
        } else {
          this.transitionTo('waiting');
        }
      }
    }, 1000);
    this.state.countdownInterval = interval;
    // No separate nextQuestionTimeout — avoids the t+NEXT_QUESTION_DELAY_MS race
  }

  private transitionTo(phase: GamePhase): void {
    if (phase === 'waiting') {
      this.clearTimers();
      this.state.currentQuestion = null;
      this.currentWinner = null;
      this.timedOutAnswer = null;
      this.nextQuestionIn = null;
    }
    this.state.phase = phase;
    this.broadcast(SOCKET_EVENTS.STATE_SYNC, this.getClientState());
  }

  private onQuestionTimeout(): void {
    if (this.state.phase !== 'question_active') return;

    this.timedOutAnswer = this.state.currentQuestion?.answer ?? null;

    // Nobody answered — reset streak for all connected players
    for (const [uid, session] of this.players) {
      void this.leaderboard.recordAttempt(uid, session.username);
    }

    this.transitionTo('answered');
    this.broadcast(SOCKET_EVENTS.QUESTION_TIMEOUT, { correctAnswer: this.timedOutAnswer });

    // Broadcast updated leaderboard (streaks reset)
    void this.leaderboard.getSorted().then((entries) => {
      this.broadcast(SOCKET_EVENTS.LEADERBOARD_UPDATE, entries);
    });

    this.answeredDisplayTimeout = setTimeout(() => this.scheduleNextQuestion(), ANSWERED_DISPLAY_MS);
  }

  getConnectedPlayers(): Array<{ userId: string; username: string }> {
    return Array.from(this.players.values()).map(({ userId, username }) => ({ userId, username }));
  }

  private clearTimers(): void {
    if (this.questionTimer) {
      clearTimeout(this.questionTimer);
      this.questionTimer = null;
    }
    if (this.answeredDisplayTimeout) {
      clearTimeout(this.answeredDisplayTimeout);
      this.answeredDisplayTimeout = null;
    }
    if (this.state.nextQuestionTimeout) {
      clearTimeout(this.state.nextQuestionTimeout);
      this.state.nextQuestionTimeout = null;
    }
    if (this.state.countdownInterval) {
      clearInterval(this.state.countdownInterval);
      this.state.countdownInterval = null;
    }
  }

  private toClientQuestion(q: ServerQuestion): ClientQuestion {
    return {
      id: q.id,
      display: q.display,
      difficulty: q.difficulty,
      issuedAt: q.issuedAt,
    };
  }
}
