import { redis } from '../redis/redisClient';
import { AppErrorCode, ServerQuestion, WinnerEvent } from '../types';
import { GamePhase } from '../../src/types/shared';

// ─── Input / Output types ────────────────────────────────────────────────────

export interface HandleInput {
  phase: GamePhase;
  currentQuestion: ServerQuestion | null;
  userId: string;
  username: string;
  questionId: string;
  answer: number;
}

export interface HandleResult {
  accepted: boolean;
  errorCode?: AppErrorCode;
  message?: string;
  winner?: WinnerEvent;
}

// ─── SubmissionHandler ───────────────────────────────────────────────────────

export class SubmissionHandler {
  /**
   * Validates and processes an answer submission.
   *
   * Concurrency safety:
   *  - Redis SETNX atomically claims the winner slot across all processes.
   *  - Only the process that receives "OK" from Redis proceeds with validation.
   *  - A wrong answer releases the lock via DEL so other players can still win.
   */
  async handle(input: HandleInput): Promise<HandleResult> {
    const { phase, currentQuestion, userId, username, questionId, answer } = input;

    // ── Guard 1: correct game phase ──────────────────────────────────────────
    if (phase !== 'question_active') {
      return this.reject('INVALID_PHASE', 'Question is not active.');
    }

    // ── Guard 2: questionId must match the live question ─────────────────────
    if (!currentQuestion || currentQuestion.id !== questionId) {
      return this.reject('QUESTION_MISMATCH', 'This question is no longer active.');
    }

    // ── Guard 3: answer must be a finite integer ──────────────────────────────
    if (!Number.isFinite(answer) || !Number.isInteger(answer)) {
      return this.reject('INVALID_ANSWER', 'Answer must be an integer.');
    }

    // ── Redis SETNX: atomically claim the winner slot ─────────────────────────
    const lockKey = `question:${questionId}:winner`;
    const claimed = await redis.set(lockKey, userId, 'EX', 60, 'NX');

    if (claimed === null) {
      // Another process already claimed the slot
      return this.reject('TOO_SLOW', 'Someone else answered first!');
    }

    // ── Validate answer (slot is ours, release if wrong) ─────────────────────
    if (answer !== currentQuestion.answer) {
      await redis.del(lockKey);
      return this.reject('WRONG_ANSWER', 'Incorrect answer.');
    }

    // ── Winner confirmed ──────────────────────────────────────────────────────
    const solveTimeMs = Date.now() - currentQuestion.issuedAt;

    const winner: WinnerEvent = {
      userId,
      username,
      questionId,
      questionDisplay: currentQuestion.display,
      correctAnswer: currentQuestion.answer,
      solveTimeMs,
    };

    return { accepted: true, winner };
  }

  private reject(errorCode: AppErrorCode, message: string): HandleResult {
    return { accepted: false, errorCode, message };
  }
}
