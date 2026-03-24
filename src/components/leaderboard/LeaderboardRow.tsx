'use client';

import { LeaderboardEntry } from '../../types/shared';

interface Props {
  entry: LeaderboardEntry;
  rank: number;
  isCurrentUser: boolean;
}

export function LeaderboardRow({ entry, rank, isCurrentUser }: Props) {
  return (
    <tr
      style={{
        background: isCurrentUser ? '#e3f2fd' : 'transparent',
        fontWeight: isCurrentUser ? 600 : 400,
      }}
    >
      <td style={{ padding: '6px 8px', color: '#888' }}>{rank}</td>
      <td style={{ padding: '6px 8px' }}>
        {entry.username} {isCurrentUser && '(you)'}
      </td>
      <td style={{ padding: '6px 8px', textAlign: 'center' }}>{entry.wins}</td>
      <td style={{ padding: '6px 8px', textAlign: 'center', color: '#ff9800' }}>
        {entry.streak > 0 ? `🔥 ${entry.streak}` : '–'}
      </td>
      <td style={{ padding: '6px 8px', textAlign: 'center', color: '#888' }}>
        {(entry.winRate * 100).toFixed(0)}%
      </td>
    </tr>
  );
}
