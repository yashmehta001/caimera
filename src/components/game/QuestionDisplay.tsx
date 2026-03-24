'use client';

import { useEffect, useState } from 'react';
import { ClientQuestion, Difficulty } from '../../types/shared';

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: '#4caf50',
  medium: '#ff9800',
  hard: '#f44336',
};

const TIME_LIMIT_S = 30;

interface Props {
  question: ClientQuestion;
}

export function QuestionDisplay({ question }: Props) {
  const [remaining, setRemaining] = useState(TIME_LIMIT_S);

  useEffect(() => {
    const tick = () => {
      const elapsed = Math.floor((Date.now() - question.issuedAt) / 1000);
      setRemaining(Math.max(0, TIME_LIMIT_S - elapsed));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [question.id, question.issuedAt]);

  const urgencyColor = remaining > 10 ? '#22c55e' : remaining > 5 ? '#f97316' : '#ef4444';
  const progress = (remaining / TIME_LIMIT_S) * 100;

  return (
    <div style={{ textAlign: 'center', margin: '24px 0' }}>
      <span
        style={{
          background: DIFFICULTY_COLORS[question.difficulty],
          color: '#fff',
          padding: '2px 10px',
          borderRadius: '12px',
          fontSize: '0.8rem',
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        }}
      >
        {question.difficulty}
      </span>
      <p
        style={{
          fontSize: '2.5rem',
          fontWeight: 700,
          margin: '16px 0 8px',
          fontFamily: 'monospace',
        }}
      >
        {question.display}
      </p>

      {/* Countdown bar */}
      <div style={{ maxWidth: '320px', margin: '0 auto 4px' }}>
        <div
          style={{
            height: '6px',
            background: 'rgba(255,255,255,0.08)',
            borderRadius: '3px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: urgencyColor,
              transition: 'width 1s linear, background 0.5s ease',
            }}
          />
        </div>
      </div>
      <p style={{ color: urgencyColor, fontSize: '0.9rem', fontWeight: 600, margin: 0 }}>
        {remaining}s remaining
      </p>
    </div>
  );
}
