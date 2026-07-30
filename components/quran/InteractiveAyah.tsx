'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Headphones, Sparkles } from 'lucide-react'
import type { QuranVerse, QuranWord } from '@/lib/quran/types'
import type { ReciterId } from './QuranAudioPlayer'
import styles from './interactive-ayah.module.css'

export type QuranScriptStyle =
  | 'uthmani'
  | 'qpc'
  | 'indopak'
  | 'tajweed'

interface VerseTiming {
  verseKey: string
  segments: [number, number, number][]
}

interface TimingData {
  audioUrl: string
  timestamps: VerseTiming[]
}

const RECITER_NAMES: Record<ReciterId, string> = {
  alafasy: 'Mishary Rashid Alafasy',
  'abdul-basit': 'Abdul Basit Abdus Samad',
  husary: 'Mahmoud Khalil Al-Husary',
}

const TAJWEED_RULE_NAMES: Record<string, string> = {
  ghunnah: 'Ghunnah',
  ham_wasl: 'Hamzat al-Wasl',
  ikhafa: 'Ikhfa',
  ikhfa: 'Ikhfa',
  iqlab: 'Iqlab',
  idgham: 'Idgham',
  idgham_ghunnah: 'Idgham with Ghunnah',
  idgham_no_ghunnah: 'Idgham without Ghunnah',
  idgham_shafawi: 'Idgham Shafawi',
  ikhafa_shafawi: 'Ikhfa Shafawi',
  madda_normal: 'Natural Madd',
  madda_permissible: 'Permissible Madd',
  madda_necessary: 'Necessary Madd',
  madda_obligatory: 'Obligatory Madd',
  qalaqah: 'Qalqalah',
  qalqalah: 'Qalqalah',
  laam_shamsiyah: 'Laam Shamsiyyah',
  slnt: 'Silent letter',
}

function wordKey(word: QuranWord): string {
  return word.location || String(word.id)
}

