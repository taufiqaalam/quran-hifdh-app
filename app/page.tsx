'use client'

import { useEffect, useState } from 'react'
import { getAllSurahs, type SurahMeta } from '@/lib/quran-data'
import { getStats, getStreak, getTotalSessions } from '@/lib/store'
import VirtualTeacher from '@/components/teacher/VirtualTeacher'
import TodaysLessonCard from '@/components/lesson/TodaysLessonCard'
import Link from 'next/link'

export default function Dashboard() {
  const [surahs, setSurahs] = useState<SurahMeta[]>([])
  const [stats, setStats] = useState({ total: 0, learning: 0, reviewing: 0, memorised: 0, averageAccuracy: 0 })
  const [streak, setStreak] = useState(0)
  const [needReview, setNeedReview] = useState(0)
  const [totalSessions, setTotalSessions] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAllSurahs().then(data => {
      setSurahs(data)
      const s = getStats()
      setStats(s)
      setStreak(getStreak())
      setNeedReview(s.needReview)
      setTotalSessions(getTotalSessions())
      setLoading(false)
    })
  }, [])

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-dim)' }}>Loading...</div>

  const totalAyat = surahs.reduce((sum, s) => sum + s.ayahCount, 0)
  const memorisedPercent = totalAyat > 0 ? Math.round((stats.memorised / totalAyat) * 100) : 0

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 4 }}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</h1>
        <p style={{ color: 'var(--text-dim)', fontSize: 14 }}>Your Quran memorisation journey</p>
      </div>
      <TodaysLessonCard />
      <VirtualTeacher
        state={streak > 0 && streak < 3 ? 'ready_to_begin' : streak >= 3 ? 'returning_after_absence' : (totalSessions === 0 ? 'welcome' : 'ready_to_begin')}
        showAction={true}
        actionLabel="🎤 Begin Today's Lesson"
        onAction={() => window.location.href = '/lesson'}
        contextOverride={{
          streak,
          ayatCompletedToday: 0,
          weakAyahCount: 0,
          totalMemorised: stats.memorised,
          averageAccuracy: stats.averageAccuracy,
          totalSessions,
        }}
      />

      {/* Top Row: Streak + Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
        <StreakCard streak={streak} />
        <StatCard label="Sessions" value={totalSessions.toString()} color="var(--secondary)" />
        <StatCard label="Memorised" value={`${stats.memorised}`} color="var(--success)" />
        <StatCard label="To Review" value={needReview.toString()} color="var(--danger)" />
        <StatCard label="Accuracy" value={`${stats.averageAccuracy}%`} color="var(--primary)" />
      </div>

      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>Overall Progress</span>
          <span style={{ color: 'var(--text-dim)', fontSize: 14 }}>{stats.memorised} / {totalAyat} ayat</span>
        </div>
        <div style={{ height: 10, background: 'var(--border)', borderRadius: 5, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${memorisedPercent}%`, background: 'linear-gradient(90deg, var(--primary), var(--success))', borderRadius: 5, transition: 'width 0.5s' }} />
        </div>
      </div>

      {needReview > 0 && (
        <Link href="/progress" style={{ textDecoration: 'none' }}>
          <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 10, padding: 16, marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--danger)' }}>📋 Need Review</span>
                <p style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 2 }}>{needReview} ayat below 70% accuracy</p>
              </div>
              <span style={{ color: 'var(--danger)', fontSize: 20, fontWeight: 800 }}>{needReview}</span>
            </div>
          </div>
        </Link>
      )}

      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>📊 Activity</h2>
        <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>
          {totalSessions > 0
            ? `${totalSessions} sessions · ${stats.total} ayat reviewed · ${stats.averageAccuracy}% avg accuracy`
            : 'Start reciting to build your history!'}
        </p>
        <Link href="/recite" style={{
          display: 'inline-block', marginTop: 10, background: 'var(--primary)', color: 'white',
          padding: '8px 20px', borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 600
        }}>🎤 Start Reciting</Link>
      </div>

      <div style={{ background: 'linear-gradient(135deg, var(--secondary), var(--primary))', borderRadius: 12, padding: 24, color: 'white', marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>📖 Surah An-Naba — 9-Day Plan</h2>
        <p style={{ opacity: 0.9, fontSize: 13, marginBottom: 12 }}>Ayat 1–21 memorisation tracker</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: 4, marginBottom: 12 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} style={{ background: 'rgba(255,255,255,0.15)', borderRadius: 6, padding: '6px 2px', textAlign: 'center', fontSize: 11, fontWeight: 600 }}>
              D{i + 1}
            </div>
          ))}
        </div>
        <Link href="/surah/78" style={{
          background: 'rgba(255,255,255,0.2)', color: 'white', padding: '8px 20px',
          borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 600, display: 'inline-block'
        }}>Open An-Naba →</Link>
      </div>

      <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>All Surahs</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
        {surahs.map(surah => (
          <Link key={surah.id} href={`/surah/${surah.id}`} style={{ textDecoration: 'none' }}>
            <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 16, border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'box-shadow 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'}
              onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
            >
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--foreground)' }}>{surah.nameAr}</div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{surah.nameEn}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{surah.ayahCount} ayat · {surah.revelationType}</div>
              </div>
              <div style={{ fontSize: 24 }}>{surah.id}</div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

function StreakCard({ streak }: { streak: number }) {
  const emoji = streak >= 7 ? '🔥' : streak >= 3 ? '🔥' : streak > 0 ? '💪' : '○'
  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 16, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 4 }}>Streak</div>
      <div style={{ fontSize: 24, fontWeight: 800, color: streak > 0 ? 'var(--warning)' : 'var(--text-dim)' }}>
        {emoji} {streak}d
      </div>
    </div>
  )
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 16, border: '1px solid var(--border)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
    </div>
  )
}
