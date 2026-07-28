'use client'

import { useState, useEffect } from 'react'
import { getAllReviewItems, recordReview, getReviewHistory, importLegacyProgress } from '@/lib/review/store'
import { buildDueQueue } from '@/lib/review/scheduler'
import type { ReviewGrade, ReviewMode } from '@/lib/review/types'
import type { ReviewItem as ReviewItemType } from '@/lib/review/scheduler'
import { gradeLabel, gradeColor, difficultyLabel, getNextReviewLabel } from '@/lib/review/types'
import { getAyah } from '@/lib/quran-data'
import Link from 'next/link'
import type { Ayah } from '@/lib/quran-data'
import type { ReviewState } from '@/lib/review/types'
import { localDateString } from '@/lib/date'
import AdvancedFeatureNotice from '@/components/features/AdvancedFeatureNotice'
import { PRODUCT_FEATURES } from '@/lib/product-features'

const MODES: { key: ReviewMode; label: string; icon: string }[] = [
  { key: 'normal', label: 'Normal', icon: '📖' },
  { key: 'blind', label: 'Blind', icon: '🙈' },
  { key: 'prompt', label: 'Prompt', icon: '💡' },
  { key: 'random', label: 'Random', icon: '🎲' },
  { key: 'difficult', label: 'Difficult', icon: '💪' },
  { key: 'quick', label: 'Quick 5 min', icon: '⏱' },
]

export default function ReviewSessionPage() {
  return PRODUCT_FEATURES.smartReview
    ? <ReviewFeaturePreview />
    : <AdvancedFeatureNotice name="Smart review" />
}

