'use client';

import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { LeaderboardEntry, SOCKET_EVENTS } from '../types/shared';
import { getStoredUserId } from '../lib/identity';

export function useLeaderboard(socket: Socket): {
  leaderboard: LeaderboardEntry[];
  isCurrentUser: (entry: LeaderboardEntry) => boolean;
} {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const onUpdate = (entries: LeaderboardEntry[]) => setLeaderboard(entries);
    socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, onUpdate);
    return () => { socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE, onUpdate); };
  }, [socket]);

  const isCurrentUser = (entry: LeaderboardEntry): boolean =>
    entry.userId === getStoredUserId();

  return { leaderboard, isCurrentUser };
}
