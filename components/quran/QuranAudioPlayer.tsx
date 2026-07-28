'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import styles from './quran-audio-player.module.css'

export interface AudioVerse {
  surahId: number
  ayahNumber: number
  text?: string
}

type ReciterId = 'alafasy' | 'abdul-basit' | 'husary'

const RECITERS: Array<{ id: ReciterId; name: string; style: string }> = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', style: 'Murattal' },
  { id: 'abdul-basit', name: 'Abdul Basit Abdus Samad', style: 'Mujawwad' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', style: 'Murattal' },
]

const RECITER_KEY = 'quran-preferred-reciter'

interface VerseTiming {
  verseKey: string
  fromMs: number
  toMs: number
  segments: [number, number, number][]
}

interface TimingData {
  audioUrl: string
  timestamps: VerseTiming[]
}

function padVersePart(value: number): string {
  return String(value).padStart(3, '0')
}

function getAudioUrl(reciter: ReciterId, verse: AudioVerse): string {
  const fileName = `${padVersePart(verse.surahId)}${padVersePart(verse.ayahNumber)}.mp3`

  if (reciter === 'abdul-basit') {
    return `https://verses.quran.foundation/AbdulBaset/Mujawwad/mp3/${fileName}`
  }
  if (reciter === 'husary') {
    return `https://mirrors.quranicaudio.com/everyayah/Husary_64kbps/${fileName}`
  }
  return `https://verses.quran.com/Alafasy/mp3/${fileName}`
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds)) return '0:00'
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
}

