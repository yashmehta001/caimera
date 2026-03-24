// ─── Difficulty ──────────────────────────────────────────────────────────────

export type Difficulty = 'easy' | 'medium' | 'hard';

// ─── Question (client-safe — no answer field) ────────────────────────────────

export interface ClientQuestion {
  id: string;
  display: string;
  difficulty: Difficulty;
  issuedAt: number; // server timestamp ms
}

// ─── Game Phase State Machine ────────────────────────────────────────────────

export type GamePhase =
  | 'waiting'
  | 'question_active'
  | 'answered'
  | 'next_question';

// ─── Winner ──────────────────────────────────────────────────────────────────

export interface WinnerInfo {
  userId: string;
  username: string;
  correctAnswer: number;
  solveTimeMs: number;
}

// ─── Game State ──────────────────────────────────────────────────────────────

export interface GameState {
  phase: GamePhase;
  question: ClientQuestion | null;
  currentWinner: WinnerInfo | null;
  timedOutAnswer: number | null; // set when a question expires with no winner
  connectedCount: number;
  nextQuestionIn: number | null;
}

// ─── Leaderboard ─────────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  userId: string;
  username: string;
  wins: number;
  streak: number;
  totalAttempts: number;
  winRate: number;
}

// ─── Socket Event Payloads ───────────────────────────────────────────────────

export interface JoinPayload {
  userId: string;
  username: string;
}

export interface RejoinPayload {
  userId: string;
  username: string;
}

export interface SubmitAnswerPayload {
  questionId: string;
  answer: number;
}

export interface SubmissionAckPayload {
  questionId: string;
  accepted: boolean;
  message: string;
}

export interface QuestionAnsweredPayload {
  winner: WinnerInfo;
  correctAnswer: number;
}

export interface QuestionTimeoutPayload {
  correctAnswer: number;
}

export interface CountdownPayload {
  startsIn: number;
}

export interface PlayerCountPayload {
  count: number;
}

// ─── Socket Event Names (typed constants) ────────────────────────────────────

export const SOCKET_EVENTS = {
  // client → server
  JOIN: 'join',
  REJOIN: 'rejoin',
  SUBMIT_ANSWER: 'submit_answer',
  REQUEST_STATE: 'request_state',

  // server → client
  STATE_SYNC: 'state_sync',
  NEW_QUESTION: 'new_question',
  QUESTION_ANSWERED: 'question_answered',
  NEXT_QUESTION_COUNTDOWN: 'next_question_countdown',
  LEADERBOARD_UPDATE: 'leaderboard_update',
  ALL_TIME_LEADERBOARD: 'all_time_leaderboard',
  SUBMISSION_ACK: 'submission_ack',
  QUESTION_TIMEOUT: 'question_timeout',
  PLAYER_COUNT_UPDATE: 'player_count_update',
  ERROR: 'error',
} as const;

export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
