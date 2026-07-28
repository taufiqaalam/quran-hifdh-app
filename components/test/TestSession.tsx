'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { TestMode, TestDifficulty, TestQuestion, HintType } from '@/lib/test/types'
import { testModeLabel, difficultyLabel, hintLabel } from '@/lib/test/types'
import { generateQuestions, getSurahName } from '@/lib/test/generator'
import { computeTestResult, saveTestResult, scoreQuestion } from '@/lib/test/store'
import { getAyah } from '@/lib/quran-data'
import { recordReview } from '@/lib/review/store'
import Link from 'next/link'

const MODES: { key: TestMode; label: string; icon: string; desc: string }[] = [
  { key: 'random-start', label: 'Random Start', icon: '🎲', desc: 'Random ayah, no text' },
  { key: 'continue-ayah', label: 'Continue', icon: '▶️', desc: 'Finish the ayah' },
  { key: 'complete-ending', label: 'Complete Ending', icon: '🔚', desc: 'Ending from memory' },
  { key: 'prev-next-ayah', label: 'Prev / Next', icon: '↔️', desc: 'Adjacent ayah recall' },
  { key: 'mixed-review', label: 'Mixed Review', icon: '🔄', desc: 'Across surahs' },
  { key: 'timed-assessment', label: 'Timed', icon: '⏱', desc: 'Full assessment' },
]

const DIFFICULTIES: { key: TestDifficulty; label: string; icon: string }[] = [
  { key: 'easy', label: 'Easy', icon: '🟢' },
  { key: 'normal', label: 'Normal', icon: '🟡' },
  { key: 'strict', label: 'Strict', icon: '🔴' },
]

