'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  questionId: string;
  onSubmit: (answer: number) => void;
  disabled: boolean;
}

export function AnswerInput({ questionId, onSubmit, disabled }: Props) {
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset when a new question arrives
  useEffect(() => {
    setValue('');
    setSubmitted(false);
    inputRef.current?.focus();
  }, [questionId]);

  const handleSubmit = () => {
    if (submitted || disabled) return;
    if (value.trim() === '') return;

    const parsed = parseInt(value, 10);
    if (!Number.isInteger(parsed)) return;

    setSubmitted(true);
    onSubmit(parsed);
  };

  const isDisabled = disabled || submitted;

  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
      <input
        ref={inputRef}
        type="number"
        step="1"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        disabled={isDisabled}
        placeholder="Your answer..."
        style={{ fontSize: '1.2rem', padding: '8px 12px', width: '160px' }}
        aria-label="Answer"
      />
      <button
        onClick={handleSubmit}
        disabled={isDisabled}
        style={{
          fontSize: '1rem',
          padding: '8px 20px',
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          opacity: isDisabled ? 0.6 : 1,
        }}
      >
        {submitted ? 'Submitted!' : 'Submit'}
      </button>
    </div>
  );
}
