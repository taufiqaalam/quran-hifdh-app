import Link from 'next/link'

const cardStyle = {
  padding: 24,
  border: '1px solid var(--border)',
  borderRadius: 18,
  background: 'var(--card-bg)',
} as const

export default function SourcesPage() {
  return (
    <div style={{ maxWidth: 860, margin: '0 auto', display: 'grid', gap: 20 }}>
      <section style={{
        padding: 'clamp(24px, 5vw, 44px)',
        borderRadius: 22,
        color: '#fffaf0',
        background: '#181713',
      }}>
        <span style={{ color: '#e8c675', fontSize: 12, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase' }}>
          Content integrity
        </span>
        <h1 style={{ margin: '8px 0 10px', fontSize: 'clamp(32px, 6vw, 52px)', letterSpacing: '-.04em' }}>
          Qur’an sources and limitations
        </h1>
        <p style={{ margin: 0, color: '#d6cfbf', lineHeight: 1.75 }}>
          AyahNest never asks a language model to write, complete, correct or
          reconstruct Qur’anic Arabic.
        </p>
      </section>

      <section style={cardStyle}>
        <h2>Primary online source</h2>
        <p style={{ color: 'var(--text-dim)', lineHeight: 1.75 }}>
          Quran Foundation Content and Search APIs provide canonical script
          editions, metadata, translations, tafsir resources, recitations, word
          audio, Mushaf layouts and official QCF Tajweed rendering when configured.
        </p>
        <p>
          <a href="https://quran.foundation" target="_blank" rel="noreferrer">Quran Foundation</a>
          {' · '}
          <a href="https://api-docs.quran.foundation/" target="_blank" rel="noreferrer">Official API documentation</a>
        </p>
      </section>

      <section style={cardStyle}>
        <h2>Integrity-checked local fallback</h2>
        <p style={{ color: 'var(--text-dim)', lineHeight: 1.75 }}>
          If the online provider is unavailable or not configured, AyahNest uses
          its bundled corpus so all 114 sūrahs remain readable. Automated tests
          check chapter counts, verse counts, verse order and required text. The
          repository’s source manifest attributes its Uthmani, transliteration
          and Saheeh International data to Al Quran Cloud; its Indo-Pak display
          text is separately attributed in the repository documentation.
        </p>
      </section>

      <section style={cardStyle}>
        <h2>Quran MCP study tools</h2>
        <p style={{ color: 'var(--text-dim)', lineHeight: 1.75 }}>
          AyahNest contains a server-side, allow-listed adapter for morphology,
          paradigms, concordance and structural metadata. It is disabled by
          default. Quran MCP’s QFGPL covers its software, prohibits commercial
          use of that software and states that data rights remain separate, so
          production use must be confirmed before this adapter is enabled. Core
          reading, recitation and memorisation never depend on it.
        </p>
        <p>
          <a href="https://mcp.quran.ai/documentation" target="_blank" rel="noreferrer">
            Official Quran MCP documentation
          </a>
          {' · '}
          <a href="https://github.com/quran/quran-mcp/blob/master/LICENSE.md" target="_blank" rel="noreferrer">
            Official QFGPL licence
          </a>
        </p>
      </section>

      <section style={{
        ...cardStyle,
        border: '1px solid rgba(198,161,91,.35)',
        background: 'rgba(198,161,91,.08)',
      }}>
        <h2>Tajweed limitation</h2>
        <p style={{ color: 'var(--text-dim)', lineHeight: 1.75 }}>
          Tajweed colours are visual reading aids supplied by the official Mushaf
          rendering. AyahNest’s speech transcription cannot reliably determine
          madd duration, ghunnah, qalqalah or makhārij and does not claim to do so.
          Learn and verify recitation with a qualified teacher.
        </p>
      </section>

      <Link href="/recite" style={{ color: 'var(--primary)', fontWeight: 800 }}>
        ← Return to the Hifdh workspace
      </Link>
    </div>
  )
}
