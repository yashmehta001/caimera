'use client';

import { ConnectionState } from '../../hooks/useSocket';

const CONFIG: Record<ConnectionState, { color: string; label: string }> = {
  connected:    { color: '#22c55e', label: 'Connected' },
  connecting:   { color: '#f97316', label: 'Reconnecting...' },
  disconnected: { color: '#ef4444', label: 'Disconnected' },
};

interface Props {
  state: ConnectionState;
}

export function ConnectionStatus({ state }: Props) {
  const { color, label } = CONFIG[state];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
      <span
        style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: color,
          display: 'inline-block',
          boxShadow: `0 0 6px ${color}`,
        }}
      />
      <span style={{ color: '#aaa' }}>{label}</span>
    </div>
  );
}
