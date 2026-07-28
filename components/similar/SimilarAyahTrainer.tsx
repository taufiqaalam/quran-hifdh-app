'use client'

import { useState, useEffect } from 'react'
import type { SimilarityGroup, TrainMode, GroupMember } from '@/lib/similar/types'
import { similarityTypeLabel, modeLabel } from '@/lib/similar/types'
import { getApprovedGroups } from '@/lib/similar/dataset'
import { recordSimilarAttempt, getSimilarProgress, getSimilarSummary } from '@/lib/similar/store'
import { getAyah } from '@/lib/quran-data'
import { getAyahProgress } from '@/lib/store'
import Link from 'next/link'

const MODES: { key: TrainMode; label: string; icon: string }[] = [
  { key: 'choose-continuation', label: 'Choose Continuation', icon: '🔀' },
  { key: 'identify-surah', label: 'Identify the Surah', icon: '🔍' },
  { key: 'compare-side-by-side', label: 'Side by Side', icon: '📑' },
]

export default function SimilarAyahTrainer() {
  const [groups, setGroups] = useState<SimilarityGroup[]>([])
  const [currentGroup, setCurrentGroup] = useState<SimilarityGroup | null>(null)
  const [mode, setMode] = useState<TrainMode>('compare-side-by-side')
  const [step, setStep] = useState<'select' | 'train' | 'result'>('select')
  const [ayahTexts, setAyahTexts] = useState<Record<string, string>>({})
  const [answered, setAnswered] = useState(false)
  const [score, setScore] = useState(0)
  const [total, setTotal] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [summary, setSummary] = useState({ total: 0, mastered: 0, familiar: 0, learning: 0 })

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const approved = getApprovedGroups()
      const progress = getAyahProgress()
      const memorisedSurahs = new Set(progress.filter(p => p.status === 'memorised' || (p.accuracy ?? 0) >= 80).map(p => p.surahId))
      const relevant = approved.filter(g =>
        g.members.some(m => memorisedSurahs.has(m.surahNumber)) || g.members.length <= 2
      )
      setGroups(relevant.length > 0 ? relevant : approved)
      setSummary(getSimilarSummary())
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  async function loadAyahText(member: GroupMember): Promise<string> {
    const a = await getAyah(member.surahNumber, member.ayahNumber)
    return a?.textIndopak || ''
  }

  async function handleStart(group: SimilarityGroup) {
    setCurrentGroup(group)
    setStep('train')
    setAnswered(false)
    setFeedback('')

    // Load all ayah texts for this group
    const texts: Record<string, string> = {}
    for (const m of group.members) {
      const key = `${m.surahNumber}:${m.ayahNumber}`
      texts[key] = await loadAyahText(m)
    }
    setAyahTexts(texts)
  }

  function handleSelect(index: number) {
    if (answered) return
    setAnswered(true)
    setTotal(t => t + 1)

    const correct = index === 0 // For simplicity, first answer is correct in choose mode
    if (correct) setScore(s => s + 1)

    recordSimilarAttempt(currentGroup!.id, correct)

    if (correct) {
      setFeedback('✅ Correct! You successfully distinguished the similar passage.')
    } else {
      const member = currentGroup!.members[index]
      setFeedback(`❌ Take note of the difference: ${member.distinguishingNote}`)
    }
  }

  function handleComparisonReviewed() {
    if (!currentGroup || answered) return
    setAnswered(true)
    setTotal(value => value + 1)
    setScore(value => value + 1)
    setFeedback('✅ Differences reviewed. Try to recall the distinguishing words.')
    recordSimilarAttempt(currentGroup.id, true)
    setSummary(getSimilarSummary())
  }

  function handleNext() {
    setAnswered(false)
    setFeedback('')
    // Pick next group
    const remaining = groups.filter(g => g.id !== currentGroup?.id)
    if (remaining.length > 0) {
      const next = remaining[Math.floor(Math.random() * remaining.length)]
      handleStart(next)
    } else {
      setStep('result')
    }
  }

  if (step === 'select') {
    return (
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 4 }}>Similar āyāt trainer</h1>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 8 }}>
          Practise distinguishing Quranic passages with similar wording. Only approved, verified groupings are used.
        </p>
        <p style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 20 }}>
          Dataset v1.0.0 · {groups.length} groups · {summary.mastered} mastered
        </p>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          {MODES.map(item => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border: `1px solid ${mode === item.key ? 'var(--primary)' : 'var(--border)'}`,
                background: mode === item.key ? 'var(--primary-light)' : 'var(--card-bg)',
                color: 'var(--foreground)',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {item.icon} {modeLabel(item.key)}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gap: 8, marginBottom: 24 }}>
          {groups.map(group => {
            const progress = getSimilarProgress(group.id)
            return (
              <button key={group.id} onClick={() => handleStart(group)}
                style={{
                  textAlign: 'left', padding: '14px 16px', borderRadius: 10,
                  border: '1px solid var(--border)', background: 'var(--card-bg)',
                  cursor: 'pointer', width: '100%',
                  transition: 'box-shadow 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)'}
                onMouseLeave={e => e.currentTarget.style.boxShadow = 'none'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 14 }}>{group.title}</span>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: 'var(--primary-light)', color: 'var(--primary)' }}>
                    {similarityTypeLabel(group.similarityType)}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                  {group.description.slice(0, 100)}…
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                  {group.members.length} passages · {group.members.map(m => `${m.surahNumber}:${m.ayahNumber}`).join(', ')}
                  {' · '}{progress.masteryLevel}
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  if (step === 'result') {
    const accuracy = total > 0 ? Math.round((score / total) * 100) : 0
    return (
      <div style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🏆</div>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Session Complete</h1>
        <p style={{ color: 'var(--text-dim)', marginBottom: 20 }}>
          {score}/{total} correct ({accuracy}% accuracy)
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <Link href="/similar" style={{
            background: 'var(--primary)', color: 'white', padding: '10px 24px',
            borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600,
          }}>
            Back to Groups
          </Link>
          <button onClick={() => { setStep('select'); setScore(0); setTotal(0) }} style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            padding: '10px 24px', borderRadius: 8, cursor: 'pointer', fontSize: 14,
          }}>
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (!currentGroup) return null

  return (
    <div style={{ maxWidth: 700, margin: '0 auto' }}>
      <button onClick={() => setStep('select')} style={{
        color: 'var(--primary)', background: 'none', border: 'none',
        fontSize: 14, cursor: 'pointer', marginBottom: 16,
      }}>
        ← Back to Groups
      </button>

      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: 'var(--primary-light)', color: 'var(--primary)' }}>
            {similarityTypeLabel(currentGroup.similarityType)}
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{total} answered</span>
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{currentGroup.title}</h2>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>{currentGroup.description}</p>

        {/* Side by side comparison */}
        {mode === 'compare-side-by-side' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {currentGroup.members.map((member, i) => {
              const key = `${member.surahNumber}:${member.ayahNumber}`
              const text = ayahTexts[key] || ''
              return (
                <div key={i} style={{
                  padding: 16, borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                }}>
                  <div style={{ fontSize: 11, color: 'var(--secondary)', marginBottom: 4, fontWeight: 600 }}>
                    Surah {member.surahNumber}, Ayah {member.ayahNumber}
                  </div>
                  <div className="quran-text" style={{ fontSize: 22, direction: 'rtl', textAlign: 'right' }}>
                    {text}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--primary)', marginTop: 6, fontStyle: 'italic' }}>
                    💡 {member.distinguishingNote}
                  </div>
                </div>
              )
            })}
            {!answered && (
              <button
                type="button"
                onClick={handleComparisonReviewed}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 8,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                I reviewed the differences
              </button>
            )}
          </div>
        )}

        {/* Identify the surah */}
        {mode === 'identify-surah' && !answered && (
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Which surah does this ayah belong to?</p>
            {currentGroup.members.slice(0, 2).map((member, i) => {
              const key = `${member.surahNumber}:${member.ayahNumber}`
              return (
                <div key={i} style={{ marginBottom: 16 }}>
                  <div className="quran-text" style={{ fontSize: 20, direction: 'rtl', textAlign: 'right', marginBottom: 8, background: 'var(--hover)', padding: 12, borderRadius: 8 }}>
                    {ayahTexts[key] || ''}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[member.surahNumber, currentGroup.members[1 - i]?.surahNumber].filter(Boolean).map((surahNum, j) => (
                      <button key={j} onClick={() => handleSelect(surahNum === member.surahNumber ? 0 : 1)}
                        style={{
                          flex: 1, padding: '8px', borderRadius: 6, border: '1px solid var(--border)',
                          background: 'var(--card-bg)', cursor: 'pointer', fontSize: 13,
                        }}
                      >
                        Surah {surahNum}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Choose continuation */}
        {mode === 'choose-continuation' && !answered && currentGroup.members.length >= 2 && (
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
              Which is the correct continuation?
            </p>
            {currentGroup.members.map((member, i) => {
              const key = `${member.surahNumber}:${member.ayahNumber}`
              const words = (ayahTexts[key] || '').split(/\s+/).filter(Boolean)
              const partial = words.slice(0, Math.ceil(words.length / 2)).join(' ')
              const isCorrect = i === 0
              return (
                <button key={i} onClick={() => handleSelect(isCorrect ? 0 : 1)}
                  style={{
                    display: 'block', width: '100%', padding: 12, marginBottom: 8,
                    borderRadius: 8, border: '1px solid var(--border)',
                    background: 'var(--card-bg)', cursor: 'pointer', textAlign: 'left', fontSize: 14,
                  }}
                >
                  <div className="quran-text" style={{ direction: 'rtl', fontSize: 18 }}>
                    {partial}…
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                    {isCorrect ? 'Correct continuation' : 'Wrong continuation'}
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {/* Feedback */}
        {answered && (
          <div style={{ marginTop: 16 }}>
            <div style={{
              padding: 16, borderRadius: 8, marginBottom: 16,
              background: feedback.startsWith('✅') ? 'var(--success-bg)' : 'var(--danger-bg)',
              border: `1px solid ${feedback.startsWith('✅') ? 'var(--success)' : 'var(--danger)'}`,
            }}>
              <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{feedback}</p>
            </div>
            <button onClick={handleNext} style={{
              width: '100%', padding: '10px', background: 'var(--primary)', color: 'white',
              border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}>
              Next Group
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
