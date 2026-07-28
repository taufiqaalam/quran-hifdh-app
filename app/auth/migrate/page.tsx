'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/supabase/auth-context'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { AyahProgress, Session } from '@/lib/store'

function readLocalArray<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value as T[] : []
  } catch {
    return []
  }
}

export default function MigratePage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const [localData, setLocalData] = useState<{ progress: number; sessions: number }>({ progress: 0, sessions: 0 })
  const [migrating, setMigrating] = useState(false)
  const [migrated, setMigrated] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loading && !user) router.push('/auth')
  }, [user, loading, router])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const progress = readLocalArray<AyahProgress>('quran-progress')
      const sessions = readLocalArray<Session>('quran-sessions')
      setLocalData({ progress: progress.length, sessions: sessions.length })
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  async function handleMigrate() {
    if (!user || !supabase) return
    setMigrating(true)
    setError('')

    try {
      // Check if already migrated
      const { data: existing } = await supabase
        .from('ayah_progress')
        .select('id')
        .eq('user_id', user.id)
        .limit(1)

      if (existing && existing.length > 0) {
        setError('Your data has already been migrated.')
        setMigrating(false)
        return
      }

      // Migrate ayah progress
      const progress = readLocalArray<AyahProgress>('quran-progress')
      if (progress.length > 0) {
        const rows = progress.map(p => ({
          user_id: user.id,
          surah_number: p.surahId,
          ayah_number: p.ayahNumber,
          status: p.status || 'learning',
          best_accuracy: p.accuracy ?? null,
          latest_accuracy: p.accuracy ?? null,
          attempt_count: p.timesReviewed || 0,
          last_reviewed_at: p.lastReviewedAt || null,
          memorised_at: p.status === 'memorised' ? p.lastReviewedAt || null : null,
        }))
        const { error: progressError } = await supabase.from('ayah_progress').insert(rows)
        if (progressError) throw progressError
      }

      // Migrate sessions
      const sessions = readLocalArray<Session>('quran-sessions')
      if (sessions.length > 0) {
        const sessionRows = sessions.map(s => ({
          user_id: user.id,
          started_at: s.date || new Date().toISOString(),
          completed_at: s.date || null,
          reviewed_count: s.ayatReviewed || 0,
          new_count: 0,
          average_accuracy: s.avgAccuracy || null,
        }))
        const { error: sessionError } = await supabase.from('study_sessions').insert(sessionRows)
        if (sessionError) throw sessionError
      }

      // Migrate teacher prefs
      const teacherPrefs = localStorage.getItem('quran-teacher-prefs')
      if (teacherPrefs) {
        const prefs = JSON.parse(teacherPrefs)
        await supabase.from('teacher_preferences').upsert({
          user_id: user.id,
          enabled: prefs.enabled ?? true,
          teacher_name: prefs.teacherName || 'Noor',
          guidance_level: prefs.guidanceLevel || 'normal',
          animation_enabled: prefs.animationsEnabled ?? true,
          sound_enabled: prefs.soundEnabled ?? false,
        })
      }

      // Migrate goal
      const goal = localStorage.getItem('quran-lesson-goal')
      if (goal) {
        const g = JSON.parse(goal)
        await supabase.from('memorisation_goals').insert({
          user_id: user.id,
          goal_type: g.scope?.type || 'surah',
          start_reference: g.scope?.surahId ? { surahId: g.scope.surahId, ayahNumber: g.scope.ayahNumber || 1 } : null,
          study_days: g.studyDays || ['mon','tue','wed','thu','fri','sat','sun'],
          daily_minutes: g.sessionDurationMin || 20,
          max_new_ayat: g.maxNewAyatPerDay || 3,
          revision_only: g.revisionOnly || false,
        })
      }

      setMigrated(true)
      localStorage.setItem('quran-migrated', 'true')
    } catch (migrationError) {
      setError(
        migrationError instanceof Error
          ? migrationError.message
          : 'Migration failed. Please try again.',
      )
    }
    setMigrating(false)
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-dim)' }}>Loading...</div>

  return (
    <div style={{ maxWidth: 480, margin: '40px auto', padding: '0 16px' }}>
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 32, border: '1px solid var(--border)' }}>
        {migrated ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Data Migrated</h2>
            <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>
              {localData.progress} ayat and {localData.sessions} sessions synced to your account.
            </p>
            <Link href="/" style={{
              background: 'var(--primary)', color: 'white', padding: '10px 24px',
              borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600, display: 'inline-block',
            }}>
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>🔄 Import Local Data</h2>
            <p style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 16 }}>
              We found progress saved in your browser. You can import it to your account so it syncs across devices.
            </p>

            <div style={{ background: 'var(--primary-light)', borderRadius: 8, padding: 12, marginBottom: 20 }}>
              <strong style={{ fontSize: 13 }}>{localData.progress} ayat</strong> with progress tracked<br />
              <strong style={{ fontSize: 13 }}>{localData.sessions} study sessions</strong> recorded
            </div>

            {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={handleMigrate} disabled={migrating} style={{
                flex: 1, padding: '10px', background: 'var(--primary)', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
              }}>
                {migrating ? 'Importing...' : 'Import My Data'}
              </button>
              <Link href="/" style={{
                padding: '10px 20px', background: 'var(--card-bg)', color: 'var(--foreground)',
                border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, textDecoration: 'none',
              }}>
                Skip
              </Link>
            </div>

            <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 12 }}>
              Your local data will remain as a backup. This import can only happen once.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
