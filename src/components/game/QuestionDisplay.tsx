'use client';

import { useEffect, useState } from 'react';
import { ClientQuestion, Difficulty } from '../../types/shared';

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: '#4caf50',
  medium: '#ff9800',
  hard: '#f44336',
};

interface Props {
  question: ClientQuestion;
}

export function QuestionDisplay({ question }: Props) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    setElapsed(0);
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - question.issuedAt) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [question.id, question.issuedAt]);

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
      <p style={{ color: '#888', fontSize: '0.9rem' }}>
        {elapsed}s elapsed
      </p>
    </div>
  );
}
