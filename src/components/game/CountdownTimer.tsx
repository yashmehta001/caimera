'use client';

interface Props {
  startsIn: number; // ms remaining
  totalMs?: number;
}

export function CountdownTimer({ startsIn, totalMs = 5000 }: Props) {
  const seconds = Math.ceil(startsIn / 1000);
  const progress = Math.max(0, startsIn / totalMs) * 100;

  return (
    <div style={{ textAlign: 'center', margin: '16px 0' }}>
      <p style={{ fontSize: '0.9rem', color: '#888', margin: '0 0 8px' }}>
        Next question in{' '}
        <strong style={{ fontSize: '1.3rem', color: '#ededed' }}>{seconds}s</strong>
      </p>
      <div
        style={{
          height: '4px',
          background: 'rgba(255,255,255,0.08)',
          borderRadius: '2px',
          overflow: 'hidden',
          maxWidth: '320px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            background: '#3b82f6',
            transition: 'width 1s linear',
          }}
        />
      </div>
    </div>
  );
}
