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
      <td style={{ padding: '6px 8px', color: '#555' }}>{rank}</td>
      <td style={{ padding: '6px 8px', color: '#111' }}>
        {entry.username} {isCurrentUser && <span style={{ color: '#555', fontWeight: 400 }}>(you)</span>}
      </td>
      <td style={{ padding: '6px 8px', textAlign: 'center', color: '#111' }}>{entry.wins}</td>
      <td style={{ padding: '6px 8px', textAlign: 'center', color: '#e65100' }}>
        {entry.streak > 0 ? `🔥 ${entry.streak}` : <span style={{ color: '#888' }}>–</span>}
      </td>
      <td style={{ padding: '6px 8px', textAlign: 'center', color: '#333' }}>
        {(entry.winRate * 100).toFixed(0)}%
      </td>
    </tr>
  );
}
