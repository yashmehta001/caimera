'use client';

import { WinnerInfo } from '../../types/shared';

interface Props {
  winner: WinnerInfo;
  isCurrentUser: boolean;
}

export function WinnerBanner({ winner, isCurrentUser }: Props) {
  return (
    <div
      style={{
        background: isCurrentUser ? '#4caf50' : '#2196f3',
        color: '#fff',
        borderRadius: '12px',
        padding: '16px 24px',
        textAlign: 'center',
        margin: '16px 0',
        animation: 'fadeIn 0.3s ease-in',
      }}
    >
      <p style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>
        {isCurrentUser ? '🎉 You got it!' : `${winner.username} got it!`}
      </p>
      <p style={{ margin: '6px 0 0', opacity: 0.9 }}>
        Answer: <strong>{winner.correctAnswer}</strong> &nbsp;·&nbsp; Solved in{' '}
        <strong>{(winner.solveTimeMs / 1000).toFixed(2)}s</strong>
      </p>
    </div>
  );
}
