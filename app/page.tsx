import Link from 'next/link';

export default function Home() {
  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        fontFamily: 'system-ui, sans-serif',
        gap: '16px',
      }}
    >
      <h1 style={{ fontSize: '2.5rem', margin: 0 }}>Competitive Math Quiz</h1>
      <p style={{ color: '#666', margin: 0 }}>
        Race against others to answer math questions first.
      </p>
      <Link
        href="/game"
        style={{
          marginTop: '8px',
          padding: '12px 40px',
          background: '#2196f3',
          color: '#fff',
          borderRadius: '8px',
          fontSize: '1.1rem',
          textDecoration: 'none',
          fontWeight: 600,
        }}
      >
        Play Now
      </Link>
    </main>
  );
}