function ReviewFeaturePreview() {
  const [queue, setQueue] = useState<ReviewItemType[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [mode, setMode] = useState<ReviewMode>('normal')
  const [ayahText, setAyahText] = useState('')
  const [showAyah, setShowAyah] = useState(!mode.includes('blind' as string))
  const [selectedGrade, setSelectedGrade] = useState<ReviewGrade | null>(null)
  const [showExplain, setShowExplain] = useState(false)
  const [sessionComplete, setSessionComplete] = useState(false)
  const [completedCount, setCompletedCount] = useState(0)
  const [history, setHistory] = useState<{
    state: ReviewState
    accuracy: number | null
    lastReviewedAt: string | null
  } | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      importLegacyProgress()
      const items = getAllReviewItems()
      const due = buildDueQueue(items, localDateString(), { mode, maxItems: 20, maxMinutes: 30 })
      setQueue(due)
      setCurrentIdx(0)
      setLoaded(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [mode])

  const current = queue[currentIdx]

  useEffect(() => {
    if (!current) return
    getAyah(current.surahId, current.ayahNumber).then((a: Ayah | null) => {
      if (a) {
        setAyahText(mode === 'blind' ? '' : a.textIndopak)
        setShowAyah(mode !== 'blind')
      }
    })
    const frame = requestAnimationFrame(() => {
      setHistory(getReviewHistory(current.surahId, current.ayahNumber))
      setSelectedGrade(null)
      setShowExplain(false)
    })
    return () => cancelAnimationFrame(frame)
  }, [current, mode])

  function handleGrade(grade: ReviewGrade) {
    if (!current) return
    recordReview(current.surahId, current.ayahNumber, grade * 20, 1, mode === 'blind', grade)
    setCompletedCount(c => c + 1)
    setSelectedGrade(grade)
  }

  function handleNext() {
    if (currentIdx < queue.length - 1) {
      setCurrentIdx(i => i + 1)
    } else {
      setSessionComplete(true)
    }
  }

  if (!loaded) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading...</div>

  if (sessionComplete) {
    return (
      <div style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Review Complete</h1>
        <p style={{ color: 'var(--text-dim)', marginBottom: 20 }}>
          Reviewed {completedCount} of {queue.length} items.
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <Link href="/" style={{ background: 'var(--primary)', color: 'white', padding: '10px 24px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>
            Dashboard
          </Link>
          <button onClick={() => { setSessionComplete(false); setCompletedCount(0); }} style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            padding: '10px 24px', borderRadius: 8, cursor: 'pointer', fontSize: 14,
          }}>
            Review Again
          </button>
        </div>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Review your memorisation</h1>
        <p style={{ color: 'var(--text-dim)', marginBottom: 20 }}>No reviews due. After you memorise ayat, they will appear here.</p>
        <Link href="/" style={{ color: 'var(--primary)' }}>Back to Dashboard</Link>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>

      {/* Mode selector */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
        {MODES.map(m => (
          <button key={m.key} onClick={() => setMode(m.key)} style={{
            padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
            border: mode === m.key ? 'none' : '1px solid var(--border)',
            background: mode === m.key ? 'var(--primary)' : 'var(--card-bg)',
            color: mode === m.key ? 'white' : 'var(--foreground)',
            cursor: 'pointer',
          }}>
            {m.icon} {m.label}
          </button>
        ))}
      </div>

      {current && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <h1 style={{ fontSize: 20, fontWeight: 700 }}>
              Surah {current.surahId}, Ayah {current.ayahNumber}
            </h1>
            <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
              {currentIdx + 1} / {queue.length}
            </span>
          </div>

          {/* Reason */}
          <p style={{ fontSize: 12, color: 'var(--secondary)', fontStyle: 'italic', marginBottom: 12 }}>
            {current.reason}
          </p>

          {/* Ayah text */}
          {showAyah && ayahText && (
            <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 16, textAlign: 'center' }}>
              <div className="quran-text" style={{ fontSize: mode === 'prompt' ? 18 : 28, direction: 'rtl' }}>
                {mode === 'prompt' ? ayahText.split(' ').slice(0, 4).join(' ') + ' …' : ayahText}
              </div>
            </div>
          )}

          {mode === 'blind' && (
            <div style={{ background: '#fef2f2', borderRadius: 8, padding: 12, marginBottom: 16, fontSize: 13, color: '#dc2626', textAlign: 'center' }}>
              🙈 Blind recitation — recite from memory, then grade below.
            </div>
          )}

          {!selectedGrade && (
            <>
              <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 8, textAlign: 'center' }}>
                How was your recall?
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 16 }}>
                {([0, 1, 2] as ReviewGrade[]).map(g => (
                  <GradeButton key={g} grade={g} label={gradeLabel(g)} color={gradeColor(g)} onClick={() => handleGrade(g)} />
                ))}
                {([3, 4, 5] as ReviewGrade[]).map(g => (
                  <GradeButton key={g} grade={g} label={gradeLabel(g)} color={gradeColor(g)} onClick={() => handleGrade(g)} />
                ))}
              </div>
            </>
          )}

          {/* Show next after grading */}
          {selectedGrade !== null && (
            <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 16 }}>
              <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                Grade: <span style={{ color: gradeColor(selectedGrade) }}>{gradeLabel(selectedGrade)}</span>
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 12 }}>
                {getNextReviewLabel(current.review.nextReviewAt)}
              </p>
              <button onClick={handleNext} style={{
                background: 'var(--primary)', color: 'white', padding: '8px 24px',
                borderRadius: 6, border: 'none', fontSize: 14, fontWeight: 600, cursor: 'pointer',
              }}>
                {currentIdx < queue.length - 1 ? 'Next →' : 'Finish Review'}
              </button>
            </div>
          )}

          {/* Explainability panel */}
          <div style={{ marginTop: 20 }}>
            <button onClick={() => setShowExplain(!showExplain)} style={{
              background: 'none', border: 'none', fontSize: 12, color: 'var(--text-dim)',
              cursor: 'pointer', textDecoration: 'underline', padding: 0,
            }}>
              {showExplain ? 'Hide' : 'Show'} review details
            </button>
            {showExplain && history && (
              <div style={{ background: 'var(--card-bg)', borderRadius: 8, padding: 12, border: '1px solid var(--border)', marginTop: 8, fontSize: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div><strong>Difficulty:</strong> {difficultyLabel(history.state.easeFactor)}</div>
                  <div><strong>Ease factor:</strong> {history.state.easeFactor.toFixed(2)}</div>
                  <div><strong>Repetitions:</strong> {history.state.repetitions}</div>
                  <div><strong>Interval:</strong> {history.state.interval} day(s)</div>
                  <div><strong>Lapses:</strong> {history.state.lapses}</div>
                  <div><strong>Next review:</strong> {history.state.nextReviewAt || 'Not set'}</div>
                  <div><strong>Last grade:</strong> {history.state.lastGrade !== null ? gradeLabel(history.state.lastGrade) : 'None'}</div>
                  <div><strong>Accuracy:</strong> {history.accuracy !== null ? `${history.accuracy}%` : 'N/A'}</div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function GradeButton({ grade, label, color, onClick }: { grade: ReviewGrade; label: string; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{
      padding: '12px 8px', borderRadius: 8, border: `2px solid ${color}`,
      background: 'var(--card-bg)', cursor: 'pointer', fontSize: 12, fontWeight: 600,
      color: 'var(--foreground)', transition: 'all 0.2s',
    }}
      onMouseEnter={e => e.currentTarget.style.background = `${color}15`}
      onMouseLeave={e => e.currentTarget.style.background = 'var(--card-bg)'}
    >
      {grade}
      <br />
      <span style={{ fontSize: 10, fontWeight: 400 }}>{label}</span>
    </button>
  )
}
