"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubmissionHandler = void 0;
const redisClient_1 = require("../redis/redisClient");
// ─── SubmissionHandler ───────────────────────────────────────────────────────
class SubmissionHandler {
    /**
     * Validates and processes an answer submission.
     *
     * Concurrency safety:
     *  - Redis SETNX atomically claims the winner slot across all processes.
     *  - Only the process that receives "OK" from Redis proceeds with validation.
     *  - A wrong answer releases the lock via DEL so other players can still win.
     */
    async handle(input) {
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
        const claimed = await redisClient_1.redis.set(lockKey, userId, 'EX', 60, 'NX');
        if (claimed === null) {
            // Another process already claimed the slot
            return this.reject('TOO_SLOW', 'Someone else answered first!');
        }
        // ── Validate answer (slot is ours, release if wrong) ─────────────────────
        if (answer !== currentQuestion.answer) {
            await redisClient_1.redis.del(lockKey);
            return this.reject('WRONG_ANSWER', 'Incorrect answer.');
        }
        // ── Winner confirmed ──────────────────────────────────────────────────────
        const solveTimeMs = Date.now() - currentQuestion.issuedAt;
        const winner = {
            userId,
            username,
            questionId,
            correctAnswer: currentQuestion.answer,
            solveTimeMs,
        };
        return { accepted: true, winner };
    }
    reject(errorCode, message) {
        return { accepted: false, errorCode, message };
    }
}
exports.SubmissionHandler = SubmissionHandler;
//# sourceMappingURL=SubmissionHandler.js.map