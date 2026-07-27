'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { getSurah, type Surah } from '@/lib/quran-data'
import { getAyahProgress } from '@/lib/store'
import VirtualTeacher from '@/components/teacher/VirtualTeacher'
import Link from 'next/link'

interface AyahProgress {
  ayahNumber: number
  status: 'learning' | 'reviewing' | 'memorised'
  accuracy: number
}

export default function SurahPage() {
  const params = useParams()
  const surahId = parseInt(params.id as string)
  const [surah, setSurah] = useState<Surah | null>(null)
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState<Map<number, AyahProgress>>(new Map())
  const [stats, setStats] = useState({ memorised: 0, total: 0 })

  useEffect(() => {
    getSurah(surahId).then(s => {
      setSurah(s)
      setLoading(false)
    })
  }, [surahId])

  useEffect(() => {
    const p = getAyahProgress(surahId)
    const map = new Map<number, AyahProgress>()
    p.forEach((item: AyahProgress) => map.set(item.ayahNumber, item))
    setProgress(map)
    setStats({
      memorised: p.filter((item: AyahProgress) => item.status === 'memorised').length,
      total: p.length,
    })
  }, [surahId])

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Loading...</div>
  if (!surah) return <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Surah not found</div>

  const percent = surah.ayat.length > 0 ? Math.round((stats.memorised / surah.ayat.length) * 100) : 0

  return (
    <div>
      <Link href="/" style={{ color: '#059669', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>
        ← Back to Dashboard
      </Link>

      <VirtualTeacher
        state={stats.memorised > 0 ? 'ready_to_begin' : 'welcome'}
        contextOverride={{ lastSurahId: surahId, lastAyahNumber: stats.memorised + 1, totalSessions: 0 }}
      />

      <div style={{ background: 'white', borderRadius: 12, padding: 24, border: '1px solid #e5e7eb', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 2 }}>{surah.nameAr}</h1>
            <h2 style={{ fontSize: 18, color: '#6b7280', fontWeight: 500, marginBottom: 4 }}>{surah.nameEn}</h2>
            <p style={{ fontSize: 13, color: '#9ca3af' }}>{surah.ayahCount} ayat · {surah.revelationType} · Juz 30 · Pages {surah.pageStart}-{surah.pageEnd}</p>
          </div>
          <Link href={`/recite?surah=${surahId}&ayah=1`} style={{
            background: '#059669', color: 'white', padding: '10px 24px',
            borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600
          }}>
            🎤 Start Reciting
          </Link>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
            <span>Progress: {stats.memorised}/{surah.ayat.length} ayat memorised</span>
            <span>{percent}%</span>
          </div>
          <div style={{ height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${percent}%`, background: 'linear-gradient(90deg, #059669, #22c55e)', borderRadius: 4, transition: 'width 0.5s' }} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {surah.ayat.map(ayah => {
          const prog = progress.get(ayah.ayahNumber)
          const statusColor = prog?.status === 'memorised' ? '#22c55e' : prog?.status === 'reviewing' ? '#eab308' : '#ef4444'
          const statusIcon = prog?.status === 'memorised' ? '✅' : prog?.status === 'reviewing' ? '🟡' : '🔴'
          const statusText = prog?.status === 'memorised' ? 'Memorised' : prog?.status === 'reviewing' ? 'Reviewing' : 'Learning'

          return (
            <Link key={ayah.id} href={`/recite?surah=${surahId}&ayah=${ayah.ayahNumber}`} style={{ textDecoration: 'none' }}>
              <div style={{
                background: 'white', borderRadius: 10, padding: 16, border: '1px solid #e5e7eb',
                display: 'flex', alignItems: 'flex-start', gap: 16,
                transition: 'box-shadow 0.2s'
              }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
              >
                <div style={{
                  width: 32, height: 32, borderRadius: 8, background: '#f3f4f6',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700, color: '#6b7280', flexShrink: 0
                }}>
                  {ayah.ayahNumber}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="quran-text" style={{ fontSize: 22, marginBottom: 4, direction: 'rtl', textAlign: 'right' }}>
                    {ayah.textAr}
                  </div>
                  <div style={{ fontSize: 13, color: '#6b7280' }}>{ayah.textEn}</div>
                </div>
                {prog && (
                  <div style={{ fontSize: 11, color: statusColor, fontWeight: 600, whiteSpace: 'nowrap', marginTop: 4 }}>
                    {statusIcon} {statusText}
                    {prog.accuracy > 0 && <span style={{ marginLeft: 4 }}>{prog.accuracy}%</span>}
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
