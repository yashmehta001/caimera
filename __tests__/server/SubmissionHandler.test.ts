import { SubmissionHandler } from '../../server/game/SubmissionHandler';
import { ServerQuestion } from '../../server/types';

// ─── Redis mock ───────────────────────────────────────────────────────────────

jest.mock('../../server/redis/redisClient', () => ({
  redis: { set: jest.fn(), del: jest.fn() },
}));

import { redis } from '../../server/redis/redisClient';
const mockSet = redis.set as jest.Mock;
const mockDel = redis.del as jest.Mock;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeQuestion(overrides: Partial<ServerQuestion> = {}): ServerQuestion {
  return {
    id: 'q-123',
    display: '3 + 4 = ?',
    difficulty: 'easy',
    answer: 7,
    issuedAt: Date.now(),
    answered: false,
    answeredBy: null,
    ...overrides,
  };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('SubmissionHandler', () => {
  let handler: SubmissionHandler;

  beforeEach(() => {
    handler = new SubmissionHandler();
    mockSet.mockReset();
    mockDel.mockReset();
  });

  describe('guard checks (before Redis is touched)', () => {
    test('rejects when phase is not question_active', async () => {
      const result = await handler.handle({
        phase: 'waiting',
        currentQuestion: makeQuestion(),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: 7,
      });

      expect(result.accepted).toBe(false);
      expect(result.errorCode).toBe('INVALID_PHASE');
      expect(mockSet).not.toHaveBeenCalled();
    });

    test('rejects when questionId does not match current question', async () => {
      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion({ id: 'q-123' }),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-old',
        answer: 7,
      });

      expect(result.accepted).toBe(false);
      expect(result.errorCode).toBe('QUESTION_MISMATCH');
      expect(mockSet).not.toHaveBeenCalled();
    });

    test('rejects non-integer answers', async () => {
      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion(),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: 7.5,
      });

      expect(result.accepted).toBe(false);
      expect(result.errorCode).toBe('INVALID_ANSWER');
      expect(mockSet).not.toHaveBeenCalled();
    });

    test('rejects NaN answers', async () => {
      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion(),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: NaN,
      });

      expect(result.accepted).toBe(false);
      expect(result.errorCode).toBe('INVALID_ANSWER');
      expect(mockSet).not.toHaveBeenCalled();
    });
  });

  describe('Redis SETNX race condition guard', () => {
    test('first valid submission claims the winner slot (Redis returns "OK")', async () => {
      mockSet.mockResolvedValueOnce('OK');

      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion(),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: 7,
      });

      expect(mockSet).toHaveBeenCalledWith(
        'question:q-123:winner',
        'user-1',
        'EX',
        60,
        'NX',
      );
      expect(result.accepted).toBe(true);
      expect(result.winner).toBeDefined();
      expect(result.winner?.userId).toBe('user-1');
    });

    test('second submission is rejected when Redis returns null (slot already claimed)', async () => {
      mockSet.mockResolvedValueOnce(null); // another process claimed it

      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion(),
        userId: 'user-2',
        username: 'Bob',
        questionId: 'q-123',
        answer: 7,
      });

      expect(result.accepted).toBe(false);
      expect(result.errorCode).toBe('TOO_SLOW');
    });
  });

  describe('wrong answer handling', () => {
    test('releases Redis lock (DEL) when answer is wrong', async () => {
      mockSet.mockResolvedValueOnce('OK');
      mockDel.mockResolvedValueOnce(1);

      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion({ answer: 7 }),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: 99, // wrong
      });

      expect(result.accepted).toBe(false);
      expect(result.errorCode).toBe('WRONG_ANSWER');
      expect(mockDel).toHaveBeenCalledWith('question:q-123:winner');
    });

    test('does not call DEL when Redis SETNX failed (slot was not claimed by this process)', async () => {
      mockSet.mockResolvedValueOnce(null); // slot claimed by someone else

      await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion({ answer: 7 }),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: 99,
      });

      expect(mockDel).not.toHaveBeenCalled();
    });
  });

  describe('winner result', () => {
    test('returned WinnerEvent includes solveTimeMs, userId, username, correctAnswer', async () => {
      mockSet.mockResolvedValueOnce('OK');
      const before = Date.now();

      const result = await handler.handle({
        phase: 'question_active',
        currentQuestion: makeQuestion({ answer: 7, issuedAt: before - 500 }),
        userId: 'user-1',
        username: 'Alice',
        questionId: 'q-123',
        answer: 7,
      });

      expect(result.accepted).toBe(true);
      expect(result.winner?.solveTimeMs).toBeGreaterThanOrEqual(500);
      expect(result.winner?.correctAnswer).toBe(7);
      expect(result.winner?.username).toBe('Alice');
    });
  });
});
