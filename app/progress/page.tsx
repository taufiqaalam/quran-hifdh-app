'use client'

import { useEffect, useState } from 'react'
import { getAyahProgress, getStats, getStreak, exportCSV } from '@/lib/store'
import Link from 'next/link'
import AdvancedFeatureNotice from '@/components/features/AdvancedFeatureNotice'
import { PRODUCT_FEATURES } from '@/lib/product-features'

interface ProgressItem {
  surahId: number
  ayahNumber: number
  status: string
  accuracy: number
  timesReviewed?: number
  lastReviewedAt?: string
}

export default function ProgressPage() {
  return PRODUCT_FEATURES.detailedProgress
    ? <ProgressFeaturePreview />
    : <AdvancedFeatureNotice name="Detailed progress" />
}

function ProgressFeaturePreview() {
  const [progress, setProgress] = useState<ProgressItem[]>([])
  const [stats, setStats] = useState({ total: 0, learning: 0, reviewing: 0, memorised: 0, averageAccuracy: 0 })
  const [streak, setStreak] = useState(0)
  const [needReview, setNeedReview] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const p = getAyahProgress()
      const s = getStats()
      setProgress(p)
      setStats(s)
      setStreak(getStreak())
      setNeedReview(s.needReview)
      setLoading(false)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  if (loading) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading...</div>

  const weakAyat = progress.filter(p => p.accuracy < 70 || p.accuracy === 0)

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 30, fontWeight: 700 }}>Your progress</h1>
        {progress.length > 0 && (
          <button onClick={() => {
            const csv = exportCSV()
            const blob = new Blob([csv], { type: 'text/csv' })
            const url = URL.createObjectURL(blob)
            const a = document.createElement('a')
            a.href = url; a.download = 'quran-progress.csv'; a.click()
            URL.revokeObjectURL(url)
          }} style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            borderRadius: 6, padding: '6px 14px', fontSize: 13, cursor: 'pointer', color: 'var(--foreground)'
          }}>
            ⬇ Export CSV
          </button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12, marginBottom: 24 }}>
        <StatBox label="🔥 Streak" value={`${streak}d`} color={streak > 0 ? 'var(--warning)' : 'var(--text-dim)'} />
        <StatBox label="✅ Memorised" value={stats.memorised.toString()} color="var(--success)" />
        <StatBox label="🟡 Reviewing" value={stats.reviewing.toString()} color="var(--warning)" />
        <StatBox label="🔴 Learning" value={stats.learning.toString()} color="var(--danger)" />
        <StatBox label="🎯 Accuracy" value={`${stats.averageAccuracy}%`} color="var(--primary)" />
      </div>

      {weakAyat.length > 0 && (
        <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 12, padding: 20, marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--danger)', marginBottom: 12 }}>Needs review ({needReview})</h2>
          {weakAyat.slice(0, 15).map((item, i) => (
            <div key={i} style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--danger)', color: 'var(--foreground)' }}>
              <span>Surah {item.surahId}, Ayah {item.ayahNumber}</span>
              <span style={{ color: item.accuracy > 0 ? 'var(--warning)' : 'var(--danger)', fontWeight: 600 }}>
                {item.accuracy > 0 ? `${item.accuracy}%` : 'Not reviewed'}
              </span>
            </div>
          ))}
          <Link href="/recite" style={{ display: 'inline-block', marginTop: 12, background: 'var(--danger)', color: 'white', padding: '8px 20px', borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 600 }}>
            Practise these āyāt
          </Link>
        </div>
      )}

      {progress.length > 0 ? (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
          <div style={{ padding: 16, borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: 14 }}>
            All Reviewed ({progress.length})
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--hover)', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-dim)' }}>Surah</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-dim)' }}>Ayah</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-dim)' }}>Status</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-dim)' }}>Accuracy</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-dim)' }}>Reviews</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', color: 'var(--text-dim)' }}>Last</th>
                </tr>
              </thead>
              <tbody>
                {progress.map((item, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '10px 16px' }}>{item.surahId}</td>
                    <td style={{ padding: '10px 16px' }}>{item.ayahNumber}</td>
                    <td style={{ padding: '10px 16px' }}>
                      {item.status === 'memorised' ? '✅' : item.status === 'reviewing' ? '🟡' : '🔴'} {item.status}
                    </td>
                    <td style={{ padding: '10px 16px', color: item.accuracy >= 80 ? 'var(--success)' : item.accuracy >= 50 ? 'var(--warning)' : 'var(--danger)' }}>
                      {item.accuracy}%
                    </td>
                    <td style={{ padding: '10px 16px' }}>{item.timesReviewed}x</td>
                    <td style={{ padding: '10px 16px', color: 'var(--text-dim)', fontSize: 12 }}>
                      {item.lastReviewedAt ? new Date(item.lastReviewedAt).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
          <p style={{ marginBottom: 8 }}>No progress yet</p>
          <Link href="/recite" style={{ color: 'var(--primary)' }}>Start reciting!</Link>
        </div>
      )}
    </div>
  )
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 16, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 800, color }}>{value}</div>
    </div>
  )
}
