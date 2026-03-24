import { renderHook, act } from '@testing-library/react';
import { useGameState } from '../../src/hooks/useGameState';
import { SOCKET_EVENTS, GameState, ClientQuestion } from '../../src/types/shared';

// ─── Fake socket ─────────────────────────────────────────────────────────────

function makeSocket() {
  const listeners: Record<string, ((...args: unknown[]) => void)[]> = {};

  const socket = {
    on: jest.fn((event: string, listener: (...args: unknown[]) => void) => {
      listeners[event] = [...(listeners[event] ?? []), listener];
      return socket;
    }),
    off: jest.fn((event: string, listener: (...args: unknown[]) => void) => {
      listeners[event] = (listeners[event] ?? []).filter((l) => l !== listener);
      return socket;
    }),
    emit: jest.fn(),
    trigger(event: string, data: unknown) {
      (listeners[event] ?? []).forEach((l) => l(data));
    },
  };
  return socket;
}

const makeQuestion = (): ClientQuestion => ({
  id: 'q-1',
  display: '3 + 4 = ?',
  difficulty: 'easy',
  issuedAt: Date.now(),
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useGameState', () => {
  test('starts in waiting phase with nulls', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    expect(result.current.phase).toBe('waiting');
    expect(result.current.question).toBeNull();
    expect(result.current.currentWinner).toBeNull();
    expect(result.current.connectedCount).toBe(0);
    expect(result.current.nextQuestionIn).toBeNull();
  });

  test('emits REQUEST_STATE on mount', () => {
    const socket = makeSocket();
    renderHook(() => useGameState(socket as never));
    expect(socket.emit).toHaveBeenCalledWith(SOCKET_EVENTS.REQUEST_STATE);
  });

  test('state_sync replaces the entire state', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    const newState: GameState = {
      phase: 'question_active',
      question: makeQuestion(),
      currentWinner: null,
      connectedCount: 3,
      nextQuestionIn: null,
    };

    act(() => { socket.trigger(SOCKET_EVENTS.STATE_SYNC, newState); });

    expect(result.current.phase).toBe('question_active');
    expect(result.current.connectedCount).toBe(3);
    expect(result.current.question?.id).toBe('q-1');
  });

  test('new_question transitions to question_active and sets question', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));
    const q = makeQuestion();

    act(() => { socket.trigger(SOCKET_EVENTS.NEW_QUESTION, q); });

    expect(result.current.phase).toBe('question_active');
    expect(result.current.question?.id).toBe('q-1');
    expect(result.current.currentWinner).toBeNull();
    expect(result.current.nextQuestionIn).toBeNull();
  });

  test('question_answered sets phase to answered and records winner', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    act(() => {
      socket.trigger(SOCKET_EVENTS.QUESTION_ANSWERED, {
        winner: { userId: 'u-1', username: 'Alice', correctAnswer: 7, solveTimeMs: 500 },
        correctAnswer: 7,
      });
    });

    expect(result.current.phase).toBe('answered');
    expect(result.current.currentWinner?.userId).toBe('u-1');
  });

  test('next_question_countdown sets phase and countdown value', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    act(() => { socket.trigger(SOCKET_EVENTS.NEXT_QUESTION_COUNTDOWN, { startsIn: 3000 }); });

    expect(result.current.phase).toBe('next_question');
    expect(result.current.nextQuestionIn).toBe(3000);
  });

  test('player_count_update updates connectedCount without touching other state', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    act(() => { socket.trigger(SOCKET_EVENTS.PLAYER_COUNT_UPDATE, { count: 7 }); });

    expect(result.current.connectedCount).toBe(7);
    expect(result.current.phase).toBe('waiting'); // unchanged
  });

  test('registers and removes exactly the right number of listeners', () => {
    const socket = makeSocket();
    const { unmount } = renderHook(() => useGameState(socket as never));

    // 6 events registered on mount (state_sync, new_question, question_answered, question_timeout, countdown, player_count)
    expect(socket.on).toHaveBeenCalledTimes(6);

    unmount();

    // All 6 cleaned up
    expect(socket.off).toHaveBeenCalledTimes(6);
  });

  test('question_timeout sets phase to answered with timedOutAnswer and clears winner', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    act(() => { socket.trigger(SOCKET_EVENTS.QUESTION_TIMEOUT, { correctAnswer: 42 }); });

    expect(result.current.phase).toBe('answered');
    expect(result.current.currentWinner).toBeNull();
    expect(result.current.timedOutAnswer).toBe(42);
  });

  test('new_question clears timedOutAnswer from a previous timeout', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useGameState(socket as never));

    act(() => { socket.trigger(SOCKET_EVENTS.QUESTION_TIMEOUT, { correctAnswer: 42 }); });
    act(() => {
      socket.trigger(SOCKET_EVENTS.NEW_QUESTION, {
        id: 'q-2', display: '5 + 5 = ?', difficulty: 'easy', issuedAt: Date.now(),
      });
    });

    expect(result.current.timedOutAnswer).toBeNull();
  });
});
