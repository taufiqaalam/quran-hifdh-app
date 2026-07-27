'use client'

import { Suspense, useEffect, useState, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { getAyah, getAllSurahs, type SurahMeta, type Ayah } from '@/lib/quran-data'
import { saveAyahProgress, addSession } from '@/lib/store'
import VirtualTeacher from '@/components/teacher/VirtualTeacher'
import type { TeacherState } from '@/lib/teacher/types'
import Link from 'next/link'

interface Feedback {
  accuracy: number
  correctWords: string[]
  wrongWords: string[]
  skippedWords: string[]
  suggestions: string[]
  overallTip: string
}

function ReciteContent() {
  const searchParams = useSearchParams()
  const [selectedSurah, setSelectedSurah] = useState(searchParams.get('surah') || '78')
  const [selectedAyah, setSelectedAyah] = useState(searchParams.get('ayah') || '1')
  const [ayahTo, setAyahTo] = useState(searchParams.get('ayah') || '1')
  const [surahs, setSurahs] = useState<SurahMeta[]>([])
  const [ayah, setAyah] = useState<Ayah | null>(null)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [recitedText, setRecitedText] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [error, setError] = useState('')
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState(0)
  const [highlightedWords, setHighlightedWords] = useState<{ word: string; correct: boolean }[]>([])
  const [sessionAyatCount, setSessionAyatCount] = useState(0)
  const [sessionStart] = useState(Date.now())
  const [sessionComplete, setSessionComplete] = useState(false)
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const audioContext = useRef<AudioContext | null>(null)
  const analyserNode = useRef<AnalyserNode | null>(null)
  const animationFrame = useRef<number>(0)

  useEffect(() => {
    getAllSurahs().then(setSurahs)
  }, [])

  useEffect(() => {
    getAyah(parseInt(selectedSurah), parseInt(selectedAyah)).then(setAyah)
  }, [selectedSurah, selectedAyah])

  const ayahCount = (surahs.find(s => s.id === parseInt(selectedSurah))?.ayahCount) || 0

  // Derive teacher state
  const teacherState: TeacherState = sessionComplete
    ? 'session_complete'
    : verifying || transcribing
    ? 'processing'
    : recording
    ? 'listening'
    : feedback && feedback.accuracy >= 80
    ? 'correct'
    : feedback && feedback.accuracy >= 50
    ? 'minor_mistakes'
    : feedback
    ? 'needs_practice'
    : 'ready_to_begin'

  // Audio level meter
  const updateLevel = useCallback(() => {
    if (!analyserNode.current) return
    const data = new Uint8Array(analyserNode.current.frequencyBinCount)
    analyserNode.current.getByteTimeDomainData(data)
    let sum = 0
    for (let i = 0; i < data.length; i++) {
      const value = (data[i] - 128) / 128
      sum += value * value
    }
    const rms = Math.sqrt(sum / data.length)
    setAudioLevel(Math.min(rms * 3, 1))
    animationFrame.current = requestAnimationFrame(updateLevel)
  }, [])

  async function startRecording() {
    setError('')
    setFeedback(null)
    setRecitedText('')
    setAudioBlob(null)
    setAudioUrl(null)
    setHighlightedWords([])
    setAudioLevel(0)
    chunks.current = []

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      
      // Set up audio analyser for waveform
      audioContext.current = new AudioContext()
      const source = audioContext.current.createMediaStreamSource(stream)
      analyserNode.current = audioContext.current.createAnalyser()
      analyserNode.current.fftSize = 256
      source.connect(analyserNode.current)
      updateLevel()

      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' })
      mediaRecorder.current = recorder

      recorder.ondataavailable = (e) => chunks.current.push(e.data)
      recorder.onstop = () => {
        const blob = new Blob(chunks.current, { type: 'audio/webm' })
        setAudioBlob(blob)
        setAudioUrl(URL.createObjectURL(blob))
        stream.getTracks().forEach(t => t.stop())
        audioContext.current?.close()
        cancelAnimationFrame(animationFrame.current)
        setAudioLevel(0)
      }

      recorder.start()
      setRecording(true)
    } catch (e) {
      setError('Microphone access denied. Allow microphone permission and try again.')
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

      if (data.success) {
        setRecitedText(data.text)
      } else {
        setError(data.error || 'Transcription failed.')
      }
    } catch (e) {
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
        body: JSON.stringify({
          recitedText,
          correctText: ayah.textAr,
          ayahRef: `${surahs.find(s => s.id === parseInt(selectedSurah))?.nameAr || ''} (${selectedSurah}:${selectedAyah})`,
        }),
      })
      const data = await res.json()

      if (data.success) {
        setFeedback(data)
        setHighlightedWords(buildHighlight(recitedText, ayah.textAr, data))
        
        saveAyahProgress({
          surahId: parseInt(selectedSurah),
          ayahNumber: parseInt(selectedAyah),
          status: data.accuracy >= 80 ? 'memorised' : data.accuracy >= 50 ? 'reviewing' : 'learning',
          accuracy: data.accuracy,
        })
      } else {
        setError(data.error || 'Verification failed.')
      }
    } catch (e) {
      setError('Could not reach the verification service.')
    }
    setVerifying(false)
  }

  return (
    <div>
      <Link href={`/surah/${selectedSurah}`} style={{ color: '#059669', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>
        ← Back to Surah
      </Link>

      <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 20 }}>🎤 Recite & Verify</h1>

      <VirtualTeacher
        state={teacherState}
        noAnimation={recording}
        contextOverride={{
          streak: 0,
          lastSurahId: parseInt(selectedSurah),
          lastAyahNumber: parseInt(selectedAyah),
          lastAccuracy: feedback?.accuracy ?? null,
          ayatCompletedToday: sessionAyatCount,
          weakAyahCount: 0,
        }}
      />

      {/* Selectors */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <select value={selectedSurah} onChange={e => { setSelectedSurah(e.target.value); setFeedback(null); setRecitedText(''); setHighlightedWords([]) }}
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 14, background: 'white' }}>
          {surahs.map(s => (
            <option key={s.id} value={s.id}>{s.id}. {s.nameEn}</option>
          ))}
        </select>
        <select value={selectedAyah} onChange={e => { setSelectedAyah(e.target.value); setFeedback(null); setRecitedText(''); setHighlightedWords([]) }}
          style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 14, background: 'white' }}>
          {Array.from({ length: ayahCount || 1 }, (_, i) => (
            <option key={i + 1} value={i + 1}>Ayah {i + 1}</option>
          ))}
        </select>
      </div>

      {/* Correct Ayah Display */}
      {ayah && (
        <div style={{ background: 'white', borderRadius: 12, padding: 24, border: '1px solid #e5e7eb', marginBottom: 20, textAlign: 'center' }}>
          <div className="quran-text" style={{ fontSize: 28, marginBottom: 8, direction: 'rtl' }}>
            {highlightedWords.length > 0 ? renderHighlightedText(ayah.textAr, highlightedWords) : ayah.textAr}
          </div>
          <div style={{ fontSize: 14, color: '#6b7280' }}>{ayah.textEn}</div>
        </div>
      )}

      {/* Audio Waveform */}
      {recording && (
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 3, height: 40 }}>
            {Array.from({ length: 40 }).map((_, i) => (
              <div key={i} style={{
                width: 4,
                height: Math.max(4, audioLevel * 40 * (0.5 + Math.sin(i * 0.5 + Date.now() * 0.005) * 0.5)),
                background: audioLevel > 0.3 ? '#22c55e' : audioLevel > 0.1 ? '#eab308' : '#ef4444',
                borderRadius: 2,
                transition: 'height 0.05s',
              }} />
            ))}
          </div>
          <p style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>🔴 Recording — speak clearly</p>
        </div>
      )}

      {/* Recorder */}
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <button onClick={recording ? stopRecording : startRecording} style={{
          width: 80, height: 80, borderRadius: '50%', border: '3px solid',
          borderColor: recording ? '#ef4444' : '#059669',
          background: recording ? '#fef2f2' : '#d1fae5',
          fontSize: 32, cursor: 'pointer', transition: 'all 0.2s'
        }}>
          {recording ? '⏹' : '🎤'}
        </button>
        <p style={{ fontSize: 13, color: '#6b7280', marginTop: 8 }}>
          {recording ? 'Tap to stop' : 'Tap to start recording'}
        </p>
      </div>

      {/* Playback */}
      {audioUrl && !recitedText && (
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <audio src={audioUrl} controls style={{ width: '100%', maxWidth: 400, height: 40 }} />
        </div>
      )}

      {/* Transcribe Button */}
      {audioBlob && !recitedText && (
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <button onClick={handleTranscribe} disabled={transcribing} style={{
            background: '#059669', color: 'white', padding: '12px 32px',
            borderRadius: 8, border: 'none', fontSize: 16, fontWeight: 600, cursor: 'pointer', opacity: transcribing ? 0.6 : 1
          }}>
            {transcribing ? '⏳ Transcribing...' : '📝 Transcribe Recitation'}
          </button>
        </div>
      )}

      {/* Recited Text */}
      {recitedText && (
        <div style={{ background: '#f0fdf4', borderRadius: 12, padding: 20, border: '1px solid #bbf7d0', marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: '#16a34a', marginBottom: 4, fontWeight: 600 }}>✅ You recited:</div>
          <div className="quran-text" style={{ fontSize: 22, direction: 'rtl', textAlign: 'right' }}>{recitedText}</div>
        </div>
      )}

      {/* Verify Button */}
      {recitedText && !feedback && (
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <button onClick={handleVerify} disabled={verifying} style={{
            background: '#1e3a5f', color: 'white', padding: '12px 32px',
            borderRadius: 8, border: 'none', fontSize: 16, fontWeight: 600, cursor: 'pointer', opacity: verifying ? 0.6 : 1
          }}>
            {verifying ? '⏳ Analysing...' : '🤖 Check Accuracy'}
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 12, color: '#dc2626', fontSize: 13, marginBottom: 16 }}>
          ❌ {error}
        </div>
      )}

      {/* Feedback */}
      {feedback && (
        <div style={{ background: 'white', borderRadius: 12, padding: 24, border: '1px solid #e5e7eb', marginBottom: 20 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>📊 Accuracy: {feedback.accuracy}%</h3>

          <div style={{ height: 14, background: '#e5e7eb', borderRadius: 7, overflow: 'hidden', marginBottom: 16 }}>
            <div style={{
              height: '100%', width: `${feedback.accuracy}%`, borderRadius: 7, transition: 'width 0.5s',
              background: feedback.accuracy >= 80 ? '#22c55e' : feedback.accuracy >= 50 ? '#eab308' : '#ef4444'
            }} />
          </div>

          {feedback.overallTip && (
            <div style={{ background: '#d1fae5', borderRadius: 8, padding: 12, marginBottom: 16 }}>
              <strong>💡 Tip:</strong> {feedback.overallTip}
            </div>
          )}

          {feedback.suggestions.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <strong style={{ fontSize: 14 }}>Suggestions:</strong>
              <ul style={{ fontSize: 13, color: '#6b7280', marginTop: 4, paddingLeft: 20 }}>
                {feedback.suggestions.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          )}

          {feedback.wrongWords.length > 0 && (
            <div style={{ marginBottom: 12, background: '#fef2f2', borderRadius: 8, padding: 12 }}>
              <strong style={{ fontSize: 14, color: '#ef4444' }}>❌ Words to fix ({feedback.wrongWords.length}):</strong>
              <div style={{ fontSize: 13, marginTop: 4 }}>{feedback.wrongWords.map((w, i) => (
                <span key={i} style={{ display: 'inline-block', background: '#fecaca', color: '#dc2626', padding: '2px 8px', borderRadius: 4, margin: 2 }}>{w}</span>
              ))}</div>
            </div>
          )}

          {feedback.correctWords.length > 0 && (
            <div style={{ marginBottom: 12, background: '#f0fdf4', borderRadius: 8, padding: 12 }}>
              <strong style={{ fontSize: 14, color: '#16a34a' }}>✅ Correct words ({feedback.correctWords.length}):</strong>
              <div style={{ fontSize: 13, marginTop: 4 }}>{feedback.correctWords.map((w, i) => (
                <span key={i} style={{ display: 'inline-block', background: '#bbf7d0', color: '#16a34a', padding: '2px 8px', borderRadius: 4, margin: 2 }}>{w}</span>
              ))}</div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
            <button onClick={() => { setFeedback(null); setRecitedText(''); setAudioBlob(null); setAudioUrl(null); setHighlightedWords([]) }} style={{
              background: '#059669', color: 'white', padding: '8px 20px',
              borderRadius: 6, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer'
            }}>
              🔄 Try Again
            </button>
            <button onClick={() => {
              setAyahTo(selectedAyah)
              const next = parseInt(selectedAyah) + 1
              const count = sessionAyatCount + 1
              setSessionAyatCount(count)
              if (next > parseInt(ayahTo)) {
                // Session complete
                setSessionComplete(true)
                const duration = Math.round((Date.now() - sessionStart) / 60000)
                addSession({
                  date: new Date().toISOString(),
                  durationMinutes: duration,
                  ayatReviewed: count,
                  avgAccuracy: feedback?.accuracy || 0,
                })
              } else {
                setSelectedAyah(next.toString())
              }
              setFeedback(null); setRecitedText(''); setAudioBlob(null); setAudioUrl(null); setHighlightedWords([])
            }} style={{
              background: '#1e3a5f', color: 'white', padding: '8px 20px',
              borderRadius: 6, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer'
            }}>
              ➡️ Next Ayah
            </button>
          </div>
        </div>
      )}

      {/* Session Complete */}
      {sessionComplete && (
        <div style={{ background: 'var(--primary)', borderRadius: 12, padding: 20, color: 'white', textAlign: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>🎉 Session Complete!</h3>
          <p style={{ opacity: 0.9, fontSize: 14 }}>
            Reviewed {sessionAyatCount} ayat in {Math.max(1, Math.round((Date.now() - sessionStart) / 60000))} min
          </p>
          <button onClick={() => { setSessionComplete(false); setSessionAyatCount(0) }} style={{
            background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none',
            padding: '8px 20px', borderRadius: 6, marginTop: 10, cursor: 'pointer', fontSize: 13, fontWeight: 600
          }}>
            🔄 Start New Session
          </button>
        </div>
      )}

      {/* Instructions */}
      {!recitedText && !audioBlob && !recording && (
        <div style={{ background: '#f3f4f6', borderRadius: 12, padding: 20, fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>
          <strong>How it works:</strong><br />
          1. Select a surah and ayah above<br />
          2. Tap 🎤 and recite — watch the waveform<br />
          3. Preview your recording with ▶️ playback<br />
          4. Tap "Transcribe" → "Check Accuracy"<br />
          5. See which words you got ✅ right / ❌ wrong
        </div>
      )}
    </div>
  )
}

// Build word-by-word highlights from the feedback
function buildHighlight(recited: string, correct: string, feedback: Feedback): { word: string; correct: boolean }[] {
  const correctWords = feedback.correctWords || []
  const wrongWords = feedback.wrongWords || []
  const correctText = correct
  
  // Split into words (handle Arabic properly)
  const words = correctText.split(/\s+/).filter(Boolean)
  
  return words.map(w => ({
    word: w,
    correct: correctWords.includes(w),
  }))
}

// Render Arabic text with colour-coded words
function renderHighlightedText(text: string, highlights: { word: string; correct: boolean }[]) {
  const parts = text.split(/\s+/).filter(Boolean)
  
  return (
    <div style={{ direction: 'rtl' }}>
      {parts.map((word, i) => {
        const hl = highlights.find(h => h.word === word)
        const color = hl ? (hl.correct ? '#16a34a' : '#dc2626') : '#1a1a2e'
        return (
          <span key={i} style={{
            color,
            background: hl ? (hl.correct ? '#f0fdf4' : '#fef2f2') : 'transparent',
            padding: hl ? '2px 4px' : '0',
            borderRadius: 4,
            margin: '0 2px',
            transition: 'all 0.3s',
            fontSize: 28,
          }}>
            {word}{' '}
          </span>
        )
      })}
    </div>
  )
}

export default function RecitePage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>Loading...</div>}>
      <ReciteContent />
    </Suspense>
  )
}
