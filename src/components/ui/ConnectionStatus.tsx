'use client';

import { ConnectionState } from '../../hooks/useSocket';

const CONFIG: Record<ConnectionState, { color: string; label: string }> = {
  connected:    { color: '#4caf50', label: 'Connected' },
  connecting:   { color: '#ff9800', label: 'Reconnecting...' },
  disconnected: { color: '#f44336', label: 'Disconnected' },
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
          width: '10px',
          height: '10px',
          borderRadius: '50%',
          background: color,
          display: 'inline-block',
        }}
      />
      <span style={{ color: '#555' }}>{label}</span>
    </div>
  );
}
