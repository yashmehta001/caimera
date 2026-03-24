'use client';

import { LeaderboardEntry } from '../../types/shared';
import { LeaderboardRow } from './LeaderboardRow';

interface Props {
  entries: LeaderboardEntry[];
  isCurrentUser: (entry: LeaderboardEntry) => boolean;
  title?: string;
}

export function Leaderboard({ entries, isCurrentUser, title = 'Leaderboard' }: Props) {
  return (
    <div>
      <h3
        style={{
          margin: '0 0 12px',
          fontSize: '0.75rem',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: '#888',
        }}
      >
        {title}
      </h3>

      {entries.length === 0 ? (
        <div style={{ color: '#555', textAlign: 'center', padding: '12px 0', fontSize: '0.85rem' }}>
          No scores yet.
        </div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
          <thead>
            <tr
              style={{
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                color: '#666',
                fontSize: '0.75rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              <th style={{ padding: '4px 6px', textAlign: 'left', fontWeight: 600 }}>#</th>
              <th style={{ padding: '4px 6px', textAlign: 'left', fontWeight: 600 }}>Player</th>
              <th style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 600 }}>W</th>
              <th style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 600 }}>Streak</th>
              <th style={{ padding: '4px 6px', textAlign: 'center', fontWeight: 600 }}>Win%</th>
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
      )}
    </div>
  );
}