export default function QuranAudioPlayer({
  verses,
  title,
}: {
  verses: AudioVerse[]
  title: string
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const shouldAutoplay = useRef(false)
  const [reciter, setReciter] = useState<ReciterId>('alafasy')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [loadError, setLoadError] = useState(false)
  const [timingData, setTimingData] = useState<TimingData | null>(null)
  const [timingLoading, setTimingLoading] = useState(false)

  const verseKey = verses.map(verse => `${verse.surahId}:${verse.ayahNumber}`).join(',')
  const surahId = verses[0]?.surahId
  const currentVerse = verses[currentIndex]
  const fallbackAudioUrl = currentVerse ? getAudioUrl(reciter, currentVerse) : ''
  const audioUrl = timingData?.audioUrl ?? fallbackAudioUrl
  const selectedReciter = useMemo(
    () => RECITERS.find(item => item.id === reciter) ?? RECITERS[0],
    [reciter],
  )
  const currentTiming = useMemo(
    () => timingData?.timestamps.find(
      timing => timing.verseKey === `${currentVerse?.surahId}:${currentVerse?.ayahNumber}`,
    ) ?? null,
    [currentVerse?.ayahNumber, currentVerse?.surahId, timingData],
  )
  const verseStart = currentTiming ? currentTiming.fromMs / 1000 : 0
  const verseEnd = currentTiming ? currentTiming.toMs / 1000 : duration
  const verseDuration = Math.max(0, verseEnd - verseStart)
  const verseTime = Math.max(0, Math.min(currentTime - verseStart, verseDuration))
  const words = useMemo(
    () => currentVerse?.text?.split(/\s+/).filter(Boolean) ?? [],
    [currentVerse?.text],
  )
  const activeWordIndex = useMemo(() => {
    if (words.length === 0 || currentTime < verseStart || currentTime > verseEnd) return -1

    const currentMs = currentTime * 1000
    const exactSegment = currentTiming?.segments.find(
      segment => currentMs >= segment[1] && currentMs < segment[2],
    )
    if (exactSegment) return Math.min(words.length - 1, Math.max(0, exactSegment[0] - 1))

    if (!currentTiming?.segments.length && verseDuration > 0) {
      return Math.min(
        words.length - 1,
        Math.floor((verseTime / verseDuration) * words.length),
      )
    }

    return -1
  }, [currentTime, currentTiming, verseDuration, verseEnd, verseStart, verseTime, words.length])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = localStorage.getItem(RECITER_KEY)
      if (RECITERS.some(item => item.id === saved)) setReciter(saved as ReciterId)
      setCurrentIndex(0)
      setCurrentTime(0)
      setDuration(0)
      setLoadError(false)
    })
    return () => cancelAnimationFrame(frame)
  }, [verseKey])

  useEffect(() => {
    if (!surahId) return

    const controller = new AbortController()
    const frame = requestAnimationFrame(() => {
      setTimingLoading(true)
      setTimingData(null)
      setLoadError(false)

      fetch(`/api/quran/audio-timing?reciter=${reciter}&surah=${surahId}`, {
        signal: controller.signal,
      })
        .then(response => response.json())
        .then(data => {
          if (!data.success) throw new Error(data.error)
          setTimingData({
            audioUrl: data.audioUrl,
            timestamps: data.timestamps,
          })
        })
        .catch(error => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setTimingData(null)
        })
        .finally(() => {
          if (!controller.signal.aborted) setTimingLoading(false)
        })
    })

    return () => {
      cancelAnimationFrame(frame)
      controller.abort()
    }
  }, [reciter, surahId])

  useEffect(() => {
    if (!currentTiming) return
    const startTime = currentTiming.fromMs / 1000
    const audio = audioRef.current

    if (audio && Number.isFinite(audio.duration)) {
      audio.currentTime = startTime
      if (shouldAutoplay.current) {
        shouldAutoplay.current = false
        audio.play().catch(() => setLoadError(true))
      }
    }
  }, [currentTiming])

  function moveTo(index: number, autoplay: boolean) {
    if (index < 0 || index >= verses.length) return
    shouldAutoplay.current = autoplay
    setLoadError(false)
    setCurrentTime(0)
    setDuration(0)
    setCurrentIndex(index)
  }

  async function togglePlayback() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      setLoadError(false)
      if (currentTiming && (audio.currentTime < verseStart || audio.currentTime >= verseEnd)) {
        audio.currentTime = verseStart
        setCurrentTime(verseStart)
      }
      await audio.play().catch(() => setLoadError(true))
    } else {
      audio.pause()
    }
  }

  function changeReciter(nextReciter: ReciterId) {
    shouldAutoplay.current = Boolean(audioRef.current && !audioRef.current.paused)
    setLoadError(false)
    setCurrentTime(0)
    setDuration(0)
    setReciter(nextReciter)
    localStorage.setItem(RECITER_KEY, nextReciter)
  }

  function handleReady() {
    const audio = audioRef.current
    if (!audio) return
    setDuration(audio.duration)
    if (currentTiming) {
      const startTime = currentTiming.fromMs / 1000
      audio.currentTime = startTime
      setCurrentTime(startTime)
    }
    if (shouldAutoplay.current) {
      shouldAutoplay.current = false
      audio.play().catch(() => setLoadError(true))
    }
  }

  function finishCurrentVerse() {
    if (currentIndex < verses.length - 1) {
      moveTo(currentIndex + 1, true)
      return
    }
    audioRef.current?.pause()
    setIsPlaying(false)
    setCurrentTime(verseEnd)
  }

  function handleTimeUpdate(time: number) {
    setCurrentTime(time)
    if (currentTiming && time >= verseEnd - 0.04) finishCurrentVerse()
  }

  if (!currentVerse) return null

  return (
    <section className={styles.player} aria-label={`Listen to ${title}`}>
      <div className={styles.heading}>
        <div className={styles.mark} aria-hidden="true">استمع</div>
        <div>
          <span>Listen and follow</span>
          <strong>{title}</strong>
        </div>
        <label className={styles.reciterSelect}>
          <span>Reciter</span>
          <select
            value={reciter}
            onChange={event => changeReciter(event.target.value as ReciterId)}
            aria-label="Choose Quran reciter"
          >
            {RECITERS.map(item => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.style}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.skipButton}
          onClick={() => moveTo(currentIndex - 1, isPlaying)}
          disabled={currentIndex === 0}
          aria-label="Previous ayah"
        >
          <SkipBack size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.playButton}
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
        >
          {isPlaying
            ? <Pause size={18} aria-hidden="true" />
            : <Play size={18} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className={styles.skipButton}
          onClick={() => moveTo(currentIndex + 1, isPlaying)}
          disabled={currentIndex === verses.length - 1}
          aria-label="Next ayah"
        >
          <SkipForward size={17} aria-hidden="true" />
        </button>

        <div className={styles.timeline}>
          <div>
            <strong>Āyah {currentVerse.ayahNumber}</strong>
            <span>
              {verses.length > 1
                ? `${currentIndex + 1} of ${verses.length} · `
                : ''}
              {selectedReciter.name}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={verseDuration || 0}
            step={0.1}
            value={Math.min(verseTime, verseDuration || 0)}
            onChange={event => {
              const nextTime = verseStart + Number(event.target.value)
              if (audioRef.current) audioRef.current.currentTime = nextTime
              setCurrentTime(nextTime)
            }}
            aria-label="Recitation playback position"
          />
          <span className={styles.time}>
            {formatTime(verseTime)} / {formatTime(verseDuration)}
          </span>
        </div>
      </div>

      {words.length > 0 && (
        <div
          className={styles.followText}
          lang="ar"
          dir="rtl"
          aria-label={`Follow the words of Ayah ${currentVerse.ayahNumber}`}
        >
          {words.map((word, index) => (
            <span
              key={`${currentVerse.ayahNumber}-${index}`}
              className={index === activeWordIndex ? styles.activeWord : undefined}
              aria-current={index === activeWordIndex ? 'true' : undefined}
            >
              {word}
            </span>
          ))}
        </div>
      )}

      {timingLoading && (
        <p className={styles.timingStatus} role="status">Preparing word highlighting…</p>
      )}

      {loadError && (
        <p className={styles.error} role="alert">
          This audio could not be loaded. Check your connection or choose another reciter.
        </p>
      )}

      <p className={styles.source}>
        Audio and word timing supplied by Quran.Foundation and QuranicAudio.
        Streaming begins only when you press play.
      </p>

      <audio
        key={audioUrl}
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onCanPlay={handleReady}
        onLoadedMetadata={handleReady}
        onSeeked={event => setCurrentTime(event.currentTarget.currentTime)}
        onTimeUpdate={event => handleTimeUpdate(event.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={finishCurrentVerse}
        onError={() => setLoadError(true)}
      />
    </section>
  )
}
