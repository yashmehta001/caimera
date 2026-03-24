import { GameEngine } from '../../server/game/GameEngine';
import { IQuestionGenerator } from '../../server/interfaces/IQuestionGenerator';
import { ILeaderboardRepository } from '../../server/interfaces/ILeaderboardRepository';
import { GeneratedQuestion } from '../../server/types';
import { WinnerEvent } from '../../server/types';

// ─── Mocks ───────────────────────────────────────────────────────────────────

const mockBroadcast = jest.fn();

const mockGenerator: IQuestionGenerator = {
  generate: jest.fn().mockReturnValue({
    display: '2 + 2 = ?',
    answer: 4,
    difficulty: 'easy',
  } as GeneratedQuestion),
  generateRandom: jest.fn().mockReturnValue({
    display: '2 + 2 = ?',
    answer: 4,
    difficulty: 'easy',
  } as GeneratedQuestion),
};

const mockLeaderboard: ILeaderboardRepository = {
  recordWin: jest.fn().mockResolvedValue(undefined),
  recordAttempt: jest.fn().mockResolvedValue(undefined),
  getSorted: jest.fn().mockResolvedValue([]),
  getEntry: jest.fn().mockResolvedValue(null),
};

function makeEngine() {
  return new GameEngine(mockGenerator, mockLeaderboard, mockBroadcast);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('GameEngine', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('initial state', () => {
    test('starts in "waiting" phase with no question', () => {
      const engine = makeEngine();
      const state = engine.getClientState();
      expect(state.phase).toBe('waiting');
      expect(state.question).toBeNull();
      expect(state.connectedCount).toBe(0);
    });
  });

  describe('player join', () => {
    test('transitions from waiting to question_active when first player joins', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({
        socketId: 's-1',
        userId: 'u-1',
        username: 'Alice',
        connectedAt: Date.now(),
        lastSeenAt: Date.now(),
        disconnectTimer: null,
      });
      expect(engine.getClientState().phase).toBe('question_active');
      expect(engine.getClientState().question).not.toBeNull();
      expect(engine.getConnectedCount()).toBe(1);
    });

    test('does not re-issue a question when a second player joins mid-round', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });
      const questionId = engine.getClientState().question?.id;

      engine.onPlayerJoin({ socketId: 's-2', userId: 'u-2', username: 'Bob', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });
      expect(engine.getClientState().question?.id).toBe(questionId);
      expect(engine.getConnectedCount()).toBe(2);
    });
  });

  describe('winner handling', () => {
    test('transitions to "answered" then schedules "next_question" after a win', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      const questionId = engine.getClientState().question!.id;
      const winEvent: WinnerEvent = { userId: 'u-1', username: 'Alice', questionId, questionDisplay: '2 + 2 = ?', correctAnswer: 4, solveTimeMs: 500 };

      engine.onWinner(winEvent);
      expect(engine.getClientState().phase).toBe('answered');
      expect(engine.getClientState().currentWinner?.userId).toBe('u-1');
    });

    test('transitions to question_active after countdown elapses', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      const winEvent: WinnerEvent = { userId: 'u-1', username: 'Alice', questionId: engine.getClientState().question!.id, questionDisplay: '2 + 2 = ?', correctAnswer: 4, solveTimeMs: 500 };
      engine.onWinner(winEvent);

      // 2s winner display + 5s countdown = 7s to reach next question_active
      jest.advanceTimersByTime(7000);

      expect(engine.getClientState().phase).toBe('question_active');
    });

    test('records the win in the leaderboard', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      const winEvent: WinnerEvent = { userId: 'u-1', username: 'Alice', questionId: engine.getClientState().question!.id, questionDisplay: '2 + 2 = ?', correctAnswer: 4, solveTimeMs: 500 };
      engine.onWinner(winEvent);

      expect(mockLeaderboard.recordWin).toHaveBeenCalledWith('u-1', 'Alice');
    });
  });

  describe('player disconnect', () => {
    test('drops to waiting when last player disconnects (after grace period)', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });
      expect(engine.getClientState().phase).toBe('question_active');

      engine.onPlayerDisconnect('u-1');

      // Grace period timer fires
      jest.runAllTimers();
      expect(engine.getClientState().phase).toBe('waiting');
      expect(engine.getConnectedCount()).toBe(0);
    });

    test('does not immediately remove player within grace period', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });
      engine.onPlayerDisconnect('u-1');

      // Grace period NOT elapsed — player still tracked
      expect(engine.getConnectedCount()).toBe(1);
    });

    test('restores session if player rejoins within grace period', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });
      engine.onPlayerDisconnect('u-1');

      // Rejoin before grace period fires
      engine.onPlayerJoin({ socketId: 's-2', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      // Advance only enough to confirm grace timer was cancelled, but not enough to hit question timeout
      jest.advanceTimersByTime(1000);
      // Should still be active — grace period timer was cancelled
      expect(engine.getClientState().phase).toBe('question_active');
    });
  });

  describe('illegal phase transitions', () => {
    test('onWinner is a no-op when phase is not question_active', () => {
      const engine = makeEngine(); // phase = waiting
      const winEvent: WinnerEvent = { userId: 'u-1', username: 'Alice', questionId: 'q-fake', questionDisplay: '2 + 2 = ?', correctAnswer: 4, solveTimeMs: 500 };

      expect(() => engine.onWinner(winEvent)).not.toThrow();
      expect(engine.getClientState().phase).toBe('waiting');
    });
  });

  describe('question timeout', () => {
    test('transitions to answered after 30 seconds with no winner', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      jest.advanceTimersByTime(30_000);

      expect(engine.getClientState().phase).toBe('answered');
      expect(engine.getClientState().currentWinner).toBeNull();
      expect(engine.getClientState().timedOutAnswer).toBe(4); // mock answer
    });

    test('proceeds to next question after timeout + display delay', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      // 30s question limit + 2s display + 5s countdown = 37s to reach next question_active
      jest.advanceTimersByTime(37000);

      expect(engine.getClientState().phase).toBe('question_active');
    });

    test('timeout does not fire when a winner is declared first', () => {
      const engine = makeEngine();
      engine.onPlayerJoin({ socketId: 's-1', userId: 'u-1', username: 'Alice', connectedAt: Date.now(), lastSeenAt: Date.now(), disconnectTimer: null });

      const winEvent: WinnerEvent = { userId: 'u-1', username: 'Alice', questionId: engine.getClientState().question!.id, questionDisplay: '2 + 2 = ?', correctAnswer: 4, solveTimeMs: 500 };
      engine.onWinner(winEvent);

      jest.advanceTimersByTime(30_000);

      // Phase should be next_question or question_active (from runAllTimers), not a double-transition
      expect(['answered', 'next_question', 'question_active']).toContain(engine.getClientState().phase);
      // Most importantly, timedOutAnswer should be null since a real winner answered
      expect(engine.getClientState().timedOutAnswer).toBeNull();
    });
  });
});
