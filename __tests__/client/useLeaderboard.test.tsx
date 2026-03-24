import { renderHook, act } from '@testing-library/react';
import { useLeaderboard } from '../../src/hooks/useLeaderboard';
import { SOCKET_EVENTS, LeaderboardEntry } from '../../src/types/shared';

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
    trigger(event: string, data: unknown) {
      (listeners[event] ?? []).forEach((l) => l(data));
    },
  };
  return socket;
}

const makeEntry = (userId: string, wins = 1): LeaderboardEntry => ({
  userId,
  username: `User-${userId}`,
  wins,
  streak: 1,
  totalAttempts: 1,
  winRate: 1,
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('useLeaderboard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('starts with an empty leaderboard', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useLeaderboard(socket as never));
    expect(result.current.leaderboard).toEqual([]);
  });

  test('updates leaderboard when LEADERBOARD_UPDATE event fires', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useLeaderboard(socket as never));
    const entries = [makeEntry('u-1', 3), makeEntry('u-2', 1)];

    act(() => { socket.trigger(SOCKET_EVENTS.LEADERBOARD_UPDATE, entries); });

    expect(result.current.leaderboard).toHaveLength(2);
    expect(result.current.leaderboard[0].userId).toBe('u-1');
  });

  test('replaces leaderboard on subsequent updates', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useLeaderboard(socket as never));

    act(() => { socket.trigger(SOCKET_EVENTS.LEADERBOARD_UPDATE, [makeEntry('u-1')]); });
    act(() => { socket.trigger(SOCKET_EVENTS.LEADERBOARD_UPDATE, [makeEntry('u-2'), makeEntry('u-3')]); });

    expect(result.current.leaderboard).toHaveLength(2);
    expect(result.current.leaderboard[0].userId).toBe('u-2');
  });

  test('isCurrentUser returns true when entry userId matches localStorage', () => {
    localStorage.setItem('caimera_user_id', 'u-me');
    const socket = makeSocket();
    const { result } = renderHook(() => useLeaderboard(socket as never));

    expect(result.current.isCurrentUser(makeEntry('u-me'))).toBe(true);
    expect(result.current.isCurrentUser(makeEntry('u-other'))).toBe(false);
  });

  test('isCurrentUser returns false when no identity is stored', () => {
    const socket = makeSocket();
    const { result } = renderHook(() => useLeaderboard(socket as never));
    expect(result.current.isCurrentUser(makeEntry('u-1'))).toBe(false);
  });

  test('cleans up listener on unmount', () => {
    const socket = makeSocket();
    const { unmount } = renderHook(() => useLeaderboard(socket as never));
    unmount();
    expect(socket.off).toHaveBeenCalledWith(
      SOCKET_EVENTS.LEADERBOARD_UPDATE,
      expect.any(Function),
    );
  });
});
