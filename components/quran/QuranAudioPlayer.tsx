'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import styles from './quran-audio-player.module.css'

export interface AudioVerse {
  surahId: number
  ayahNumber: number
}

type ReciterId = 'alafasy' | 'abdul-basit' | 'husary'

const RECITERS: Array<{ id: ReciterId; name: string; style: string }> = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', style: 'Murattal' },
  { id: 'abdul-basit', name: 'Abdul Basit Abdus Samad', style: 'Mujawwad' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', style: 'Murattal' },
]

const RECITER_KEY = 'quran-preferred-reciter'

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

  const verseKey = verses.map(verse => `${verse.surahId}:${verse.ayahNumber}`).join(',')
  const currentVerse = verses[currentIndex]
  const audioUrl = currentVerse ? getAudioUrl(reciter, currentVerse) : ''
  const selectedReciter = useMemo(
    () => RECITERS.find(item => item.id === reciter) ?? RECITERS[0],
    [reciter],
  )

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
    if (shouldAutoplay.current) {
      shouldAutoplay.current = false
      audio.play().catch(() => setLoadError(true))
    }
  }

  function handleEnded() {
    if (currentIndex < verses.length - 1) {
      moveTo(currentIndex + 1, true)
      return
    }
    setIsPlaying(false)
    setCurrentTime(0)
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
          ‹
        </button>
        <button
          type="button"
          className={styles.playButton}
          onClick={togglePlayback}
          aria-label={isPlaying ? 'Pause recitation' : 'Play recitation'}
        >
          {isPlaying ? 'Ⅱ' : '▶'}
        </button>
        <button
          type="button"
          className={styles.skipButton}
          onClick={() => moveTo(currentIndex + 1, isPlaying)}
          disabled={currentIndex === verses.length - 1}
          aria-label="Next ayah"
        >
          ›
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
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={event => {
              const nextTime = Number(event.target.value)
              if (audioRef.current) audioRef.current.currentTime = nextTime
              setCurrentTime(nextTime)
            }}
            aria-label="Recitation playback position"
          />
          <span className={styles.time}>
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>
      </div>

      {loadError && (
        <p className={styles.error} role="alert">
          This audio could not be loaded. Check your connection or choose another reciter.
        </p>
      )}

      <p className={styles.source}>
        Audio supplied by Quran.Foundation and QuranicAudio. Streaming begins only when you press play.
      </p>

      <audio
        key={audioUrl}
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onCanPlay={handleReady}
        onLoadedMetadata={handleReady}
        onTimeUpdate={event => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={handleEnded}
        onError={() => setLoadError(true)}
      />
    </section>
  )
}