export default function TestSession() {
  const [step, setStep] = useState<'setup' | 'test' | 'result'>('setup')
  const [mode, setMode] = useState<TestMode>('random-start')
  const [difficulty, setDifficulty] = useState<TestDifficulty>('normal')
  const [questionCount, setQuestionCount] = useState(5)
  const [questions, setQuestions] = useState<TestQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [revealedText, setRevealedText] = useState('')
  const [transcript, setTranscript] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [startTime] = useState(Date.now())
  const [error, setError] = useState('')
  const teacherRef = useRef<HTMLDivElement>(null)

  const current = questions[currentIdx]

  // Teacher messages
  const teacherMessages: Record<string, string[]> = {
    'random-start': [
      'I will show you a surah and ayah number. Recite from memory without looking at the text.',
      'Test your memory — recite this ayah without seeing it.',
    ],
    'continue-ayah': [
      'I will show you the beginning of an ayah. Continue from memory.',
      'Complete this ayah from where I leave off.',
    ],
    'complete-ending': [
      'I will show you the first part. Recite the ending from memory.',
      'Finish this ayah from your memorisation.',
    ],
    'prev-next-ayah': [
      'I will show you one ayah. Tell me the ayah that comes before or after it.',
      'Recall the adjacent ayah from memory.',
    ],
    'mixed-review': [
      'I will test you across different surahs you have memorised. Recite each from memory.',
      'Mixed review — different surahs, all from memory.',
    ],
    'timed-assessment': [
      'This is a full assessment. I will test you on several ayat from your memorised range.',
      'Timed assessment — recite each ayah from memory.',
    ],
  }

  async function handleStart() {
    setError('')
    const generated = await generateQuestions({ mode, difficulty, count: questionCount })
    if (generated.length === 0) {
      setError('No memorised ayat found. Use the Recite page to memorise some ayat first.')
      return
    }
    setQuestions(generated)
    setCurrentIdx(0)
    setStep('test')

    // Load first question's prompt
    loadPrompt(generated[0])
  }

  function loadPrompt(q: TestQuestion) {
    const words = q.correctText.split(/\s+/).filter(Boolean)
    if (q.mode === 'continue-ayah') {
      setRevealedText(words.slice(0, q.promptWordCount).join(' ') + ' …')
    } else if (q.mode === 'complete-ending') {
      const showCount = words.length - q.hiddenWordCount
      setRevealedText(words.slice(0, Math.max(1, showCount)).join(' ') + ' …')
    } else if (q.mode === 'random-start' || q.mode === 'mixed-review' || q.mode === 'timed-assessment') {
      setRevealedText('')
    } else {
      setRevealedText(q.correctText)
    }
  }

  function handleHint(type: HintType) {
    if (!current || submitted) return
    const updated = [...questions]
    updated[currentIdx] = { ...updated[currentIdx], hintsUsed: [...updated[currentIdx].hintsUsed, type] }
    setQuestions(updated)

    if (type === 'first-word' && !revealedText) {
      setRevealedText(current.correctText.split(/\s+/).filter(Boolean)[0] + ' …')
    } else if (type === 'reveal-arabic') {
      setRevealedText(current.correctText)
    }
  }

  async function handleSubmit() {
    if (!current) return
    setSubmitted(true)

    // Score
    const { accuracy, recallScore, consistencyScore } = scoreQuestion(
      transcript,
      current.correctText,
      current.hintsUsed,
      current.retries
    )

    const passed = recallScore >= 60

    const updated = [...questions]
    updated[currentIdx] = {
      ...updated[currentIdx],
      passed,
      accuracy,
      recallScore,
      consistencyScore,
      responseDelay: Math.round((Date.now() - startTime) / 1000),
    }
    setQuestions(updated)

    // Record SM-2 review
    recordReview(current.surahId, current.ayahNumber, accuracy, current.retries + 1, true)
  }

  function handleNext() {
    if (currentIdx < questions.length - 1) {
      const next = currentIdx + 1
      setCurrentIdx(next)
      setSubmitted(false)
      setTranscript('')
      setRevealedText('')
      loadPrompt(questions[next])
    } else {
      finishTest()
    }
  }

  function finishTest() {
    const durationSeconds = Math.round((Date.now() - startTime) / 1000)
    const r = computeTestResult(questions, mode, difficulty, durationSeconds)
    saveTestResult(r)
    setResult(r)
    setStep('result')
  }

  if (step === 'setup') {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Teacher-style test</h1>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 24 }}>
          Tests use only ayat you have memorised (accuracy ≥ 80%). No new text is generated.
        </p>

        {/* Teacher */}
        <div ref={teacherRef} style={{
          background: 'var(--primary-light)', borderRadius: 10, padding: 16, marginBottom: 24,
          border: '1px solid var(--primary)', fontSize: 14, lineHeight: 1.5,
        }}>
          <span style={{ fontWeight: 700 }}>🍃 Teacher:</span>{' '}
          Select a test mode and difficulty level. I will only ask about ayat you have already memorised.
        </div>

        {/* Mode selection */}
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Test Mode</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {MODES.map(m => (
              <button key={m.key} onClick={() => setMode(m.key)} style={{
                padding: '12px', borderRadius: 8, border: mode === m.key ? '2px solid var(--primary)' : '1px solid var(--border)',
                background: mode === m.key ? 'var(--primary-light)' : 'var(--card-bg)',
                cursor: 'pointer', textAlign: 'left',
              }}>
                <div style={{ fontSize: 16, marginBottom: 2 }}>{m.icon} {m.label}</div>
                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty */}
        <div style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Difficulty</h3>
          <div style={{ display: 'flex', gap: 8 }}>
            {DIFFICULTIES.map(d => (
              <button key={d.key} onClick={() => setDifficulty(d.key)} style={{
                flex: 1, padding: '8px', borderRadius: 8,
                border: difficulty === d.key ? '2px solid var(--primary)' : '1px solid var(--border)',
                background: difficulty === d.key ? 'var(--primary-light)' : 'var(--card-bg)', cursor: 'pointer',
              }}>
                {d.icon} {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question count */}
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Questions: {questionCount}</h3>
          <input type="range" min={3} max={20} value={questionCount} onChange={e => setQuestionCount(parseInt(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 12 }}>{error}</p>}

        <button onClick={handleStart} style={{
          width: '100%', padding: '12px', background: 'var(--primary)', color: 'white',
          border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: 'pointer',
        }}>
          Start Test
        </button>
      </div>
    )
  }

  if (step === 'result' && result) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>

        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 20 }}>
          <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 4 }}>Your test results</h1>
          <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>
            {testModeLabel(result.mode)} · {difficultyLabel(result.difficulty)} · {result.totalQuestions} questions
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 20 }}>
            <ResultBox label="Passed" value={`${result.passed}/${result.totalQuestions}`} color="var(--success)" />
            <ResultBox label="Needs Review" value={String(result.needsReview)} color={result.needsReview > 0 ? 'var(--danger)' : 'var(--text-dim)'} />
            <ResultBox label="Hints Used" value={String(result.totalHintsUsed)} color={result.totalHintsUsed > 0 ? 'var(--warning)' : 'var(--text-dim)'} />
          </div>

          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Three Scores</h3>
          <ScoreRow label="Textual Accuracy" value={result.averageAccuracy} />
          <ScoreRow label="Independent Recall" value={result.averageRecall} />
          <ScoreRow label="Consistency" value={result.averageConsistency} />

          {result.strongestSurahId && (
            <p style={{ fontSize: 13, marginTop: 12 }}>
              <strong>Strongest:</strong> {getSurahName(result.strongestSurahId)}
            </p>
          )}
          {result.weakestTestedArea && result.weakestTestedArea !== 'None' && (
            <p style={{ fontSize: 13, color: 'var(--danger)' }}>
              <strong>Area to improve:</strong> {result.weakestTestedArea}
            </p>
          )}

          {result.reviewRecommendations.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>📋 Review Recommendations</h3>
              {result.reviewRecommendations.slice(0, 5).map((r: any, i: number) => (
                <p key={i} style={{ fontSize: 12, marginBottom: 4 }}>
                  Surah {r.surahId}, Ayah {r.ayahNumber} — {r.reason}
                </p>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
            <button onClick={() => setStep('setup')} style={{
              flex: 1, padding: '10px', background: 'var(--primary)', color: 'white',
              border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}>
              New Test
            </button>
            <Link href="/review" style={{
              flex: 1, padding: '10px', background: 'var(--card-bg)', border: '1px solid var(--border)',
              borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', textAlign: 'center',
              color: 'var(--foreground)', textDecoration: 'none',
            }}>
              Review Queue
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!current) return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Preparing questions...</div>

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>

      {/* Teacher */}
      <div style={{
        background: 'var(--primary-light)', borderRadius: 10, padding: 12, marginBottom: 16,
        border: '1px solid var(--primary)', fontSize: 14, lineHeight: 1.5,
      }}>
        <span style={{ fontWeight: 700 }}>🍃 Teacher:</span>{' '}
        {teacherMessages[mode]?.[currentIdx % teacherMessages[mode].length] || 'Recite from memory.'}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700 }}>
          {getSurahName(current.surahId)} · Ayah {current.ayahNumber}
        </h1>
        <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{currentIdx + 1}/{questions.length}</span>
      </div>

      {/* Prompt display */}
      {revealedText ? (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 16, textAlign: 'center' }}>
          <div className="quran-text" style={{ fontSize: 26, direction: 'rtl', color: 'var(--secondary)' }}>
            {revealedText}
          </div>
          {difficulty === 'easy' && (
            <p style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 8 }}>Surah: {getSurahName(current.surahId)}</p>
          )}
        </div>
      ) : (
        <div style={{ background: '#fef2f2', borderRadius: 12, padding: 24, border: '1px solid #fecaca', marginBottom: 16, textAlign: 'center' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--danger)', marginBottom: 4 }}>🙈 Blind Test</div>
          <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>Recite {getSurahName(current.surahId)}, Ayah {current.ayahNumber} entirely from memory.</p>
        </div>
      )}

      {/* Input */}
      <textarea
        value={transcript}
        onChange={e => setTranscript(e.target.value)}
        placeholder="Type what you recited (or leave blank and use Transcribe)"
        rows={3}
        style={{
          width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)',
          fontSize: 14, background: 'var(--background)', color: 'var(--foreground)',
          marginBottom: 12, resize: 'vertical', fontFamily: 'var(--font-amiri), serif',
        }}
      />

      {/* Hints */}
      {!submitted && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {(['first-word', 'next-word', 'reveal-arabic'] as HintType[]).map(h => (
            <button key={h} onClick={() => handleHint(h)} style={{
              padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border)',
              background: 'var(--card-bg)', cursor: 'pointer', fontSize: 12,
            }}>
              💡 {hintLabel(h)}
            </button>
          ))}
        </div>
      )}

      {current.hintsUsed.length > 0 && (
        <p style={{ fontSize: 11, color: 'var(--warning)', marginBottom: 8 }}>
          Hints used: {current.hintsUsed.length} — reduces recall score by {current.hintsUsed.length * 15} points
        </p>
      )}

      {!submitted ? (
        <button onClick={handleSubmit} style={{
          width: '100%', padding: '10px', background: 'var(--primary)', color: 'white',
          border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', marginBottom: 16,
        }}>
          ✅ Submit Answer
        </button>
      ) : (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Result</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 12 }}>
            <div><span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Accuracy</span><br/><span style={{ fontWeight: 700, color: (current.accuracy ?? 0) >= 80 ? 'var(--success)' : 'var(--danger)' }}>{current.accuracy}%</span></div>
            <div><span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Recall</span><br/><span style={{ fontWeight: 700, color: (current.recallScore ?? 0) >= 60 ? 'var(--success)' : 'var(--danger)' }}>{current.recallScore}%</span></div>
            <div><span style={{ fontSize: 11, color: 'var(--text-dim)' }}>Consistency</span><br/><span style={{ fontWeight: 700 }}>{current.consistencyScore}%</span></div>
          </div>
          {current.passed ? (
            <p style={{ color: 'var(--success)', fontWeight: 600, fontSize: 14, marginBottom: 8 }}>✅ Passed</p>
          ) : (
            <p style={{ color: 'var(--danger)', fontWeight: 600, fontSize: 14, marginBottom: 8 }}>❌ Needs review</p>
          )}
          <button onClick={handleNext} style={{
            width: '100%', padding: '10px', background: 'var(--primary)', color: 'white',
            border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}>
            {currentIdx < questions.length - 1 ? 'Next Question →' : 'View Results'}
          </button>
        </div>
      )}

      <p style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'center' }}>
        Hints reduce recall score. Tests only use ayat you have memorised.
      </p>
    </div>
  )
}

function ResultBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ textAlign: 'center', padding: 12, background: `${color}10`, borderRadius: 8 }}>
      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{label}</div>
    </div>
  )
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
      <span>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 100, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${value}%`, background: value >= 80 ? 'var(--success)' : value >= 50 ? 'var(--warning)' : 'var(--danger)', borderRadius: 3 }} />
        </div>
        <span style={{ fontWeight: 700, width: 36, textAlign: 'right' }}>{value}%</span>
      </div>
    </div>
  )
}
