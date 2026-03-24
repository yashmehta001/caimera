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
        aria-label="Answer"
        style={{
          fontSize: '1.2rem',
          padding: '10px 14px',
          width: '160px',
          background: isDisabled ? '#0f0f0f' : '#141414',
          color: isDisabled ? '#444' : '#ededed',
          border: `1px solid ${isDisabled ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.15)'}`,
          borderRadius: '8px',
          outline: 'none',
          cursor: isDisabled ? 'not-allowed' : 'text',
        }}
      />
      <button
        onClick={handleSubmit}
        disabled={isDisabled}
        style={{
          fontSize: '1rem',
          padding: '10px 24px',
          cursor: isDisabled ? 'not-allowed' : 'pointer',
          background: isDisabled ? '#1a1a1a' : '#3b82f6',
          color: isDisabled ? '#444' : '#fff',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 600,
          transition: 'background 0.15s',
        }}
      >
        {submitted ? 'Submitted!' : 'Submit'}
      </button>
    </div>
  );
}
