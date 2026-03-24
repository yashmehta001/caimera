'use client';

import { WinnerInfo } from '../../types/shared';

interface Props {
  winner: WinnerInfo;
  isCurrentUser: boolean;
}

export function WinnerBanner({ winner, isCurrentUser }: Props) {
  const bg = isCurrentUser ? 'rgba(34,197,94,0.12)' : 'rgba(59,130,246,0.12)';
  const accent = isCurrentUser ? '#22c55e' : '#3b82f6';

  return (
    <div
      style={{
        background: bg,
        border: `1px solid ${accent}33`,
        borderRadius: '10px',
        padding: '16px 24px',
        textAlign: 'center',
        margin: '16px 0',
      }}
    >
      <p style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0, color: accent }}>
        {isCurrentUser ? '🎉 You got it!' : `${winner.username} got it!`}
      </p>
      <p style={{ margin: '6px 0 0', color: '#aaa', fontSize: '0.9rem' }}>
        Answer: <strong style={{ color: '#ededed' }}>{winner.correctAnswer}</strong>
        &nbsp;·&nbsp;
        Solved in <strong style={{ color: '#ededed' }}>{(winner.solveTimeMs / 1000).toFixed(2)}s</strong>
      </p>
    </div>
  );
}
