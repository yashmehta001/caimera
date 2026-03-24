'use client';

import { useState } from 'react';

interface Props {
  onConfirm: (username: string) => void;
}

export function UsernameModal({ onConfirm }: Props) {
  const [input, setInput] = useState('');

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (trimmed.length === 0) return;
    onConfirm(trimmed.slice(0, 30));
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          padding: '32px',
          minWidth: '320px',
          textAlign: 'center',
        }}
      >
        <h2 style={{ margin: '0 0 16px' }}>Enter a nickname</h2>
        <input
          type="text"
          maxLength={30}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="e.g. MathWizard"
          autoFocus
          style={{
            fontSize: '1rem',
            padding: '8px 12px',
            width: '100%',
            boxSizing: 'border-box',
            borderRadius: '6px',
            border: '1px solid #ccc',
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={input.trim().length === 0}
          style={{
            marginTop: '16px',
            padding: '10px 32px',
            fontSize: '1rem',
            cursor: 'pointer',
            borderRadius: '6px',
            background: '#2196f3',
            color: '#fff',
            border: 'none',
          }}
        >
          Join Game
        </button>
      </div>
    </div>
  );
}
