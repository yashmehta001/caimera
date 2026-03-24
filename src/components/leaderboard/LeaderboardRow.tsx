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
        background: isCurrentUser ? 'rgba(59,130,246,0.12)' : 'transparent',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      <td style={{ padding: '7px 6px', color: '#555', fontSize: '0.8rem' }}>{rank}</td>
      <td style={{ padding: '7px 6px', color: '#ededed', fontWeight: isCurrentUser ? 600 : 400 }}>
        {entry.username}
        {isCurrentUser && (
          <span style={{ color: '#3b82f6', fontSize: '0.75rem', marginLeft: '4px' }}>(you)</span>
        )}
      </td>
      <td style={{ padding: '7px 6px', textAlign: 'center', color: '#ededed' }}>{entry.wins}</td>
      <td style={{ padding: '7px 6px', textAlign: 'center', color: '#fb923c' }}>
        {entry.streak > 0 ? `🔥 ${entry.streak}` : <span style={{ color: '#444' }}>–</span>}
      </td>
      <td style={{ padding: '7px 6px', textAlign: 'center', color: '#aaa' }}>
        {(entry.winRate * 100).toFixed(0)}%
      </td>
    </tr>
  );
}
