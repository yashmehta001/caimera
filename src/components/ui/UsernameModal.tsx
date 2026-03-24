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
        background: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: '#141414',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '12px',
          padding: '32px',
          minWidth: '320px',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
        }}
      >
        <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', color: '#ededed' }}>
          Enter a nickname
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: '0.85rem', color: '#666' }}>
          Pick a name to show on the leaderboard
        </p>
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
            padding: '10px 14px',
            width: '100%',
            boxSizing: 'border-box',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.12)',
            background: '#0a0a0a',
            color: '#ededed',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={input.trim().length === 0}
          style={{
            marginTop: '16px',
            padding: '10px 32px',
            fontSize: '1rem',
            cursor: input.trim().length === 0 ? 'not-allowed' : 'pointer',
            borderRadius: '8px',
            background: input.trim().length === 0 ? '#1e293b' : '#3b82f6',
            color: input.trim().length === 0 ? '#555' : '#fff',
            border: 'none',
            width: '100%',
            fontWeight: 600,
            transition: 'background 0.15s',
          }}
        >
          Join Game
        </button>
      </div>
    </div>
  );
}
