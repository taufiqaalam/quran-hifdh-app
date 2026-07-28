'use client'

import { Suspense, useEffect, useState, useRef, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  getAllSurahs,
  getComparisonText,
  getSurah,
  QURAN_SOURCES,
  type SurahMeta,
  type Ayah,
} from '@/lib/quran-data'
import type { ExpectedWordResult, PassageResult } from '@/lib/recitation/compare'
import {
  getRecordingFileName,
  getRecordingOptions,
  MIN_RECORDING_BYTES,
} from '@/lib/recitation/recording'
import { saveAyahProgress, addSession } from '@/lib/store'
import { recordReview } from '@/lib/review/store'
import { trackEvent } from '@/lib/analytics/events'
import VirtualTeacher from '@/components/teacher/VirtualTeacher'
import QuranAudioPlayer from '@/components/quran/QuranAudioPlayer'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Mic,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react'
import type { TeacherState } from '@/lib/teacher/types'
import Link from 'next/link'
import styles from './recite.module.css'

interface Feedback {
  accuracy: number
  correctWords: string[]
  wrongWords: string[]
  skippedWords: string[]
  mismatches?: {
    type: 'omitted' | 'substituted' | 'inserted'
    expected: string | null
    heard: string | null
    ayahNumber: number | null
  }[]
  mismatchCount?: number
  affectedAyat?: number[]
  wordResults?: ExpectedWordResult[]
  passageResults?: PassageResult[]
  suggestions: string[]
  overallTip: string
}

type SelectionMode = 'single' | 'range' | 'surah'

