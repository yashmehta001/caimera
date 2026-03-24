'use client';

import { LeaderboardEntry } from '../../types/shared';
import { LeaderboardRow } from './LeaderboardRow';

interface Props {
  entries: LeaderboardEntry[];
  isCurrentUser: (entry: LeaderboardEntry) => boolean;
}

export function Leaderboard({ entries, isCurrentUser }: Props) {
  if (entries.length === 0) {
    return (
      <div style={{ color: '#aaa', textAlign: 'center', padding: '16px' }}>
        No scores yet.
      </div>
    );
  }

  return (
    <div>
      <h3 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 600 }}>Leaderboard</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #e0e0e0', color: '#888', fontSize: '0.8rem' }}>
            <th style={{ padding: '4px 8px', textAlign: 'left' }}>#</th>
            <th style={{ padding: '4px 8px', textAlign: 'left' }}>Player</th>
            <th style={{ padding: '4px 8px' }}>Wins</th>
            <th style={{ padding: '4px 8px' }}>Streak</th>
            <th style={{ padding: '4px 8px' }}>Win %</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <LeaderboardRow
              key={entry.userId}
              entry={entry}
              rank={i + 1}
              isCurrentUser={isCurrentUser(entry)}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
