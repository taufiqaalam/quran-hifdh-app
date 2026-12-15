'use client'

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useSearchParams } from 'next/navigation'
import {
  getAllSurahs,
  getComparisonText,
  getSurah,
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
import { supabase } from '@/lib/supabase/client'
import { recordReview } from '@/lib/review/store'
import { trackEvent } from '@/lib/analytics/events'
import InteractiveAyah, {
  type QuranScriptStyle,
} from '@/components/quran/InteractiveAyah'
import QuranAudioPlayer, {
  QURAN_RECITER_KEY,
  type ReciterId,
} from '@/components/quran/QuranAudioPlayer'
import type { QuranContentResult, QuranVerse } from '@/lib/quran/types'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Mic,
  Play,
  RotateCcw,
  Sparkles,
  Square,
} from 'lucide-react'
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
type ReadingSupport = 'both' | 'translation' | 'transliteration' | 'none'

interface QuranApiPayload extends QuranContentResult<QuranVerse[]> {
  success: boolean
  error?: string
}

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
  const [officialVerses, setOfficialVerses] = useState<QuranVerse[]>([])
  const [selectionLoading, setSelectionLoading] = useState(true)
  const [quranContentLoading, setQuranContentLoading] = useState(true)
  const [quranContentWarning, setQuranContentWarning] = useState('')
  const [scriptStyle, setScriptStyle] =
    useState<QuranScriptStyle>('uthmani')
  const [readingSupport, setReadingSupport] =
    useState<ReadingSupport>('both')
  const [reciter, setReciter] = useState<ReciterId>('alafasy')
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

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const savedReciter = localStorage.getItem(QURAN_RECITER_KEY)
      if (['alafasy', 'abdul-basit', 'husary'].includes(savedReciter ?? '')) {
        setReciter(savedReciter as ReciterId)
      }

      const savedView = localStorage.getItem('ayahnest-hifdh-view')
      if (!savedView) return
      try {
        const preferences = JSON.parse(savedView) as {
          scriptStyle?: QuranScriptStyle
          readingSupport?: ReadingSupport
        }
        if (
          ['uthmani', 'qpc', 'indopak'].includes(
            preferences.scriptStyle ?? '',
          )
        ) {
          setScriptStyle(preferences.scriptStyle as QuranScriptStyle)
        }
        if (
          ['both', 'translation', 'transliteration', 'none'].includes(
            preferences.readingSupport ?? '',
          )
        ) {
          setReadingSupport(preferences.readingSupport as ReadingSupport)
        }
      } catch {
        localStorage.removeItem('ayahnest-hifdh-view')
      }
    })
    return () => cancelAnimationFrame(frame)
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
  const previousAyahTarget = adjacentAyah(-1)
  const nextAyahTarget = adjacentAyah(1)
  const selectedOfficialVerses = useMemo(() => {
    const byNumber = new Map(
      officialVerses.map(verse => [verse.verseNumber, verse]),
    )
    return selectedAyat
      .map(ayah => byNumber.get(ayah.ayahNumber))
      .filter((verse): verse is QuranVerse => Boolean(verse))
  }, [officialVerses, selectedAyat])

  function saveViewPreferences(
    nextScript: QuranScriptStyle,
    nextSupport: ReadingSupport,
  ) {
    localStorage.setItem(
      'ayahnest-hifdh-view',
      JSON.stringify({
        scriptStyle: nextScript,
        readingSupport: nextSupport,
      }),
    )
  }

  useEffect(() => {
    const controller = new AbortController()
    const frame = requestAnimationFrame(() => {
      setQuranContentLoading(true)
      setQuranContentWarning('')
      fetch(
        `/api/quran/verses?chapter=${selectedSurah}&words=true&translations=20&mushaf=19`,
        { signal: controller.signal },
      )
        .then(async response => {
          const payload = (await response.json()) as QuranApiPayload
          if (!response.ok || !payload.success) {
            throw new Error(payload.error || 'Official Qur’an content is unavailable.')
          }
          setOfficialVerses(payload.data)
          setQuranContentWarning(payload.warnings[0] ?? '')
        })
        .catch(loadError => {
          if (loadError instanceof DOMException && loadError.name === 'AbortError') {
            return
          }
          setOfficialVerses([])
          setQuranContentWarning(
            'Using the verified local text while the enhanced reading view is unavailable.',
          )
        })
        .finally(() => {
          if (!controller.signal.aborted) setQuranContentLoading(false)
        })
    })

    return () => {
      cancelAnimationFrame(frame)
      controller.abort()
    }
  }, [selectedSurah])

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

  function adjacentAyah(direction: -1 | 1) {
    if (selectionMode !== 'single' || surahs.length !== 114) return null

    const surahId = parseInt(selectedSurah)
    const ayahNumber = parseInt(selectedAyah)
    if (direction === -1) {
      if (ayahNumber > 1) return { surahId, ayahNumber: ayahNumber - 1 }
      if (surahId <= 1) return null
      const previousSurah = surahs.find(surah => surah.id === surahId - 1)
      return previousSurah
        ? { surahId: previousSurah.id, ayahNumber: previousSurah.ayahCount }
        : null
    }

    if (ayahNumber < ayahCount) return { surahId, ayahNumber: ayahNumber + 1 }
    if (surahId >= 114) return null
    return { surahId: surahId + 1, ayahNumber: 1 }
  }

  function openAyah(
    target: { surahId: number; ayahNumber: number } | null,
    countReviewed = false,
  ) {
    if (!target) return
    if (countReviewed) setSessionAyatCount(count => count + 1)
    setSelectionLoading(true)
    setSelectedSurah(String(target.surahId))
    setSelectedAyah(String(target.ayahNumber))
    setAyahTo(String(target.ayahNumber))
    setSelectionMode('single')
    clearAttempt()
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
      const session = supabase ? (await supabase.auth.getSession()).data.session : null
      if (!session?.access_token) {
        setError('Sign in to use automatic transcription. You can still practise without an account.')
        return
      }
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: formData,
      })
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
      <header className={styles.pageHeading}>
        <p>Your Hifdh workspace</p>
        <h1>Listen, follow and recite—in one place</h1>
        <span>
          Choose your passage once. Reading help, trusted audio, recording and
          feedback stay together below.
        </span>
      </header>

      <section className={styles.selectionCard} aria-labelledby="selection-heading">
        <div className={styles.selectionHeading}>
          <div>
            <span>Current passage</span>
            <h2 id="selection-heading">
              {selectedSurahMeta?.nameEn ?? 'Choose a sūrah'} · {selectionLabel}
            </h2>
          </div>
          <div className={styles.selectionModes}>
            <strong>Hifdh mode</strong>
            <Link
              href={`/tajweed?surah=${selectedSurah}&ayah=${rangeStart}`}
              className={styles.tajweedModeLink}
            >
              <Sparkles size={14} aria-hidden="true" />
              Learn Tajweed
            </Link>
          </div>
        </div>

        <div className={styles.workspaceControls}>
          <label>
            <span>Sūrah</span>
            <select
              value={selectedSurah}
              aria-label="Choose a sūrah"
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

          <label>
            <span>Practice</span>
            <select
              value={selectionMode}
              aria-label="Choose practice size"
              disabled={attemptLocked}
              onChange={event => {
                const nextMode = event.target.value as SelectionMode
                setSelectionLoading(true)
                setSelectionMode(nextMode)
                if (nextMode === 'single') setAyahTo(selectedAyah)
                clearAttempt()
              }}
            >
              <option value="single">One āyah</option>
              <option value="range">Āyah range</option>
              <option value="surah">Whole sūrah</option>
            </select>
          </label>

          {selectionMode !== 'surah' && (
            <label>
              <span>{selectionMode === 'range' ? 'From āyah' : 'Āyah'}</span>
              <select
                value={selectedAyah}
                aria-label={selectionMode === 'range' ? 'Choose starting āyah' : 'Choose an āyah'}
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
                aria-label="Choose ending āyah"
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

          <label>
            <span>Arabic style</span>
            <select
              value={scriptStyle}
              aria-label="Choose Arabic style"
              disabled={attemptLocked}
              onChange={event => {
                const nextScript = event.target.value as QuranScriptStyle
                setScriptStyle(nextScript)
                saveViewPreferences(nextScript, readingSupport)
              }}
            >
              <option value="uthmani">Uthmani · Hafs</option>
              <option value="qpc">Madani QPC · Hafs</option>
              <option value="indopak">Indo-Pak · Hafs</option>
            </select>
          </label>

          <label>
            <span>Reading support</span>
            <select
              value={readingSupport}
              aria-label="Choose reading support"
              disabled={attemptLocked}
              onChange={event => {
                const nextSupport = event.target.value as ReadingSupport
                setReadingSupport(nextSupport)
                saveViewPreferences(scriptStyle, nextSupport)
              }}
            >
              <option value="both">Transliteration + translation</option>
              <option value="translation">Translation only</option>
              <option value="transliteration">Transliteration only</option>
              <option value="none">Arabic only</option>
            </select>
          </label>
        </div>

        <p className={styles.scriptNote}>
          Choose Uthmani, Madani QPC or Indo-Pak for Hifdh practice. Tajweed
          colours and tap-to-hear word pronunciation now have a separate,
          focused learning mode.
        </p>
      </section>

      {selectionLoading || quranContentLoading ? (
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
              <a href="#recording-studio-heading">
                <Mic size={14} aria-hidden="true" />
                Record from memory
              </a>
              <span className={`${styles.surahTitleArabic} quran-text`} lang="ar" dir="rtl">
                {selectedSurahMeta?.nameAr}
              </span>
            </div>
          </div>

          {selectionMode === 'single' && (
            <nav className={styles.ayahNavigator} aria-label="Move between ayat">
              <button
                type="button"
                onClick={() => openAyah(previousAyahTarget)}
                disabled={!previousAyahTarget || attemptLocked}
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Previous āyah
              </button>
              <span>
                Āyah <strong>{rangeStart}</strong> of {ayahCount}
              </span>
              <button
                type="button"
                onClick={() => openAyah(nextAyahTarget)}
                disabled={!nextAyahTarget || attemptLocked}
              >
                Next āyah
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}

          <div className={styles.ayahList}>
            {selectedAyat.map(item => {
              const officialVerse = selectedOfficialVerses.find(
                verse => verse.verseNumber === item.ayahNumber,
              )
              const transliteration =
                officialVerse?.transliteration || item.textTransliteration
              const translation =
                officialVerse?.translations[0]?.text || item.textEn

              return (
                <article key={item.ayahNumber} className={styles.ayahBlock}>
                  <span className={styles.ayahNumber}>{item.ayahNumber}</span>
                  {highlightedWords.length > 0 ? (
                    <div
                      className={`${styles.arabicText} quran-text`}
                      lang="ar"
                      dir="rtl"
                    >
                      {renderHighlightedText(
                        item.textIndopak,
                        highlightedWords.filter(
                          result => result.ayahNumber === item.ayahNumber,
                        ),
                      )}
                    </div>
                  ) : officialVerse ? (
                    <InteractiveAyah
                      verse={officialVerse}
                      script={scriptStyle}
                      reciter={reciter}
                    />
                  ) : (
                    <div
                      className={`${styles.arabicText} quran-text`}
                      lang="ar"
                      dir="rtl"
                    >
                      {item.textIndopak}
                    </div>
                  )}

                  {(readingSupport === 'both' ||
                    readingSupport === 'transliteration') && (
                    <p className={styles.transliteration}>{transliteration}</p>
                  )}
                  {(readingSupport === 'both' ||
                    readingSupport === 'translation') && (
                    <p className={styles.translation}>{translation}</p>
                  )}
                </article>
              )
            })}
          </div>

          <div className={styles.listenPanel}>
            <QuranAudioPlayer
              compact
              showFollowText={false}
              showQueueControls={selectedAyat.length > 1}
              onReciterChange={setReciter}
              onPlaybackStart={() =>
                window.dispatchEvent(
                  new CustomEvent('ayahnest-stop-word-audio'),
                )
              }
              title={`${selectedSurahMeta?.nameEn ?? 'Selected sūrah'} · ${selectionLabel}`}
              verses={selectedAyat.map(item => ({
                surahId: item.surahId,
                ayahNumber: item.ayahNumber,
                text:
                  selectedOfficialVerses.find(
                    verse => verse.verseNumber === item.ayahNumber,
                  )?.textUthmani || item.textIndopak,
              }))}
            />
          </div>

          {selectionMode === 'single' && (
            <nav
              className={`${styles.ayahNavigator} ${styles.ayahNavigatorBottom}`}
              aria-label="Continue to another ayah"
            >
              <button
                type="button"
                onClick={() => openAyah(previousAyahTarget)}
                disabled={!previousAyahTarget || attemptLocked}
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Previous
              </button>
              <span>Continue your Hifdh</span>
              <button
                type="button"
                onClick={() => openAyah(nextAyahTarget)}
                disabled={!nextAyahTarget || attemptLocked}
              >
                Next āyah
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}

          <div className={styles.readingAid}>
            <span>
              Transliteration supports reading but does not replace learning
              pronunciation with a qualified teacher.
            </span>
            <Link href="/sources">Qur’an sources and limitations</Link>
          </div>
          {quranContentWarning && (
            <p className={styles.contentWarning}>{quranContentWarning}</p>
          )}
        </section>
      )}

      <section className={styles.recordingStudio} aria-labelledby="recording-studio-heading">
        <div className={styles.studioHeader}>
          <div>
            <span>Recite from memory</span>
            <h2 id="recording-studio-heading">Record and check</h2>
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
              if (selectionMode === 'single' && nextAyahTarget) {
                openAyah(nextAyahTarget, true)
              } else {
                completeSelection(selectedAyat.length)
              }
            }} className={styles.primaryResultAction}>
              <ArrowRight size={15} aria-hidden="true" />
              {selectionMode === 'single' && nextAyahTarget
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
