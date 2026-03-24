import React from 'react';
import { render, screen } from '@testing-library/react';
import { WinnerBanner } from '../../src/components/game/WinnerBanner';
import { WinnerInfo } from '../../src/types/shared';

const winner: WinnerInfo = {
  userId: 'u-1',
  username: 'Alice',
  correctAnswer: 42,
  solveTimeMs: 1500,
};

describe('WinnerBanner', () => {
  test('shows personalised message when isCurrentUser is true', () => {
    render(<WinnerBanner winner={winner} isCurrentUser={true} />);
    expect(screen.getByText(/You got it!/i)).toBeInTheDocument();
  });

  test('shows winner username when isCurrentUser is false', () => {
    render(<WinnerBanner winner={winner} isCurrentUser={false} />);
    expect(screen.getByText(/Alice got it!/i)).toBeInTheDocument();
  });

  test('does not mention the current user when someone else wins', () => {
    render(<WinnerBanner winner={winner} isCurrentUser={false} />);
    expect(screen.queryByText(/You got it!/i)).not.toBeInTheDocument();
  });

  test('displays the correct answer', () => {
    render(<WinnerBanner winner={winner} isCurrentUser={false} />);
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  test('displays solve time in seconds rounded to 2dp', () => {
    render(<WinnerBanner winner={winner} isCurrentUser={false} />);
    // 1500ms → "1.50s"
    expect(screen.getByText('1.50s')).toBeInTheDocument();
  });

  test('solve time of 500ms renders as 0.50s', () => {
    render(<WinnerBanner winner={{ ...winner, solveTimeMs: 500 }} isCurrentUser={true} />);
    expect(screen.getByText('0.50s')).toBeInTheDocument();
  });
});