function ReciteContent() {
  const searchParams = useSearchParams()
  const initialAyah = searchParams.get('ayah') || '1'
  const initialEnd = searchParams.get('to') || initialAyah
  const [selectedSurah, setSelectedSurah] = useState(searchParams.get('surah') || '78')
  const [selectedAyah, setSelectedAyah] = useState(initialAyah)
  const [ayahTo, setAyahTo] = useState(initialEnd)
  const [selectionMode, setSelectionMode] = useState<SelectionMode>(
    searchParams.get('mode') === 'surah'
      ? 'surah'
      : parseInt(initialEnd) > parseInt(initialAyah)
        ? 'range'
        : 'single',
  )
  const [surahs, setSurahs] = useState<SurahMeta[]>([])
  const [selectedAyat, setSelectedAyat] = useState<Ayah[]>([])
  const [selectionLoading, setSelectionLoading] = useState(true)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [recitedText, setRecitedText] = useState('')
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [error, setError] = useState('')
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [audioLevel, setAudioLevel] = useState(0)
  const [highlightedWords, setHighlightedWords] = useState<ExpectedWordResult[]>([])
  const [sessionAyatCount, setSessionAyatCount] = useState(0)
  const [sessionStart] = useState(() => Date.now())
  const [sessionDuration, setSessionDuration] = useState(0)
  const [sessionComplete, setSessionComplete] = useState(false)
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const audioContext = useRef<AudioContext | null>(null)
  const analyserNode = useRef<AnalyserNode | null>(null)
  const animationFrame = useRef<number>(0)
  const feedbackRef = useRef<HTMLElement | null>(null)

  function stopAudioAnalysis() {
    analyserNode.current?.disconnect()
    analyserNode.current = null
    cancelAnimationFrame(animationFrame.current)
    animationFrame.current = 0
    setAudioLevel(0)
    if (audioContext.current) {
      void audioContext.current.close().catch(() => undefined)
      audioContext.current = null
    }
  }

  useEffect(() => {
    getAllSurahs().then(setSurahs)
  }, [])

  const ayahCount = (surahs.find(s => s.id === parseInt(selectedSurah))?.ayahCount) || 0
  const selectedSurahMeta = surahs.find(s => s.id === parseInt(selectedSurah))
  const rangeStart = selectionMode === 'surah' ? 1 : parseInt(selectedAyah)
  const rangeEnd = selectionMode === 'single'
    ? rangeStart
    : selectionMode === 'surah'
      ? ayahCount
      : Math.max(rangeStart, parseInt(ayahTo))
  const correctText = selectedAyat.map(getComparisonText).join(' ')
  const selectionLabel = selectionMode === 'surah'
    ? `Whole Surah · ${ayahCount} ayat`
    : rangeStart === rangeEnd
      ? `Ayah ${rangeStart}`
      : `Ayat ${rangeStart}–${rangeEnd}`
  const processing = transcribing || verifying
  const attemptLocked = recording || processing

  useEffect(() => {
    if (ayahCount === 0) return

    let cancelled = false
    getSurah(parseInt(selectedSurah)).then(surah => {
      if (cancelled) return
      setSelectedAyat(
        surah?.ayat.filter(item =>
          item.ayahNumber >= rangeStart && item.ayahNumber <= rangeEnd,
        ) ?? [],
      )
      setSelectionLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [ayahCount, rangeEnd, rangeStart, selectedSurah])

  useEffect(() => {
    if (!feedback) return
    const frame = requestAnimationFrame(() => {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [feedback])

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  useEffect(() => {
    const base = {
      actionLabel: 'Go to the microphone',
      actionHref: '/recite#recording-studio-heading',
      collapsedHint: 'I’ll guide your recitation',
    }

    const detail = recording
      ? {
          ...base,
          label: 'I am listening',
          message: 'Take your time and recite naturally. When you are finished, tap the microphone once more and I will help with the result.',
          collapsedHint: 'I’m listening—take your time',
        }
      : processing
        ? {
            ...base,
            label: 'I am checking',
            message: transcribing
              ? 'I am listening back and preparing the Arabic transcript now.'
              : 'The transcript is ready. I am comparing the words and preparing one clear next step for you.',
            collapsedHint: 'I’m preparing your result',
            open: true,
          }
        : feedback
          ? {
              label: getResultTitle(feedback.accuracy),
              message: getNoorReaction(feedback),
              actionLabel: 'See your result',
              actionHref: '/recite#accuracy-result-heading',
              collapsedHint: `${feedback.accuracy}% · ${getResultTitle(feedback.accuracy)}`,
              open: true,
            }
          : {
              ...base,
              label: 'Ready when you are',
              message: 'Read the selected passage once, listen if helpful, then use the microphone. Your result will appear automatically when you stop.',
            }

    window.dispatchEvent(new CustomEvent('quran-noor-guidance', { detail }))
  }, [feedback, processing, recording, transcribing])

  function clearAttempt() {
    setFeedback(null)
    setRecitedText('')
    setAudioBlob(null)
    setAudioUrl(null)
    setHighlightedWords([])
    setError('')
  }

  function completeSelection(reviewedCount: number) {
    const nextCount = sessionAyatCount + reviewedCount
    const duration = Math.max(1, Math.round((Date.now() - sessionStart) / 60000))
    setSessionAyatCount(nextCount)
    setSessionDuration(duration)
    setSessionComplete(true)
    addSession({
      date: new Date().toISOString(),
      durationMinutes: duration,
      ayatReviewed: nextCount,
      avgAccuracy: feedback?.accuracy || 0,
    })
    clearAttempt()
  }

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
  const updateLevel = useCallback(function tick() {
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
    animationFrame.current = requestAnimationFrame(tick)
  }, [])

  async function startRecording() {
    if (selectionLoading || selectedAyat.length === 0) {
      setError('Please wait for the selected Qur’an passage to finish loading.')
      return
    }

    setError('')
    setFeedback(null)
    trackEvent('recording_started', { route: '/recite' })
    setRecitedText('')
    setAudioBlob(null)
    setAudioUrl(null)
    setHighlightedWords([])
    setAudioLevel(0)
    chunks.current = []

    let stream: MediaStream | null = null

    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        throw new Error('This browser does not support microphone recording.')
      }

      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })
      
      // The visual meter is optional. Recording must still work if Web Audio is
      // unavailable or blocked by the browser.
      if (typeof AudioContext !== 'undefined') {
        try {
          audioContext.current = new AudioContext()
          const source = audioContext.current.createMediaStreamSource(stream)
          analyserNode.current = audioContext.current.createAnalyser()
          analyserNode.current.fftSize = 256
          source.connect(analyserNode.current)
          updateLevel()
        } catch {
          stopAudioAnalysis()
        }
      }

      const recorder = new MediaRecorder(stream, getRecordingOptions())
      mediaRecorder.current = recorder

      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.current.push(event.data)
      }
      recorder.onerror = () => {
        stream?.getTracks().forEach(track => track.stop())
        stopAudioAnalysis()
        setRecording(false)
        setError('Recording stopped unexpectedly. Please try again.')
      }
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || chunks.current[0]?.type || 'audio/webm'
        const blob = new Blob(chunks.current, { type: mimeType })
        setAudioBlob(blob)
        setAudioUrl(URL.createObjectURL(blob))
        stream?.getTracks().forEach(track => track.stop())
        stopAudioAnalysis()
        trackEvent('recording_completed', { route: '/recite' })

        if (blob.size < MIN_RECORDING_BYTES) {
          setError('The recording was too short to check. Recite the selected passage and try again.')
          return
        }

        void processRecording(blob, getRecordingFileName(mimeType))
      }

      recorder.start(250)
      setRecording(true)
    } catch (recordingError) {
      stream?.getTracks().forEach(track => track.stop())
      stopAudioAnalysis()
      const message = recordingError instanceof Error ? recordingError.message : ''
      setError(
        message.includes('support')
          ? message
          : 'Microphone access was unavailable. Allow microphone permission and try again.',
      )
    }
  }

  function stopRecording() {
    mediaRecorder.current?.stop()
    setRecording(false)
  }

  async function processRecording(blob: Blob, fileName = getRecordingFileName(blob.type)) {
    setTranscribing(true)
    setVerifying(false)
    setError('')

    try {
      const formData = new FormData()
      formData.append('audio', blob, fileName)
      formData.append('surahNumber', selectedSurah)
      formData.append('fromAyah', String(rangeStart))
      formData.append('toAyah', String(rangeEnd))
      const res = await fetch('/api/transcribe', { method: 'POST', body: formData })
      const data = await res.json()

      if (!data.success || !data.text) {
        setError(data.error || 'Transcription failed.')
        trackEvent('transcription_failed', { route: '/recite', errorCode: data.error })
        return
      }

      const transcript = data.text as string
      setRecitedText(transcript)
      trackEvent('transcription_succeeded', { route: '/recite' })

      setTranscribing(false)
      setVerifying(true)
      await verifyTranscript(transcript)
    } catch {
      setError('Could not reach the transcription service.')
    } finally {
      setTranscribing(false)
      setVerifying(false)
    }
  }

  async function verifyTranscript(transcript: string) {
    if (!transcript || selectedAyat.length === 0) {
      setError('The selected Qur’an passage could not be prepared for comparison.')
      return
    }
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recitedText: transcript,
          correctText,
          ayahRef: `${selectedSurahMeta?.nameAr || ''} (${selectedSurah}:${rangeStart}-${rangeEnd})`,
          passages: selectedAyat.map(item => ({
            ayahNumber: item.ayahNumber,
            text: getComparisonText(item),
          })),
        }),
      })
      const data = await res.json()

      if (data.success) {
        setFeedback(data)
        setHighlightedWords(data.wordResults ?? [])
        trackEvent('accuracy_checked', { route: '/recite', accuracyBucket: data.accuracy >= 80 ? '90-100' : data.accuracy >= 50 ? '50-79' : '0-49' })
        
        selectedAyat.forEach(item => {
          const ayahAccuracy = data.passageResults?.find(
            (result: PassageResult) => result.ayahNumber === item.ayahNumber,
          )?.accuracy ?? data.accuracy
          saveAyahProgress({
            surahId: parseInt(selectedSurah),
            ayahNumber: item.ayahNumber,
            status: ayahAccuracy >= 80 ? 'memorised' : ayahAccuracy >= 50 ? 'reviewing' : 'learning',
            accuracy: ayahAccuracy,
          })

          recordReview(
            parseInt(selectedSurah),
            item.ayahNumber,
            ayahAccuracy || 0,
            1,
            false,
          )
        })
      } else {
        setError(data.error || 'Verification failed.')
      }
    } catch {
      setError('Could not reach the verification service.')
    }
  }

  return (
    <div className={styles.recitePage}>
      <Link href={`/surah/${selectedSurah}`} className={styles.backLink}>
        ← Back to Surah
      </Link>

      <header className={styles.pageHeading}>
        <p>Guided recitation</p>
        <h1>Recite and check your recall</h1>
        <span>Select one āyah, a range, or the complete sūrah.</span>
      </header>

      <VirtualTeacher
        variant="studio"
        className={styles.noorGuide}
        state={teacherState}
        noAnimation={recording}
        contextOverride={{
          streak: 0,
          lastSurahId: parseInt(selectedSurah),
          lastAyahNumber: rangeStart,
          lastAccuracy: feedback?.accuracy ?? null,
          ayatCompletedToday: sessionAyatCount,
          weakAyahCount: 0,
        }}
      />

      <section className={styles.selectionCard} aria-labelledby="selection-heading">
        <div className={styles.selectionHeading}>
          <div>
            <span>Step 1</span>
            <h2 id="selection-heading">Choose what you will recite</h2>
          </div>
          <strong>{selectionLabel}</strong>
        </div>

        <div className={styles.modePicker} role="group" aria-label="Recitation selection mode">
          {([
            ['single', 'Single āyah'],
            ['range', 'Ayah range'],
            ['surah', 'Whole sūrah'],
          ] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              className={selectionMode === mode ? styles.activeMode : ''}
              disabled={attemptLocked}
              onClick={() => {
                setSelectionLoading(true)
                setSelectionMode(mode)
                if (mode === 'single') setAyahTo(selectedAyah)
                clearAttempt()
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.selectGrid}>
          <label>
            <span>Sūrah</span>
            <select
              value={selectedSurah}
              disabled={attemptLocked}
              onChange={event => {
                setSelectionLoading(true)
                setSelectedSurah(event.target.value)
                setSelectedAyah('1')
                setAyahTo('1')
                clearAttempt()
              }}
            >
              {surahs.map(surah => (
                <option key={surah.id} value={surah.id}>
                  {surah.id}. {surah.nameEn} — {surah.nameTrans}
                </option>
              ))}
            </select>
          </label>

          {selectionMode !== 'surah' && (
            <label>
              <span>{selectionMode === 'range' ? 'From āyah' : 'Āyah'}</span>
              <select
                value={selectedAyah}
                disabled={attemptLocked}
                onChange={event => {
                  setSelectionLoading(true)
                  const nextStart = parseInt(event.target.value)
                  setSelectedAyah(event.target.value)
                  if (selectionMode === 'single' || parseInt(ayahTo) < nextStart) {
                    setAyahTo(event.target.value)
                  }
                  clearAttempt()
                }}
              >
                {Array.from({ length: ayahCount || 1 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>Ayah {index + 1}</option>
                ))}
              </select>
            </label>
          )}

          {selectionMode === 'range' && (
            <label>
              <span>To āyah</span>
              <select
                value={ayahTo}
                disabled={attemptLocked}
                onChange={event => {
                  setSelectionLoading(true)
                  setAyahTo(event.target.value)
                  clearAttempt()
                }}
              >
                {Array.from(
                  { length: Math.max(1, ayahCount - rangeStart + 1) },
                  (_, index) => rangeStart + index,
                ).map(number => (
                  <option key={number} value={number}>Ayah {number}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>

      {/* Selected Quran text */}
      {selectionLoading ? (
        <section className={styles.quranPanel} aria-live="polite">
          <p className={styles.readingAid}>Preparing the selected Qur’an passage…</p>
        </section>
      ) : selectedAyat.length > 0 && (
        <section className={styles.quranPanel} aria-label={`Selected Quran text: ${selectionLabel}`}>
          <div className={styles.quranPanelHeader}>
            <div>
              <span>{selectedSurahMeta?.nameEn}</span>
              <strong>{selectionLabel}</strong>
            </div>
            <div className={styles.quranPanelActions}>
              <a href="#recording-studio-heading">Record this passage <span aria-hidden="true">↓</span></a>
              <span className={`${styles.surahTitleArabic} quran-text`} lang="ar" dir="rtl">
                {selectedSurahMeta?.nameAr}
              </span>
            </div>
          </div>

          <div className={styles.ayahList}>
            {selectedAyat.map(item => (
              <article key={item.ayahNumber} className={styles.ayahBlock}>
                <span className={styles.ayahNumber}>{item.ayahNumber}</span>
                <div
                  className={`${styles.arabicText} quran-text`}
                  lang="ar"
                  dir="rtl"
                >
                  {highlightedWords.length > 0
                    ? renderHighlightedText(
                        item.textIndopak,
                        highlightedWords.filter(result => result.ayahNumber === item.ayahNumber),
                      )
                    : item.textIndopak}
                </div>
                <p className={styles.transliteration}>{item.textTransliteration}</p>
                <p className={styles.translation}>{item.textEn}</p>
              </article>
            ))}
          </div>

          <p className={styles.readingAid}>
            Transliteration is a reading aid, not a substitute for learning pronunciation
            with a qualified teacher. Arabic: {QURAN_SOURCES.arabicEdition} · English meaning:
            {' '}{QURAN_SOURCES.translationName}.
          </p>
        </section>
      )}

      {selectedAyat.length > 0 && (
        <details className={styles.referenceAudio}>
          <summary>
            <span>
              <strong>Listen before reciting</strong>
              <small>Optional · choose a reciter and follow the selected passage</small>
            </span>
            <i aria-hidden="true">+</i>
          </summary>
          <div className={styles.referenceAudioContent}>
            <QuranAudioPlayer
              title={`${selectedSurahMeta?.nameEn ?? 'Selected sūrah'} · ${selectionLabel}`}
              verses={selectedAyat.map(item => ({
                surahId: item.surahId,
                ayahNumber: item.ayahNumber,
                text: item.textIndopak,
              }))}
            />
          </div>
        </details>
      )}

      <section className={styles.recordingStudio} aria-labelledby="recording-studio-heading">
        <div className={styles.studioHeader}>
          <div>
            <span>Step 2</span>
            <h2 id="recording-studio-heading">Recitation studio</h2>
          </div>
          <p>
            {recording
              ? 'Microphone is listening'
              : processing
                ? 'Noor is preparing your result'
                : 'Feedback begins automatically when you stop'}
          </p>
        </div>

        <div className={styles.recordingCore}>
          <button
            type="button"
            className={`${styles.recordButton} ${recording ? styles.recording : ''}`}
            onClick={recording ? stopRecording : startRecording}
            disabled={processing || selectionLoading || selectedAyat.length === 0}
            aria-label={recording ? 'Stop recording' : 'Start recording'}
          >
            <span className={styles.recordButtonRing} aria-hidden="true" />
            {recording ? (
              <Square aria-hidden="true" />
            ) : (
              <Mic aria-hidden="true" />
            )}
          </button>
          <div>
            <strong>
              {recording
                ? 'Recording your recitation'
                : processing
                  ? 'Noor is checking your recitation'
                  : feedback
                    ? 'Your result is ready below'
                    : audioBlob
                      ? 'Your recording has been processed'
                      : 'Tap once and begin reciting'}
            </strong>
            <p>
              {recording
                ? 'Tap again when you finish. Your result will start automatically.'
                : processing
                  ? 'The transcript and feedback will appear in a moment.'
                  : feedback
                    ? 'Review the words to practise, then retry or continue.'
                    : audioBlob
                      ? 'Listen back or retry the automatic check.'
                      : 'Choose a quiet place and keep your device nearby.'}
            </p>
          </div>
        </div>

        <div className={`${styles.waveform} ${recording ? styles.liveWaveform : ''}`} aria-hidden="true">
          {Array.from({ length: 34 }).map((_, index) => {
            const idleHeight = Math.round(5 + Math.abs(Math.sin(index * 0.67)) * 10)
            const liveHeight = Math.round(Math.max(
              7,
              audioLevel * 42 * (0.58 + Math.abs(Math.sin(index * 0.71)) * 0.5),
            ))
            return (
              <i
                key={index}
                style={{ height: `${recording ? liveHeight : idleHeight}px` }}
              />
            )
          })}
        </div>

        {audioUrl && (
          <div className={styles.playbackCard}>
            <div>
              <span className={styles.playbackIcon} aria-hidden="true">
                <Play />
              </span>
              <div>
                <strong>Listen back</strong>
                <span>Check the sound before continuing</span>
              </div>
            </div>
            <audio src={audioUrl} controls />
          </div>
        )}

        {processing && (
          <div className={styles.automaticCheck} role="status" aria-live="polite">
            <span className={styles.loadingDot} aria-hidden="true" />
            <div>
              <strong>{transcribing ? 'Listening closely…' : 'Comparing your words…'}</strong>
              <span>
                {transcribing
                  ? 'Creating the Arabic transcript automatically.'
                  : 'Preparing your accuracy and personalised feedback.'}
              </span>
            </div>
          </div>
        )}

        {recitedText && (
          <details className={styles.transcriptCard}>
            <summary>
              <span>What the app heard</span>
              <strong>View Arabic transcript</strong>
            </summary>
            <p className="quran-text" lang="ar" dir="rtl">{recitedText}</p>
          </details>
        )}

        {error && (
          <div className={styles.studioError} role="alert">
            <strong>We could not continue</strong>
            <span>{error}</span>
            {audioBlob && !processing && (
              <button type="button" onClick={() => void processRecording(audioBlob)}>
                Try automatic check again
              </button>
            )}
          </div>
        )}
      </section>

      {/* Feedback */}
      {feedback && (
        <section
          ref={feedbackRef}
          className={styles.feedbackCard}
          aria-labelledby="accuracy-result-heading"
        >
          <div className={styles.resultSummary}>
            <div
              className={styles.scoreRing}
              style={{
                background: `conic-gradient(${getResultColour(feedback.accuracy)} ${feedback.accuracy}%, var(--hover) 0)`,
              }}
              role="img"
              aria-label={`${feedback.accuracy}% textual accuracy`}
            >
              <strong>{feedback.accuracy}<small>%</small></strong>
            </div>
            <div>
              <span>Textual result</span>
              <h3 id="accuracy-result-heading">{getResultTitle(feedback.accuracy)}</h3>
              <p>{getNoorReaction(feedback)}</p>
            </div>
          </div>

          {(feedback.mismatchCount ?? feedback.wrongWords.length) > 0 ? (
            <div className={styles.reviewFocus}>
              <div>
                <span>Review focus</span>
                <strong>{getAyahFocus(feedback, rangeStart)}</strong>
              </div>
              <div className={styles.focusWords}>
                {(feedback.mismatches ?? [])
                  .filter(mismatch => mismatch.expected || mismatch.heard)
                  .slice(0, 5)
                  .map((mismatch, index) => (
                    <span key={`${mismatch.type}-${index}`} className="quran-text" lang="ar" dir="rtl">
                      {mismatch.expected ?? mismatch.heard}
                    </span>
                  ))}
              </div>
              <p>{getFocusGuidance(feedback)}</p>
            </div>
          ) : (
            <div className={styles.allMatched}>
              <span aria-hidden="true">✓</span>
              All compared words matched.
            </div>
          )}

          <div className={styles.feedbackActions}>
            <button className={styles.secondaryResultAction} onClick={clearAttempt}>
              <RotateCcw size={15} aria-hidden="true" />
              Try again
            </button>
            <button onClick={() => {
              if (selectionMode === 'single' && rangeStart < ayahCount) {
                const next = rangeStart + 1
                setSessionAyatCount(count => count + 1)
                setSelectionLoading(true)
                setSelectedAyah(String(next))
                setAyahTo(String(next))
                clearAttempt()
              } else {
                completeSelection(selectedAyat.length)
              }
            }} className={styles.primaryResultAction}>
              <ArrowRight size={15} aria-hidden="true" />
              {selectionMode === 'single' && rangeStart < ayahCount
                ? 'Continue to next āyah'
                : `✓ Complete ${selectionMode === 'surah' ? 'Surah' : 'Selection'}`}
            </button>
          </div>

          <p className={styles.resultScope}>
            Text comparison only—not a tajwīd or pronunciation assessment.
          </p>
        </section>
      )}

      {/* Session Complete */}
      {sessionComplete && (
        <section className={styles.sessionComplete}>
          <span className={styles.completeMark} aria-hidden="true">✓</span>
          <span>Alhamdulillāh</span>
          <h3>Session complete</h3>
          <p>
            Reviewed {sessionAyatCount} ayat in {sessionDuration} min
          </p>
          <button onClick={() => { setSessionComplete(false); setSessionAyatCount(0) }}>
            Begin another session
          </button>
        </section>
      )}

      <footer className={styles.howToFooter} aria-labelledby="how-to-use-heading">
        <div className={styles.guideIntro}>
          <div>
            <span>Simple, guided practice</span>
            <h2 id="how-to-use-heading">How to use this app</h2>
          </div>
          <p>
            Follow one calm flow from choosing your passage to saving the result.
            Noor will guide you at every stage.
          </p>
        </div>

        <ol className={`${styles.guideSteps} ${styles.automaticGuideSteps}`}>
          <li>
            <span className={styles.guideNumber}>01</span>
            <div className={styles.guideIcon} aria-hidden="true">
              <BookOpen />
            </div>
            <strong>Choose a passage</strong>
            <p>Select one āyah, a custom range, or the whole sūrah.</p>
          </li>
          <li>
            <span className={styles.guideNumber}>02</span>
            <div className={styles.guideIcon} aria-hidden="true">
              <Mic />
            </div>
            <strong>Record your recitation</strong>
            <p>Allow microphone access, tap record, and recite clearly.</p>
          </li>
          <li>
            <span className={styles.guideNumber}>03</span>
            <div className={styles.guideIcon} aria-hidden="true">
              <FileCheck2 />
            </div>
            <strong>Automatic checking</strong>
            <p>Stop recording and the transcript, accuracy and feedback are created for you.</p>
          </li>
          <li>
            <span className={styles.guideNumber}>04</span>
            <div className={styles.guideIcon} aria-hidden="true">
              <CheckCircle2 />
            </div>
            <strong>Check and improve</strong>
            <p>Review missed words, try again, or continue to the next āyah.</p>
          </li>
        </ol>

        <div className={styles.guidanceNote}>
          <span aria-hidden="true">i</span>
          <p>
            For the clearest result, practise in a quiet room. The accuracy result compares
            transcribed words; it does not assess tajweed or replace a qualified Qur’an teacher.
          </p>
        </div>
      </footer>
    </div>
  )
}

function getResultTitle(accuracy: number): string {
  if (accuracy >= 90) return 'Excellent recall'
  if (accuracy >= 80) return 'Strong recitation'
  if (accuracy >= 60) return 'Good effort—repeat once'
  return 'Let us practise this again'
}

function getNoorReaction(feedback: Feedback): string {
  if (feedback.accuracy >= 90) {
    return 'Mā shā’ Allāh—your words matched closely. Repeat once more to strengthen your recall.'
  }

  if (feedback.accuracy >= 80) {
    return 'You are doing well. Repeat the highlighted section once more.'
  }

  if (feedback.accuracy >= 60) {
    return 'You are close. Review the highlighted section, then try again.'
  }

  return 'Take it slowly. Listen to the first weak section, then try that part again.'
}

function getAyahFocus(feedback: Feedback, fallbackAyah: number): string {
  const affected = feedback.affectedAyat ?? []
  if (affected.length === 1) return `Āyah ${affected[0]}`
  if (affected.length > 1) return `Begin again from āyah ${affected[0]}`
  return `Āyah ${fallbackAyah}`
}

function getFocusGuidance(feedback: Feedback): string {
  const total = feedback.mismatchCount ?? feedback.wrongWords.length
  if (total > 5) {
    return 'Start with this section. Noor will guide you through the rest one part at a time.'
  }
  if (total === 1) {
    return 'Repeat this word slowly, then recite the āyah again.'
  }
  return 'Repeat these words slowly, then recite the āyah again.'
}

function getResultColour(accuracy: number): string {
  if (accuracy >= 80) return '#c99a35'
  if (accuracy >= 50) return '#c99d3f'
  return '#ba554f'
}

// Render Arabic text with colour-coded words
function renderHighlightedText(text: string, highlights: ExpectedWordResult[]) {
  const parts = text.split(/\s+/).filter(Boolean)
  
  return (
    <div style={{ direction: 'rtl' }}>
      {parts.map((word, i) => {
        const hl = highlights[i]
        const color = hl ? (hl.correct ? '#a97c25' : '#dc2626') : 'var(--foreground)'
        return (
          <span key={i} style={{
            color,
            background: hl ? (hl.correct ? '#fff8e8' : '#fef2f2') : 'transparent',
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
