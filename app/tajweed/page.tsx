'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ChevronLeft,
  ChevronRight,
  Headphones,
  Mic,
  Sparkles,
} from 'lucide-react'
import InteractiveAyah from '@/components/quran/InteractiveAyah'
import QuranAudioPlayer, {
  QURAN_RECITER_KEY,
  type ReciterId,
} from '@/components/quran/QuranAudioPlayer'
import { getAllSurahs, type SurahMeta } from '@/lib/quran-data'
import type { QuranContentResult, QuranVerse } from '@/lib/quran/types'
import styles from './tajweed.module.css'

type ReadingSupport = 'both' | 'translation' | 'transliteration' | 'none'

interface QuranApiPayload extends QuranContentResult<QuranVerse[]> {
  success: boolean
  error?: string
}

function safeNumber(value: string | null, fallback: number, maximum: number) {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= maximum
    ? parsed
    : fallback
}

function TajweedContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [surahs, setSurahs] = useState<SurahMeta[]>([])
  const [selectedSurah, setSelectedSurah] = useState(() =>
    safeNumber(searchParams.get('surah'), 1, 114),
  )
  const [selectedAyah, setSelectedAyah] = useState(() =>
    safeNumber(searchParams.get('ayah'), 1, 286),
  )
  const [verses, setVerses] = useState<QuranVerse[]>([])
  const [loading, setLoading] = useState(true)
  const [warning, setWarning] = useState('')
  const [reciter, setReciter] = useState<ReciterId>('alafasy')
  const [readingSupport, setReadingSupport] =
    useState<ReadingSupport>('both')

  const surah = surahs.find(item => item.id === selectedSurah)
  const currentVerse = verses.find(verse => verse.verseNumber === selectedAyah)
  const previousTarget = useMemo(() => {
    if (!surah || surahs.length !== 114) return null
    if (selectedAyah > 1) {
      return { surahId: selectedSurah, ayahNumber: selectedAyah - 1 }
    }
    if (selectedSurah === 1) return null
    const previousSurah = surahs[selectedSurah - 2]
    return {
      surahId: previousSurah.id,
      ayahNumber: previousSurah.ayahCount,
    }
  }, [selectedAyah, selectedSurah, surah, surahs])
  const nextTarget = useMemo(() => {
    if (!surah || surahs.length !== 114) return null
    if (selectedAyah < surah.ayahCount) {
      return { surahId: selectedSurah, ayahNumber: selectedAyah + 1 }
    }
    if (selectedSurah === 114) return null
    return { surahId: selectedSurah + 1, ayahNumber: 1 }
  }, [selectedAyah, selectedSurah, surah, surahs.length])

  useEffect(() => {
    getAllSurahs().then(setSurahs)
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const savedReciter = localStorage.getItem(QURAN_RECITER_KEY)
      if (['alafasy', 'abdul-basit', 'husary'].includes(savedReciter ?? '')) {
        setReciter(savedReciter as ReciterId)
      }
      const savedSupport = localStorage.getItem('ayahnest-tajweed-support')
      if (
        ['both', 'translation', 'transliteration', 'none'].includes(
          savedSupport ?? '',
        )
      ) {
        setReadingSupport(savedSupport as ReadingSupport)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const frame = requestAnimationFrame(() => {
      setLoading(true)
      setWarning('')
      fetch(
        `/api/quran/verses?chapter=${selectedSurah}&words=true&translations=20&mushaf=19`,
        { signal: controller.signal },
      )
        .then(async response => {
          const payload = (await response.json()) as QuranApiPayload
          if (!response.ok || !payload.success) {
            throw new Error(payload.error || 'Tajweed content is unavailable.')
          }
          setVerses(payload.data)
          setWarning(payload.warnings[0] ?? '')
        })
        .catch(error => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setVerses([])
          setWarning(
            'Tajweed colours could not be loaded. Check your connection and try again.',
          )
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    })

    return () => {
      cancelAnimationFrame(frame)
      controller.abort()
    }
  }, [selectedSurah])

  function openAyah(target: { surahId: number; ayahNumber: number } | null) {
    if (!target) return
    setSelectedSurah(target.surahId)
    setSelectedAyah(target.ayahNumber)
    router.replace(
      `/tajweed?surah=${target.surahId}&ayah=${target.ayahNumber}`,
      { scroll: false },
    )
  }

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div>
          <p>
            <Sparkles size={14} aria-hidden="true" />
            Tajweed learning
          </p>
          <h1>See the rule. Hear the word.</h1>
          <span>
            Read colour-coded Qur’an text and tap any word to hear its
            pronunciation in context.
          </span>
        </div>
        <Link
          href={`/recite?surah=${selectedSurah}&ayah=${selectedAyah}`}
          className={styles.practiceLink}
        >
          <Mic size={16} aria-hidden="true" />
          Practise this āyah
        </Link>
      </header>

      <section className={styles.controls} aria-label="Choose a Tajweed lesson">
        <label>
          <span>Sūrah</span>
          <select
            value={selectedSurah}
            aria-label="Choose a sūrah for Tajweed"
            onChange={event =>
              openAyah({ surahId: Number(event.target.value), ayahNumber: 1 })
            }
          >
            {surahs.map(item => (
              <option key={item.id} value={item.id}>
                {item.id}. {item.nameEn} — {item.nameTrans}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Āyah</span>
          <select
            value={selectedAyah}
            aria-label="Choose an āyah for Tajweed"
            onChange={event =>
              openAyah({
                surahId: selectedSurah,
                ayahNumber: Number(event.target.value),
              })
            }
          >
            {Array.from(
              { length: surah?.ayahCount ?? 1 },
              (_, index) => index + 1,
            ).map(number => (
              <option key={number} value={number}>
                Ayah {number}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Reading support</span>
          <select
            value={readingSupport}
            aria-label="Choose Tajweed reading support"
            onChange={event => {
              const support = event.target.value as ReadingSupport
              setReadingSupport(support)
              localStorage.setItem('ayahnest-tajweed-support', support)
            }}
          >
            <option value="both">Transliteration + translation</option>
            <option value="translation">Translation only</option>
            <option value="transliteration">Transliteration only</option>
            <option value="none">Arabic only</option>
          </select>
        </label>
      </section>

      <nav className={styles.navigator} aria-label="Move between Tajweed ayat">
        <button
          type="button"
          onClick={() => openAyah(previousTarget)}
          disabled={!previousTarget || loading}
        >
          <ChevronLeft size={17} aria-hidden="true" />
          Previous āyah
        </button>
        <span>
          {surah?.nameEn ?? 'Loading'} · Āyah {selectedAyah}
          {surah ? ` of ${surah.ayahCount}` : ''}
        </span>
        <button
          type="button"
          onClick={() => openAyah(nextTarget)}
          disabled={!nextTarget || loading}
        >
          Next āyah
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </nav>

      <section className={styles.lesson} aria-live="polite">
        <div className={styles.lessonHeading}>
          <div>
            <span>{surah?.nameEn}</span>
            <h2>Āyah {selectedAyah}</h2>
          </div>
          <p>
            <Headphones size={15} aria-hidden="true" />
            Every Arabic word is a pronunciation button
          </p>
        </div>

        {loading ? (
          <p className={styles.loading}>Preparing Tajweed colours and word audio…</p>
        ) : currentVerse ? (
          <>
            <InteractiveAyah
              verse={currentVerse}
              script="tajweed"
              reciter={reciter}
              className={styles.interactiveAyah}
            />

            {(readingSupport === 'both' ||
              readingSupport === 'transliteration') && (
              <p className={styles.transliteration}>
                {currentVerse.transliteration}
              </p>
            )}
            {(readingSupport === 'both' ||
              readingSupport === 'translation') && (
              <p className={styles.translation}>
                {currentVerse.translations[0]?.text}
              </p>
            )}

            <QuranAudioPlayer
              compact
              showFollowText={false}
              showQueueControls={false}
              onReciterChange={setReciter}
              onPlaybackStart={() =>
                window.dispatchEvent(
                  new CustomEvent('ayahnest-stop-word-audio'),
                )
              }
              title={`${surah?.nameEn ?? 'Selected sūrah'} · Āyah ${selectedAyah}`}
              verses={[
                {
                  surahId: selectedSurah,
                  ayahNumber: selectedAyah,
                  text: currentVerse.textUthmani,
                },
              ]}
            />
          </>
        ) : (
          <p className={styles.error}>
            This Tajweed lesson could not be loaded. Please try another āyah or
            refresh the page.
          </p>
        )}

        {warning && <p className={styles.warning}>{warning}</p>}
      </section>

      <nav
        className={`${styles.navigator} ${styles.bottomNavigator}`}
        aria-label="Continue Tajweed learning"
      >
        <button
          type="button"
          onClick={() => openAyah(previousTarget)}
          disabled={!previousTarget || loading}
        >
          <ChevronLeft size={17} aria-hidden="true" />
          Previous
        </button>
        <span>Move through the Qur’an one āyah at a time</span>
        <button
          type="button"
          onClick={() => openAyah(nextTarget)}
          disabled={!nextTarget || loading}
        >
          Next āyah
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      </nav>

      <p className={styles.scopeNote}>
        Tajweed colours and reference audio support learning. They do not assess
        your makhārij and do not replace correction from a qualified teacher.
        Qur’an text, glyphs and audio are supplied by Quran Foundation/Quran.com.
      </p>
    </div>
  )
}

export default function TajweedPage() {
  return (
    <Suspense fallback={<div className={styles.loading}>Opening Tajweed learning…</div>}>
      <TajweedContent />
    </Suspense>
  )
}
