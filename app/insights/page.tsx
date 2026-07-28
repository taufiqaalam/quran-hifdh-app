'use client'

import { useState, useEffect } from 'react'
import { runFullAnalysis, getTeacherAnalysisText } from '@/lib/analytics/service'
import type { AnalyticsResult, Insight } from '@/lib/analytics/types'
import Link from 'next/link'
import AdvancedFeatureNotice from '@/components/features/AdvancedFeatureNotice'
import { PRODUCT_FEATURES } from '@/lib/product-features'

export default function InsightsPage() {
  return PRODUCT_FEATURES.weaknessInsights
    ? <InsightsFeaturePreview />
    : <AdvancedFeatureNotice name="Recitation insights" />
}

function InsightsFeaturePreview() {
  const [result, setResult] = useState<AnalyticsResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setResult(runFullAnalysis())
      setLoading(false)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Analysing your recitation patterns...</div>

  if (!result || result.totalAyatAnalysed === 0) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Recitation insights</h1>
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📖</div>
          <p style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 16 }}>
            Start memorising ayat and this page will analyse your patterns, identify strengths and weaknesses, and recommend what to practise.
          </p>
          <Link href="/recite" style={{
            background: 'var(--primary)', color: 'white', padding: '10px 24px',
            borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600, display: 'inline-block',
          }}>
            Start Reciting
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>

      <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 4 }}>Recitation insights</h1>
      <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>
        Analysed {result.totalAyatAnalysed} ayat across {result.totalAttemptsAnalysed} attempts.
      </p>

      {/* Teacher summary */}
      <div style={{
        background: 'var(--primary-light)', borderRadius: 10, padding: 16, marginBottom: 24,
        border: '1px solid var(--primary)', fontSize: 14, lineHeight: 1.6,
      }}>
        <span style={{ fontWeight: 700 }}>🍃 Teacher:</span>{' '}
        {getTeacherAnalysisText(result)}
      </div>

      <div style={{ display: 'grid', gap: 20 }}>
        {/* Strengths */}
        {result.strengths.length > 0 && (
          <Section title="✅ Current Strengths" icon="💪">
            {result.strengths.map((insight, i) => (
              <InsightCard key={i} insight={insight} />
            ))}
          </Section>
        )}

        {/* Weaknesses */}
        {result.weaknesses.length > 0 && (
          <Section title="📋 Areas Requiring Attention" icon="⚠️">
            {result.weaknesses.map((insight, i) => (
              <InsightCard key={i} insight={insight} />
            ))}
          </Section>
        )}

        {/* Weak ayat list */}
        {result.weakAyat.length > 0 && (
          <Section title="Weak Ayat" icon="🔴" count={result.weakAyat.length}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {result.weakAyat.slice(0, 10).map((item, i) => (
                <div key={i} style={{
                  fontSize: 13, display: 'flex', justifyContent: 'space-between',
                  padding: '6px 10px', background: 'var(--hover)', borderRadius: 6,
                }}>
                  <span>Surah {item.surahId}, Ayah {item.ayahNumber}</span>
                  <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
                    {item.lapses} lapses · EF {item.easeFactor.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* Recommended practice */}
        {result.recommendedPractice.length > 0 && (
          <Section title="🎯 Recommended Practice" icon="💡">
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: 13, lineHeight: 1.8 }}>
              {result.recommendedPractice.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </Section>
        )}

        {/* Quick actions */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/review" style={{
            background: 'var(--primary)', color: 'white', padding: '10px 20px',
            borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600,
          }}>
            📅 Review Queue
          </Link>
          <Link href="/test" style={{
            background: 'var(--card-bg)', color: 'var(--foreground)', padding: '10px 20px',
            borderRadius: 8, border: '1px solid var(--border)', textDecoration: 'none', fontSize: 14,
          }}>
            📝 Take a Test
          </Link>
          <Link href="/lesson" style={{
            background: 'var(--card-bg)', color: 'var(--foreground)', padding: '10px 20px',
            borderRadius: 8, border: '1px solid var(--border)', textDecoration: 'none', fontSize: 14,
          }}>
            📖 Today&apos;s Lesson
          </Link>
        </div>
      </div>
    </div>
  )
}

function Section({ title, icon, children, count }: { title: string; icon: string; children: React.ReactNode; count?: number }) {
  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
        {icon} {title} {count !== undefined ? <span style={{ fontSize: 13, color: 'var(--text-dim)', fontWeight: 400 }}>({count})</span> : null}
      </h2>
      {children}
    </div>
  )
}

function InsightCard({ insight }: { insight: Insight }) {
  const [expanded, setExpanded] = useState(false)
  const colorMap: Record<string, string> = {
    strength: 'var(--success)',
    weak_ayah: 'var(--danger)',
    repeated_lapse: 'var(--warning)',
    inconsistent_revision: 'var(--warning)',
  }
  const borderColor = colorMap[insight.type] || 'var(--border)'

  return (
    <div style={{
      padding: '12px', marginBottom: 8, borderRadius: 8,
      border: '1px solid', borderColor: `${borderColor}40`,
      background: `${borderColor}08`,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', cursor: 'pointer' }}
        onClick={() => setExpanded(!expanded)}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{insight.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-dim)', lineHeight: 1.5 }}>{insight.description}</div>
        </div>
        <div style={{
          fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
          background: `${borderColor}20`, color: borderColor, whiteSpace: 'nowrap',
        }}>
          {insight.confidence}% confidence
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)', fontSize: 12 }}>
          {insight.evidence.map((ev, i) => (
            <div key={i} style={{ marginBottom: 6 }}>
              <strong>Evidence:</strong> {ev.description}
              {ev.references?.length > 0 && (
                <div style={{ marginTop: 2, color: 'var(--text-dim)' }}>
                  Affected: {ev.references.map(reference => `${reference.surahId}:${reference.ayahNumber}`).join(', ')}
                </div>
              )}
            </div>
          ))}
          <div style={{ marginTop: 8, padding: '6px 10px', background: 'var(--primary-light)', borderRadius: 6, fontSize: 12 }}>
            <strong>Recommended:</strong> {insight.recommendedAction}
          </div>
        </div>
      )}
    </div>
  )
}
