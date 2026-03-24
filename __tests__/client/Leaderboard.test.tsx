import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { Leaderboard } from '../../src/components/leaderboard/Leaderboard';
import { LeaderboardEntry } from '../../src/types/shared';

function makeEntry(userId: string, username: string, wins: number, streak = 0): LeaderboardEntry {
  return {
    userId,
    username,
    wins,
    streak,
    totalAttempts: wins + 2,
    winRate: wins / (wins + 2),
  };
}

describe('Leaderboard', () => {
  test('shows empty state when there are no entries', () => {
    render(<Leaderboard entries={[]} isCurrentUser={() => false} />);
    expect(screen.getByText(/No scores yet/i)).toBeInTheDocument();
  });

  test('renders a row for each entry', () => {
    const entries = [
      makeEntry('u-1', 'Alice', 5),
      makeEntry('u-2', 'Bob', 3),
      makeEntry('u-3', 'Carol', 1),
    ];
    render(<Leaderboard entries={entries} isCurrentUser={() => false} />);
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('Carol')).toBeInTheDocument();
  });

  test('shows rank numbers starting from 1', () => {
    const entries = [makeEntry('u-1', 'Alice', 5), makeEntry('u-2', 'Bob', 3)];
    render(<Leaderboard entries={entries} isCurrentUser={() => false} />);
    const rows = screen.getAllByRole('row');
    // rows[0] = header, rows[1] = Alice (rank 1), rows[2] = Bob (rank 2)
    expect(within(rows[1]).getByText('1')).toBeInTheDocument();
    expect(within(rows[2]).getByText('2')).toBeInTheDocument();
  });

  test('appends "(you)" label for the current user', () => {
    const entries = [makeEntry('u-me', 'Alice', 2), makeEntry('u-2', 'Bob', 1)];
    render(<Leaderboard entries={entries} isCurrentUser={(e) => e.userId === 'u-me'} />);
    // "(you)" is rendered inline inside the same <td> as the username,
    // so we match by cell accessible name rather than exact text node
    expect(screen.getByRole('cell', { name: /\(you\)/ })).toBeInTheDocument();
  });

  test('does not show "(you)" for other players', () => {
    const entries = [makeEntry('u-1', 'Alice', 2), makeEntry('u-2', 'Bob', 1)];
    render(<Leaderboard entries={entries} isCurrentUser={() => false} />);
    expect(screen.queryByText('(you)')).not.toBeInTheDocument();
  });

  test('displays win count for each player', () => {
    const entries = [makeEntry('u-1', 'Alice', 7)];
    render(<Leaderboard entries={entries} isCurrentUser={() => false} />);
    expect(screen.getByText('7')).toBeInTheDocument();
  });

  test('shows "–" streak indicator when streak is 0', () => {
    const entries = [makeEntry('u-1', 'Alice', 1, 0)];
    render(<Leaderboard entries={entries} isCurrentUser={() => false} />);
    expect(screen.getByText('–')).toBeInTheDocument();
  });

  test('shows fire emoji with streak count when streak > 0', () => {
    const entries = [makeEntry('u-1', 'Alice', 3, 3)];
    render(<Leaderboard entries={entries} isCurrentUser={() => false} />);
    expect(screen.getByText('🔥 3')).toBeInTheDocument();
  });
});