function tajweedRules(word: QuranWord): string[] {
  const matches = word.textTajweed.matchAll(
    /<(?:rule|tajweed)\s+class=(?:"|')?([a-z_]+)(?:"|')?>/gi,
  )
  return [
    ...new Set(
      [...matches].map(match => TAJWEED_RULE_NAMES[match[1]] ?? match[1]
        .split('_')
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')),
    ),
  ]
}

function verseText(verse: QuranVerse, script: QuranScriptStyle): string {
  if (script === 'qpc') return verse.textQpcHafs || verse.textUthmani
  if (script === 'indopak') return verse.textIndopak || verse.textUthmani
  if (script === 'tajweed') {
    return verse.textTajweed || verse.textQpcHafs || verse.textUthmani
  }
  return verse.textUthmani || verse.textQpcHafs
}

function TajweedWords({
  words,
  activeWord,
  onWordClick,
}: {
  words: QuranWord[]
  activeWord: string
  onWordClick: (word: QuranWord) => void
}) {
  const pages = [...new Set(words.map(word => word.pageNumber).filter(Boolean))]
  const fontRules = pages
    .map(
      page => `
        @font-face {
          font-family: "QCF-Tajweed-${page}";
          src: url("https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p${page}.woff2") format("woff2");
          font-display: swap;
        }
        @font-palette-values --QCF-Light-${page} {
          font-family: "QCF-Tajweed-${page}";
          base-palette: 0;
        }
        @font-palette-values --QCF-Dark-${page} {
          font-family: "QCF-Tajweed-${page}";
          base-palette: 1;
        }
        .qcf-tajweed-${page} {
          font-palette: --QCF-Light-${page};
        }
        [data-theme="dark"] .qcf-tajweed-${page} {
          font-palette: --QCF-Dark-${page};
        }
      `,
    )
    .join('\n')

  return (
    <>
      <style>{fontRules}</style>
      <span className={styles.tajweedWords}>
        {words.map(word => {
          const content =
            word.charType === 'end'
              ? word.textQpcHafs || word.textUthmani
              : word.qcfCode ||
                word.textTajweed ||
                word.textQpcHafs ||
                word.textUthmani
          const qcfClass = word.pageNumber
            ? `qcf-tajweed-${word.pageNumber}`
            : ''
          const fontFamily = word.pageNumber
            ? `"QCF-Tajweed-${word.pageNumber}", var(--font-indopak), serif`
            : 'var(--font-indopak), serif'

          if (word.charType === 'end') {
            return (
              <span
                key={wordKey(word)}
                className={qcfClass}
                style={{ fontFamily }}
              >
                {content}
              </span>
            )
          }

          return (
            <button
              key={wordKey(word)}
              type="button"
              className={`${styles.wordButton} ${qcfClass} ${
                activeWord === wordKey(word) ? styles.playingWord : ''
              }`}
              style={{ fontFamily }}
              onClick={() => onWordClick(word)}
              aria-label={`Hear word ${word.position} pronounced by the selected reciter`}
            >
              {content}
            </button>
          )
        })}
      </span>
    </>
  )
}

export default function InteractiveAyah({
  verse,
  script,
  reciter,
  className = '',
}: {
  verse: QuranVerse
  script: QuranScriptStyle
  reciter: ReciterId
  className?: string
}) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const stopAt = useRef(Number.POSITIVE_INFINITY)
  const timingCache = useRef(new Map<string, Promise<TimingData | null>>())
  const [activeWord, setActiveWord] = useState('')
  const [selectedWord, setSelectedWord] = useState<QuranWord | null>(null)
  const [status, setStatus] = useState('')
  const tajweedAvailable = verse.words.some(word => word.qcfCode || word.textTajweed)

  const selectedText = useMemo(() => verseText(verse, script), [script, verse])

  function stopWordAudio() {
    audioRef.current?.pause()
    stopAt.current = Number.POSITIVE_INFINITY
    setActiveWord('')
    setStatus('')
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      stopWordAudio()
      setSelectedWord(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [reciter, script, verse.verseKey])

  useEffect(() => {
    const stop = () => stopWordAudio()
    window.addEventListener('ayahnest-stop-word-audio', stop)
    return () => window.removeEventListener('ayahnest-stop-word-audio', stop)
  }, [])

  async function getTimingData() {
    const cacheKey = `${reciter}:${verse.chapterId}`
    const cached = timingCache.current.get(cacheKey)
    if (cached) return cached

    const request = fetch(
      `/api/quran/audio-timing?reciter=${reciter}&surah=${verse.chapterId}`,
    )
      .then(async response => {
        const payload = (await response.json()) as TimingData & {
          success?: boolean
        }
        if (!response.ok || !payload.success) return null
        return payload
      })
      .catch(() => null)
    timingCache.current.set(cacheKey, request)
    return request
  }

  async function loadAudioSource(audio: HTMLAudioElement, url: string) {
    const absoluteUrl = new URL(url, window.location.href).href
    if (
      audio.src === absoluteUrl &&
      audio.readyState >= HTMLMediaElement.HAVE_METADATA
    ) {
      return
    }

    await new Promise<void>((resolve, reject) => {
      const ready = () => {
        cleanup()
        resolve()
      }
      const failed = () => {
        cleanup()
        reject(new Error('Audio could not be loaded.'))
      }
      const cleanup = () => {
        audio.removeEventListener('loadedmetadata', ready)
        audio.removeEventListener('error', failed)
      }
      audio.addEventListener('loadedmetadata', ready, { once: true })
      audio.addEventListener('error', failed, { once: true })
      audio.src = absoluteUrl
      audio.load()
    })
  }

  async function playWord(word: QuranWord) {
    const audio = audioRef.current
    if (!audio) return
    const key = wordKey(word)

    if (activeWord === key && !audio.paused) {
      stopWordAudio()
      return
    }

    document.querySelectorAll('audio').forEach(item => item.pause())
    setActiveWord(key)
    setSelectedWord(word)
    setStatus(`Preparing ${RECITER_NAMES[reciter]}…`)

    try {
      const timing = await getTimingData()
      const verseTiming = timing?.timestamps.find(
        item => item.verseKey === verse.verseKey,
      )
      const segment =
        verseTiming?.segments.find(item => item[0] === word.position) ??
        verseTiming?.segments[word.position - 1]

      if (timing?.audioUrl && segment) {
        await loadAudioSource(audio, timing.audioUrl)
        audio.currentTime = segment[1] / 1000
        stopAt.current = segment[2] / 1000
        setStatus(`${RECITER_NAMES[reciter]} · word ${word.position}`)
        await audio.play()
        return
      }

      if (word.audioUrl) {
        await loadAudioSource(audio, word.audioUrl)
        audio.currentTime = 0
        stopAt.current = Number.POSITIVE_INFINITY
        setStatus('Reference word pronunciation')
        await audio.play()
        return
      }

      throw new Error('Word pronunciation is unavailable.')
    } catch {
      stopAt.current = Number.POSITIVE_INFINITY
      setActiveWord('')
      setStatus('Pronunciation is unavailable for this word.')
    }
  }

  return (
    <div className={className}>
      {script === 'tajweed' && tajweedAvailable && verse.words.length ? (
        <>
          <div className={styles.tajweedGuide} role="status">
            <span>
              <Sparkles size={14} aria-hidden="true" />
              Tajweed colours
            </span>
            <span>
              <Headphones size={14} aria-hidden="true" />
              Tap a coloured word to hear it
            </span>
            <strong>{status || RECITER_NAMES[reciter]}</strong>
          </div>
          <div className={styles.arabic} lang="ar" dir="rtl" translate="no">
            <TajweedWords
              words={verse.words}
              activeWord={activeWord}
              onWordClick={playWord}
            />
          </div>
          {selectedWord && (
            <div className={styles.wordHelp} role="status">
              <span>Word {selectedWord.position}</span>
              <strong lang="ar" dir="rtl">
                {selectedWord.textUthmani}
              </strong>
              <p>
                {tajweedRules(selectedWord).length > 0
                  ? `Marked rule: ${tajweedRules(selectedWord).join(', ')}.`
                  : 'No additional colour rule is marked on this word.'}{' '}
                The audio plays the word in its āyah context where timing is
                available.
              </p>
            </div>
          )}
          <details className={styles.ruleGuide}>
            <summary>What do the colours mean?</summary>
            <p>
              The colours mark supported reading rules such as madd, ghunnah,
              qalqalah, ikhfa and idgham. Tap a coloured word to hear the
              selected reciter pronounce it in context.
            </p>
          </details>
        </>
      ) : (
        <div
          className={`${styles.arabic} ${
            script === 'indopak' ? styles.indopak : ''
          }`}
          lang="ar"
          dir="rtl"
          translate="no"
        >
          {selectedText}
        </div>
      )}

      {script === 'tajweed' && !tajweedAvailable && (
        <p className={styles.unavailable}>
          The enhanced Tajweed text could not be loaded. Verified Uthmani text
          is shown safely; reconnect and try again to restore colours and word
          pronunciation.
        </p>
      )}

      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={event => {
          if (
            Number.isFinite(stopAt.current) &&
            event.currentTarget.currentTime >= stopAt.current - 0.025
          ) {
            event.currentTarget.pause()
            stopAt.current = Number.POSITIVE_INFINITY
            setActiveWord('')
          }
        }}
        onEnded={() => {
          stopAt.current = Number.POSITIVE_INFINITY
          setActiveWord('')
        }}
      />
    </div>
  )
}
