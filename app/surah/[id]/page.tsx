'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { getSurah, QURAN_SOURCES, type Surah } from '@/lib/quran-data'
import { getAyahProgress } from '@/lib/store'
import QuranAudioPlayer from '@/components/quran/QuranAudioPlayer'
import Link from 'next/link'
import { ArrowLeft, BookOpen, CheckCircle2, Clock3, Mic } from 'lucide-react'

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
  const progressEntries = getAyahProgress(surahId) as AyahProgress[]
  const progress = new Map<number, AyahProgress>()
  progressEntries.forEach(item => progress.set(item.ayahNumber, item))
  const stats = {
    memorised: progressEntries.filter(item => item.status === 'memorised').length,
    total: progressEntries.length,
  }

  useEffect(() => {
    getSurah(surahId).then(s => {
      setSurah(s)
      setLoading(false)
    })
  }, [surahId])

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Loading...</div>
  if (!surah) return <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Surah not found</div>

  const percent = surah.ayat.length > 0 ? Math.round((stats.memorised / surah.ayat.length) * 100) : 0

  return (
    <div>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 7, marginBottom: 16 }}>
        <ArrowLeft size={15} aria-hidden="true" /> Back to Dashboard
      </Link>

      <div style={{ background: 'white', borderRadius: 12, padding: 24, border: '1px solid #e5e7eb', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 2 }}>{surah.nameAr}</h1>
            <h2 style={{ fontSize: 18, color: '#6b7280', fontWeight: 500, marginBottom: 4 }}>{surah.nameEn}</h2>
            <p style={{ fontSize: 13, color: '#9ca3af' }}>{surah.ayahCount} ayat · {surah.revelationType} · Juz 30 · Pages {surah.pageStart}-{surah.pageEnd}</p>
          </div>
          <Link href={`/recite?surah=${surahId}&mode=surah`} style={{
            background: 'var(--primary)', color: 'white', padding: '10px 24px',
            borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600,
            display: 'inline-flex', alignItems: 'center', gap: 8,
          }}>
            <Mic size={17} aria-hidden="true" /> Recite this Surah
          </Link>
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
            <span>Progress: {stats.memorised}/{surah.ayat.length} ayat memorised</span>
            <span>{percent}%</span>
          </div>
          <div style={{ height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${percent}%`, background: 'linear-gradient(90deg, var(--primary), var(--accent))', borderRadius: 4, transition: 'width 0.5s' }} />
          </div>
        </div>
      </div>

      <QuranAudioPlayer
        title={`${surah.nameEn} · Complete sūrah`}
        verses={surah.ayat.map(ayah => ({
          surahId: ayah.surahId,
          ayahNumber: ayah.ayahNumber,
          text: ayah.textIndopak,
        }))}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {surah.ayat.map(ayah => {
          const prog = progress.get(ayah.ayahNumber)
          const statusColor = prog?.status === 'memorised' ? 'var(--accent)' : prog?.status === 'reviewing' ? 'var(--warning)' : 'var(--danger)'
          const StatusIcon = prog?.status === 'memorised'
            ? CheckCircle2
            : prog?.status === 'reviewing'
              ? Clock3
              : BookOpen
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
                  <div className="quran-text" lang="ar" style={{ fontSize: 29, marginBottom: 10, direction: 'rtl', textAlign: 'right', lineHeight: 2.1 }}>
                    {ayah.textIndopak}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 600, lineHeight: 1.7, marginBottom: 4 }}>
                    {ayah.textTransliteration}
                  </div>
                  <div style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.65 }}>{ayah.textEn}</div>
                </div>
                {prog && (
                  <div style={{ fontSize: 11, color: statusColor, fontWeight: 600, whiteSpace: 'nowrap', marginTop: 4 }}>
                    <StatusIcon size={14} aria-hidden="true" /> {statusText}
                    {prog.accuracy > 0 && <span style={{ marginLeft: 4 }}>{prog.accuracy}%</span>}
                  </div>
                )}
              </div>
            </Link>
          )
        })}
      </div>

      <div style={{
        marginTop: 18, padding: 14, borderRadius: 12,
        background: 'rgba(198, 161, 91, 0.08)', border: '1px solid rgba(198, 161, 91, 0.2)',
        color: 'var(--text-dim)', fontSize: 11, lineHeight: 1.6,
      }}>
        Arabic uses the {QURAN_SOURCES.arabicEdition} script from {QURAN_SOURCES.provider}.
        The verified Uthmani edition remains stored as a fallback. English meaning is
        {' '}{QURAN_SOURCES.translationName}. Transliteration is a reading aid and should
        not replace learning pronunciation with a qualified Qur’an teacher.
      </div>
    </div>
  )
}
