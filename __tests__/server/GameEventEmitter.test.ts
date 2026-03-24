import { gameEvents } from '../../server/game/GameEventEmitter';
import { WinnerEvent } from '../../server/types';

const makeWinnerEvent = (overrides: Partial<WinnerEvent> = {}): WinnerEvent => ({
  userId: 'u-1',
  username: 'Alice',
  questionId: 'q-1',
  questionDisplay: '3 + 4 = ?',
  correctAnswer: 7,
  solveTimeMs: 420,
  ...overrides,
});

describe('GameEventEmitter', () => {
  afterEach(() => {
    // Remove all winner listeners to avoid cross-test pollution on the singleton
    gameEvents.removeAllListeners('winner');
  });

  test('onWinner listener receives the emitted event payload', () => {
    const listener = jest.fn();
    gameEvents.onWinner(listener);

    const event = makeWinnerEvent();
    gameEvents.emitWinner(event);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(event);
  });

  test('multiple listeners all receive the same event', () => {
    const l1 = jest.fn();
    const l2 = jest.fn();
    gameEvents.onWinner(l1);
    gameEvents.onWinner(l2);

    gameEvents.emitWinner(makeWinnerEvent({ userId: 'u-2' }));

    expect(l1).toHaveBeenCalledTimes(1);
    expect(l2).toHaveBeenCalledTimes(1);
    expect(l1.mock.calls[0][0].userId).toBe('u-2');
  });

  test('listener is not called after removeAllListeners', () => {
    const listener = jest.fn();
    gameEvents.onWinner(listener);
    gameEvents.removeAllListeners('winner');

    gameEvents.emitWinner(makeWinnerEvent());

    expect(listener).not.toHaveBeenCalled();
  });

  test('all winner event fields are forwarded intact', () => {
    const listener = jest.fn();
    gameEvents.onWinner(listener);

    const event = makeWinnerEvent({ solveTimeMs: 1234, correctAnswer: 42 });
    gameEvents.emitWinner(event);

    const received: WinnerEvent = listener.mock.calls[0][0];
    expect(received.solveTimeMs).toBe(1234);
    expect(received.correctAnswer).toBe(42);
    expect(received.username).toBe('Alice');
  });
});
