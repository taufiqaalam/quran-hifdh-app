'use client'

import { useState, useEffect, useRef } from 'react'
import { getLesson, updateLessonItem, updateLesson, todayDateString, saveLesson } from '@/lib/lesson/store'
import { generateDailyLesson } from '@/lib/lesson/generator'
import { getAyah, type Ayah } from '@/lib/quran-data'
import { saveAyahProgress, addSession } from '@/lib/store'
import type { DailyLesson, LessonStep, LessonItem } from '@/lib/lesson/types'
import { getStepLabel } from '@/lib/lesson/types'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Mic, Square, Trophy, XCircle } from 'lucide-react'

export default function GuidedSession() {
  const [lesson, setLesson] = useState<DailyLesson | null>(null)
  const [currentStep, setCurrentStep] = useState<LessonStep['key']>('warmup')
  const [currentItemIdx, setCurrentItemIdx] = useState(0)
  const [ayah, setAyah] = useState<Ayah | null>(null)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [recitedText, setRecitedText] = useState('')
  const [feedback, setFeedback] = useState<{ accuracy: number } | null>(null)
  const [error, setError] = useState('')
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [sessionComplete, setSessionComplete] = useState(false)
  const [startedAt] = useState(() => Date.now())
  const [sessionDuration, setSessionDuration] = useState(0)
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const storedLesson = getLesson(todayDateString())
      const baseLesson = !storedLesson || storedLesson.items.length === 0
        ? generateDailyLesson({ forceRegenerate: true })
        : storedLesson
      const updated = {
        ...baseLesson,
        status: 'in-progress' as const,
        startedAt: baseLesson.startedAt || new Date().toISOString(),
      }
      saveLesson(updated)
      setLesson(updated)
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const currentItems: LessonItem[] = lesson?.items.filter(i => i.type === currentStep || (currentStep === 'new' && i.type === 'new') || (currentStep === 'final-test' && i.type === 'final-test')) ?? []
  const currentItem = currentItems[currentItemIdx] || null
  const currentSurahId = currentItem?.surahId
  const currentAyahNumber = currentItem?.ayahNumber

  // Load current ayah text
  useEffect(() => {
    if (currentSurahId && currentAyahNumber) {
      getAyah(currentSurahId, currentAyahNumber).then(setAyah)
    }
  }, [currentSurahId, currentAyahNumber])

  // Find next step
  function findNextStep(fromKey: LessonStep['key']): LessonStep['key'] {
    const steps: LessonStep['key'][] = ['warmup', 'review', 'new', 'final-test', 'summary']
    const fromIdx = steps.indexOf(fromKey)
    for (let i = fromIdx + 1; i < steps.length; i++) {
      const hasItems = lesson?.items.some(it => it.type === steps[i]) ?? false
      if (hasItems || steps[i] === 'summary') return steps[i]
    }
    return 'summary'
  }

  async function startRecording() {
    setError('')
    setFeedback(null)
    setRecitedText('')
    setAudioBlob(null)
    setAudioUrl(null)
    chunks.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' })
      mediaRecorder.current = recorder
      recorder.ondataavailable = (e) => chunks.current.push(e.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'audio/webm' })
        setAudioBlob(blob)
        setAudioUrl(URL.createObjectURL(blob))
        stream.getTracks().forEach(t => t.stop())
      }
      recorder.start()
      setRecording(true)
    } catch {
      setError('Microphone access denied.')
    }
  }

  function stopRecording() {
    mediaRecorder.current?.stop()
    setRecording(false)
  }

  async function handleTranscribe() {
    if (!audioBlob) return
    setTranscribing(true)
    setError('')
    try {
      const formData = new FormData()
      formData.append('audio', audioBlob, 'recording.webm')
      const res = await fetch('/api/transcribe', { method: 'POST', body: formData })
      const data = await res.json()
      if (data.success) setRecitedText(data.text)
      else setError(data.error || 'Transcription failed.')
    } catch {
      setError('Could not reach the transcription service.')
    }
    setTranscribing(false)
  }

  async function handleVerify() {
    if (!recitedText || !ayah) return
    setVerifying(true)
    setError('')
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recitedText, correctText: ayah.textAr, ayahRef: `${currentItem?.surahId}:${currentItem?.ayahNumber}` }),
      })
      const data = await res.json()
      if (data.success) {
        setFeedback(data)
        // Save progress
        if (currentItem) {
          const accuracy = data.accuracy || 0
          saveAyahProgress({
            surahId: currentItem.surahId,
            ayahNumber: currentItem.ayahNumber,
            status: accuracy >= 80 ? 'memorised' : accuracy >= 50 ? 'reviewing' : 'learning',
            accuracy,
          })
          // Update lesson item
          updateLessonItem(todayDateString(), currentItem.surahId, currentItem.ayahNumber, {
            accuracy,
            attempts: (currentItem.attempts || 0) + 1,
            status: accuracy >= 80 ? 'completed' : accuracy >= 50 ? 'pending' : 'pending',
          })
        }
      } else {
        setError(data.error || 'Verification failed.')
      }
    } catch {
      setError('Could not reach the verification service.')
    }
    setVerifying(false)
  }

  function handleNext() {
    if (!lesson || !currentItem) return

    // Mark current as completed if not already
    updateLessonItem(todayDateString(), currentItem.surahId, currentItem.ayahNumber, {
      status: 'completed',
      completedAt: new Date().toISOString(),
    })

    // Reset recording state
    setFeedback(null)
    setRecitedText('')
    setAudioBlob(null)
    setAudioUrl(null)

    // Move to next item in current step
    if (currentItemIdx < currentItems.length - 1) {
      setCurrentItemIdx(i => i + 1)
    } else {
      // Move to next step
      const next = findNextStep(currentStep)
      if (next === 'summary') {
        finishSession()
      } else {
        setCurrentStep(next)
        setCurrentItemIdx(0)
      }
    }
  }

  function finishSession() {
    if (!lesson) return
    const completed = lesson.items.filter(i => i.status === 'completed').length
    const accuracies = lesson.items.filter(i => i.accuracy !== null).map(i => i.accuracy!)
    const avgAcc = accuracies.length > 0 ? Math.round(accuracies.reduce((s, a) => s + a, 0) / accuracies.length) : 0
    const duration = Math.max(1, Math.round((Date.now() - startedAt) / 60000))

    addSession({
      date: new Date().toISOString(),
      durationMinutes: duration,
      ayatReviewed: completed,
      avgAccuracy: avgAcc,
    })

    updateLesson(todayDateString(), {
      status: 'completed',
      completedAt: new Date().toISOString(),
      averageAccuracy: avgAcc,
    })

    setSessionDuration(duration)
    setSessionComplete(true)
    setLesson(l => l ? { ...l, status: 'completed', averageAccuracy: avgAcc } : null)
  }

  if (!lesson) {
    return <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Preparing your lesson...</div>
  }

  if (sessionComplete) {
    const completed = lesson.items.filter(i => i.status === 'completed').length
    const accuracies = lesson.items.filter(i => i.accuracy !== null).map(i => i.accuracy!)
    const avgAcc = accuracies.length > 0 ? Math.round(accuracies.reduce((s, a) => s + a, 0) / accuracies.length) : 0

    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <Trophy size={46} color="var(--accent)" style={{ marginBottom: 16 }} aria-hidden="true" />
        <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Lesson Complete!</h1>
        <p style={{ color: 'var(--text-dim)', fontSize: 14, marginBottom: 20 }}>
          You completed {completed} of {lesson.items.length} items in {sessionDuration} minutes.
        </p>
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', maxWidth: 400, margin: '0 auto 20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div><div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Items Done</div><div style={{ fontSize: 20, fontWeight: 800 }}>{completed}</div></div>
            <div><div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Duration</div><div style={{ fontSize: 20, fontWeight: 800 }}>{sessionDuration} min</div></div>
            <div><div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Avg Accuracy</div><div style={{ fontSize: 20, fontWeight: 800, color: avgAcc >= 80 ? 'var(--success)' : avgAcc >= 50 ? 'var(--warning)' : 'var(--danger)' }}>{avgAcc}%</div></div>
            <div><div style={{ fontSize: 11, color: 'var(--text-dim)' }}>Tomorrow</div><div style={{ fontSize: 20, fontWeight: 800, color: 'var(--primary)' }}>Review + New</div></div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <Link href="/" style={{ background: 'var(--primary)', color: 'white', padding: '10px 24px', borderRadius: 8, textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>Back to Dashboard</Link>
          <Link href="/recite" style={{ background: 'var(--card-bg)', color: 'var(--foreground)', padding: '10px 24px', borderRadius: 8, border: '1px solid var(--border)', textDecoration: 'none', fontSize: 14 }}>Free Recite</Link>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Back to Dashboard</Link>

      {/* Step indicator */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20, overflow: 'auto' }}>
        {(['warmup', 'review', 'new', 'final-test', 'summary'] as const).map((step) => {
          const hasItems = lesson.items.some(i => i.type === step)
          const isActive = step === currentStep && !sessionComplete
          return (
            <div key={step} style={{
              padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
              background: isActive ? 'var(--primary)' : step === 'summary' ? 'var(--card-bg)' : hasItems ? 'var(--primary-light)' : 'var(--card-bg)',
              color: isActive ? 'white' : step === 'summary' ? 'var(--foreground)' : hasItems ? 'var(--primary)' : 'var(--text-dim)',
              border: step === currentStep ? 'none' : '1px solid var(--border)',
            }}>
              {getStepLabel(step)}
            </div>
          )
        })}
      </div>

      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>{getStepLabel(currentStep)}</h1>
      <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 16 }}>
        {currentItem
          ? `Surah ${currentItem.surahId}, Ayah ${currentItem.ayahNumber} (${currentItemIdx + 1} of ${currentItems.length})`
          : 'All items completed in this step.'}
      </p>

      {/* Ayah text */}
      {ayah && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 20, textAlign: 'center' }}>
          <div className="quran-text" style={{ fontSize: 28, marginBottom: 8, direction: 'rtl' }}>{ayah.textIndopak}</div>
          <div style={{ fontSize: 14, color: 'var(--text-dim)' }}>{ayah.textEn}</div>
        </div>
      )}

      {/* Recorder */}
      <div className="guided-recorder">
        <span className="guided-recorder-label">Guided recitation</span>
        <button
          className={`guided-mic-button ${recording ? 'is-recording' : ''}`}
          onClick={recording ? stopRecording : startRecording}
          aria-label={recording ? 'Stop recording' : 'Start recording'}
        >
          {recording ? (
            <Square aria-hidden="true" />
          ) : (
            <Mic aria-hidden="true" />
          )}
        </button>
        <strong>{recording ? 'Recording now' : 'Recite this āyah'}</strong>
        <p>
          {recording ? 'Tap once more when you are finished.' : 'Begin when you feel ready.'}
        </p>
      </div>

      {/* Playback */}
      {audioUrl && !recitedText && (
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <audio src={audioUrl} controls style={{ width: '100%', maxWidth: 400, height: 36 }} />
        </div>
      )}

      {/* Transcribe */}
      {audioBlob && !recitedText && (
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <button className="guided-primary-action" onClick={handleTranscribe} disabled={transcribing}>
            {transcribing ? 'Creating transcript…' : 'Transcribe recitation'}
          </button>
        </div>
      )}

      {/* Recited text */}
      {recitedText && (
        <div style={{ background: 'var(--accent-soft)', borderRadius: 12, padding: 16, border: '1px solid var(--border)', marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: 'var(--success)', fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={14} aria-hidden="true" /> You recited:
          </div>
          <div className="quran-text" style={{ fontSize: 20, direction: 'rtl', textAlign: 'right' }}>{recitedText}</div>
        </div>
      )}

      {/* Verify */}
      {recitedText && !feedback && (
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <button className="guided-primary-action guided-gold-action" onClick={handleVerify} disabled={verifying}>
            {verifying ? 'Comparing words…' : 'Check textual accuracy'}
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 10, color: '#dc2626', fontSize: 13, marginBottom: 12 }}>
          <XCircle size={15} aria-hidden="true" /> {error}
        </div>
      )}

      {/* Feedback + Next */}
      {feedback && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 16 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
            Accuracy: <span style={{ color: feedback.accuracy >= 80 ? 'var(--success)' : feedback.accuracy >= 50 ? 'var(--warning)' : 'var(--danger)' }}>{feedback.accuracy}%</span>
          </div>
          <div style={{ height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden', marginBottom: 12 }}>
            <div style={{ height: '100%', width: `${feedback.accuracy}%`, background: feedback.accuracy >= 80 ? 'var(--accent)' : feedback.accuracy >= 50 ? 'var(--warning)' : 'var(--danger)', borderRadius: 4, transition: 'width 0.5s' }} />
          </div>
          <p style={{ fontSize: 13, color: feedback.accuracy >= 80 ? 'var(--success)' : 'var(--text-dim)', marginBottom: 12 }}>
            {feedback.accuracy >= 90 ? 'Excellent! Moving on.' : feedback.accuracy >= 80 ? 'Good. One more try recommended.' : feedback.accuracy >= 70 ? 'Nearly there. Try again.' : 'Let us try this ayah again.'}
          </p>
          <button onClick={handleNext} style={{
            background: 'var(--primary)', color: 'white', padding: '8px 24px',
            borderRadius: 6, border: 'none', fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}>
            <ArrowRight size={16} aria-hidden="true" />
            {currentItemIdx < currentItems.length - 1 ? 'Next Ayah' : `${findNextStep(currentStep) !== 'summary' ? `Go to ${getStepLabel(findNextStep(currentStep))}` : 'Finish Lesson'}`}
          </button>
        </div>
      )}
    </div>
  )
}
