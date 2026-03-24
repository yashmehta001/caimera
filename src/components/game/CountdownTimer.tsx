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
      <p style={{ fontSize: '1rem', color: '#666', margin: '0 0 8px' }}>
        Next question in <strong style={{ fontSize: '1.4rem', color: '#333' }}>{seconds}s</strong>
      </p>
      <div
        style={{
          height: '6px',
          background: '#e0e0e0',
          borderRadius: '3px',
          overflow: 'hidden',
          maxWidth: '320px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progress}%`,
            background: '#2196f3',
            transition: 'width 1s linear',
          }}
        />
      </div>
    </div>
  );
}
