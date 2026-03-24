import { Difficulty, GamePhase, LeaderboardEntry } from '../src/types/shared';

// ─── Server Question (answer is SECRET — never sent to client) ────────────────

export interface ServerQuestion {
  id: string;
  display: string;
  difficulty: Difficulty;
  answer: number;      // NEVER included in ClientQuestion
  issuedAt: number;
  answered: boolean;   // set true by Redis SETNX claim
  answeredBy: string | null;
}

// ─── Player Session ──────────────────────────────────────────────────────────

export interface PlayerSession {
  socketId: string;
  userId: string;
  username: string;
  connectedAt: number;
  lastSeenAt: number;
  disconnectTimer: ReturnType<typeof setTimeout> | null;
}

// ─── Game Engine State ───────────────────────────────────────────────────────

export interface GameEngineState {
  phase: GamePhase;
  currentQuestion: ServerQuestion | null;
  nextQuestionTimeout: ReturnType<typeof setTimeout> | null;
  countdownInterval: ReturnType<typeof setInterval> | null;
}

// ─── Generated Question (from generator, before adding metadata) ─────────────

export interface GeneratedQuestion {
  display: string;
  answer: number;
  difficulty: Difficulty;
}

// ─── Score Write Job (BullMQ queue payload) ──────────────────────────────────

export interface ScoreWriteJob {
  userId: string;
  username: string;
  questionId: string;
  questionDisplay: string;
  correctAnswer: number;
  solveTimeMs: number;
  isWinner: boolean;
}

// ─── Winner Event (internal EventEmitter) ────────────────────────────────────

export interface WinnerEvent {
  userId: string;
  username: string;
  questionId: string;
  questionDisplay: string;
  correctAnswer: number;
  solveTimeMs: number;
}

// ─── App Error Codes ─────────────────────────────────────────────────────────

export type AppErrorCode =
  | 'INVALID_PHASE'
  | 'QUESTION_MISMATCH'
  | 'INVALID_ANSWER'
  | 'TOO_SLOW'
  | 'WRONG_ANSWER'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';
