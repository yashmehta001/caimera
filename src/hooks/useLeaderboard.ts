'use client';

import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { LeaderboardEntry, SOCKET_EVENTS } from '../types/shared';
import { getStoredUserId } from '../lib/identity';

export function useLeaderboard(socket: Socket): {
  leaderboard: LeaderboardEntry[];
  allTimeLeaderboard: LeaderboardEntry[];
  isCurrentUser: (entry: LeaderboardEntry) => boolean;
} {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [allTimeLeaderboard, setAllTimeLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const onUpdate = (entries: LeaderboardEntry[]) => setLeaderboard(entries);
    const onAllTime = (entries: LeaderboardEntry[]) => setAllTimeLeaderboard(entries);
    socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, onUpdate);
    socket.on(SOCKET_EVENTS.ALL_TIME_LEADERBOARD, onAllTime);
    return () => {
      socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE, onUpdate);
      socket.off(SOCKET_EVENTS.ALL_TIME_LEADERBOARD, onAllTime);
    };
  }, [socket]);

  const isCurrentUser = (entry: LeaderboardEntry): boolean =>
    entry.userId === getStoredUserId();

  return { leaderboard, allTimeLeaderboard, isCurrentUser };
}
