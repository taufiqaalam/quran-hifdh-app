import Link from 'next/link'

export default function AdvancedFeatureNotice({ name }: { name: string }) {
  return (
    <section
      style={{
        maxWidth: 680,
        margin: '42px auto',
        padding: 'clamp(30px, 6vw, 58px)',
        textAlign: 'center',
        background: 'var(--card-bg)',
        border: '1px solid var(--border)',
        borderRadius: 24,
        boxShadow: 'var(--shadow-soft)',
      }}
    >
      <p style={{
        margin: '0 0 10px',
        color: '#a77722',
        fontSize: 10,
        fontWeight: 850,
        letterSpacing: '0.14em',
        textTransform: 'uppercase',
      }}>
        Saved for a future release
      </p>
      <h1 style={{
        margin: 0,
        fontFamily: 'var(--heading-font)',
        fontSize: 'clamp(30px, 5vw, 45px)',
        fontWeight: 600,
      }}>
        {name} is taking a rest
      </h1>
      <p style={{
        maxWidth: 520,
        margin: '16px auto 0',
        color: 'var(--text-dim)',
        fontSize: 14,
        lineHeight: 1.7,
      }}>
        This work is safely preserved while AyahNest focuses on doing three
        things exceptionally well: browsing, listening and reciting.
      </p>
      <div style={{
        marginTop: 26,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 10,
      }}>
        <Link
          href="/recite"
          style={{
            padding: '12px 18px',
            color: '#fff',
            background: 'var(--primary)',
            borderRadius: 11,
            textDecoration: 'none',
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          Start reciting
        </Link>
        <Link
          href="/"
          style={{
            padding: '12px 18px',
            color: 'var(--primary)',
            background: 'var(--primary-light)',
            borderRadius: 11,
            textDecoration: 'none',
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          Return home
        </Link>
      </div>
    </section>
  )
}
