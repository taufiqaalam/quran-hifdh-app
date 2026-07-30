'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Headphones,
  Languages,
  Search,
  Sparkles,
  Volume2,
} from 'lucide-react'
import QuranAudioPlayer, {
  QURAN_RECITER_KEY,
  type ReciterId,
} from '@/components/quran/QuranAudioPlayer'
import type {
  QuranChapter,
  QuranContentResult,
  QuranSearchResponse,
  QuranSource,
  QuranVerse,
  QuranWord,
} from '@/lib/quran/types'
import styles from './reader.module.css'

type NavigationMode = 'chapter' | 'juz' | 'page' | 'hizb' | 'rub'
type ScriptMode = 'uthmani' | 'indopak' | 'tajweed'

interface ApiPayload<T> extends QuranContentResult<T> {
  success: boolean
  error?: string
}

interface VerseTiming {
  verseKey: string
  segments: [number, number, number][]
}

interface TimingData {
  audioUrl: string
  timestamps: VerseTiming[]
}

const READER_PREFERENCES_KEY = 'ayahnest-reader-preferences'
const RECITER_NAMES: Record<ReciterId, string> = {
  alafasy: 'Mishary Rashid Alafasy',
  'abdul-basit': 'Abdul Basit Abdus Samad',
  husary: 'Mahmoud Khalil Al-Husary',
}
const NAVIGATION_LIMITS: Record<NavigationMode, number> = {
  chapter: 114,
  juz: 30,
  page: 604,
  hizb: 60,
  rub: 240,
}

async function apiJson<T>(url: string, signal?: AbortSignal): Promise<ApiPayload<T>> {
  const response = await fetch(url, { signal })
  const payload = (await response.json()) as ApiPayload<T>
  if (!response.ok || !payload.success) {
    throw new Error(payload.error || 'The Qur’an content could not be loaded.')
  }
  return payload
}

function scriptText(verse: QuranVerse, mode: ScriptMode): string {
  if (mode === 'indopak') return verse.textIndopak || verse.textUthmani
  if (mode === 'tajweed') return verse.textTajweed || verse.textQpcHafs || verse.textUthmani
  return verse.textQpcHafs || verse.textUthmani
}

function navigationLabel(mode: NavigationMode): string {
  if (mode === 'chapter') return 'Sūrah'
  if (mode === 'rub') return 'Rub el Hizb'
  return mode[0].toUpperCase() + mode.slice(1)
}

function wordKey(word: QuranWord): string {
  return word.location || String(word.id)
}

function wordText(word: QuranWord, mode: ScriptMode): string {
  if (mode === 'indopak') return word.textIndopak || word.textUthmani
  return word.textQpcHafs || word.textUthmani
}

function TajweedWords({
  words,
  onWordClick,
  activeWord,
}: {
  words: QuranWord[]
  onWordClick?: (word: QuranWord) => void
  activeWord?: string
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
            : undefined
          const fontFamily = word.pageNumber
            ? `"QCF-Tajweed-${word.pageNumber}", var(--font-indopak), serif`
            : 'var(--font-indopak), serif'

          if (onWordClick && word.charType !== 'end') {
            return (
              <button
                key={wordKey(word)}
                type="button"
                className={`${styles.pronunciationWord} ${styles.tajweedWordButton} ${qcfClass ?? ''} ${
                  activeWord === wordKey(word) ? styles.playingWord : ''
                }`}
                style={{ fontFamily }}
                onClick={() => onWordClick(word)}
                aria-label={`Play word ${word.position} with the selected reciter`}
              >
                {content}
              </button>
            )
          }

          return (
            <span
              key={wordKey(word)}
              className={qcfClass}
              style={{ fontFamily }}
            >
              {content}{' '}
            </span>
          )
        })}
      </span>
    </>
  )
}

function PronunciationWords({
  words,
  mode,
  activeWord,
  onWordClick,
}: {
  words: QuranWord[]
  mode: ScriptMode
  activeWord: string
  onWordClick: (word: QuranWord) => void
}) {
  return (
    <span className={styles.pronunciationWords}>
      {words.map(word =>
        word.charType === 'end' ? (
          <span key={wordKey(word)} className={styles.verseEnd}>
            {wordText(word, mode)}
          </span>
        ) : (
          <button
            key={wordKey(word)}
            type="button"
            className={`${styles.pronunciationWord} ${
              activeWord === wordKey(word) ? styles.playingWord : ''
            }`}
            onClick={() => onWordClick(word)}
            aria-label={`Play word ${word.position} with the selected reciter`}
          >
            {wordText(word, mode)}
          </button>
        ),
      )}
    </span>
  )
}

export default function ReadPage() {
  const pendingPosition = useRef<'start' | 'end' | number | null>(null)
  const wordAudio = useRef<HTMLAudioElement>(null)
  const wordAudioStopAt = useRef(Number.POSITIVE_INFINITY)
  const timingCache = useRef(new Map<string, Promise<TimingData | null>>())
  const [chapters, setChapters] = useState<QuranChapter[]>([])
  const [mode, setMode] = useState<NavigationMode>('chapter')
  const [selection, setSelection] = useState(1)
  const [script, setScript] = useState<ScriptMode>('uthmani')
  const [showMeaning, setShowMeaning] = useState(true)
  const [showWordHelp, setShowWordHelp] = useState(false)
  const [wordReciter, setWordReciter] = useState<ReciterId>('alafasy')
  const [activeWord, setActiveWord] = useState('')
  const [wordStatus, setWordStatus] = useState('')
  const [verses, setVerses] = useState<QuranVerse[]>([])
  const [activeVerseIndex, setActiveVerseIndex] = useState(0)
  const [source, setSource] = useState<QuranSource | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<QuranSearchResponse | null>(null)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    apiJson<QuranChapter[]>('/api/quran/chapters', controller.signal)
      .then(payload => setChapters(payload.data))
      .catch(loadError =>
        setError(loadError instanceof Error ? loadError.message : 'Could not load chapters.'),
      )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = window.localStorage.getItem(READER_PREFERENCES_KEY)
      if (saved) {
        try {
          const preferences = JSON.parse(saved) as {
            script?: ScriptMode
            showMeaning?: boolean
            showWordHelp?: boolean
          }
          if (['uthmani', 'indopak', 'tajweed'].includes(preferences.script ?? '')) {
            setScript(preferences.script as ScriptMode)
          }
          if (typeof preferences.showMeaning === 'boolean') {
            setShowMeaning(preferences.showMeaning)
          }
          if (typeof preferences.showWordHelp === 'boolean') {
            setShowWordHelp(preferences.showWordHelp)
          }
        } catch {
          window.localStorage.removeItem(READER_PREFERENCES_KEY)
        }
      }
      const savedReciter = window.localStorage.getItem(QURAN_RECITER_KEY)
      if (['alafasy', 'abdul-basit', 'husary'].includes(savedReciter ?? '')) {
        setWordReciter(savedReciter as ReciterId)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  function savePreferences(
    nextScript: ScriptMode,
    nextShowMeaning: boolean,
    nextShowWordHelp: boolean,
  ) {
    window.localStorage.setItem(
      READER_PREFERENCES_KEY,
      JSON.stringify({
        script: nextScript,
        showMeaning: nextShowMeaning,
        showWordHelp: nextShowWordHelp,
      }),
    )
  }

  const loadVerses = useCallback(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    const params = new URLSearchParams({
      [mode]: String(selection),
      words: 'true',
      translations: '131',
      ...(script === 'tajweed' ? { mushaf: '19' } : {}),
    })

    apiJson<QuranVerse[]>(`/api/quran/verses?${params}`, controller.signal)
      .then(payload => {
        setVerses(payload.data)
        setSource(payload.source)
        setWarnings(payload.warnings)
        setActiveVerseIndex(current => {
          const requested = pendingPosition.current
          pendingPosition.current = null
          if (requested === 'end') return Math.max(0, payload.data.length - 1)
          if (requested === 'start') return 0
          if (typeof requested === 'number') {
            const requestedIndex = payload.data.findIndex(
              verse => verse.verseNumber === requested,
            )
            if (requestedIndex >= 0) return requestedIndex
          }
          return Math.min(current, Math.max(0, payload.data.length - 1))
        })
      })
      .catch(loadError =>
        setError(loadError instanceof Error ? loadError.message : 'Could not load verses.'),
      )
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [mode, script, selection])

  useEffect(() => {
    const frame = requestAnimationFrame(() => loadVerses())
    return () => cancelAnimationFrame(frame)
  }, [loadVerses])

  const activeVerse = verses[activeVerseIndex] ?? null
  const activeChapter = useMemo(
    () =>
      chapters.find(
        chapter =>
          chapter.id ===
          (mode === 'chapter' ? selection : activeVerse?.chapterId),
      ) ?? null,
    [activeVerse?.chapterId, chapters, mode, selection],
  )
  const tajweedAvailable = Boolean(
    activeVerse?.words.some(word => word.qcfCode || word.textTajweed),
  )
  const progress = verses.length
    ? Math.round(((activeVerseIndex + 1) / verses.length) * 100)
    : 0
  const canMovePrevious = activeVerseIndex > 0 || selection > 1
  const canMoveNext =
    activeVerseIndex < verses.length - 1 || selection < NAVIGATION_LIMITS[mode]

  function changeSelection(nextMode: NavigationMode, nextSelection: number) {
    stopWordPronunciation()
    pendingPosition.current = 'start'
    setMode(nextMode)
    setSelection(nextSelection)
    setActiveVerseIndex(0)
  }

  function movePrevious() {
    stopWordPronunciation()
    if (activeVerseIndex > 0) {
      setActiveVerseIndex(index => index - 1)
      return
    }
    if (selection > 1) {
      pendingPosition.current = 'end'
      setSelection(value => value - 1)
    }
  }

  function moveNext() {
    stopWordPronunciation()
    if (activeVerseIndex < verses.length - 1) {
      setActiveVerseIndex(index => index + 1)
      return
    }
    if (selection < NAVIGATION_LIMITS[mode]) {
      pendingPosition.current = 'start'
      setSelection(value => value + 1)
    }
  }

  function chooseScript(nextScript: ScriptMode) {
    stopWordPronunciation()
    setScript(nextScript)
    savePreferences(nextScript, showMeaning, showWordHelp)
  }

  function toggleMeaning() {
    setShowMeaning(current => {
      savePreferences(script, !current, showWordHelp)
      return !current
    })
  }

  function toggleWordHelp() {
    stopWordPronunciation()
    setShowWordHelp(current => {
      savePreferences(script, showMeaning, !current)
      return !current
    })
  }

  function stopWordPronunciation() {
    wordAudio.current?.pause()
    wordAudioStopAt.current = Number.POSITIVE_INFINITY
    setActiveWord('')
    setWordStatus('')
  }

  function handleWordReciterChange(nextReciter: ReciterId) {
    stopWordPronunciation()
    setWordReciter(nextReciter)
  }

  async function getTimingData(reciter: ReciterId, chapterId: number) {
    const cacheKey = `${reciter}:${chapterId}`
    const cached = timingCache.current.get(cacheKey)
    if (cached) return cached

    const request = fetch(
      `/api/quran/audio-timing?reciter=${reciter}&surah=${chapterId}`,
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
    if (audio.src === absoluteUrl && audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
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
    const audio = wordAudio.current
    if (!audio || !activeVerse) return
    const key = wordKey(word)

    if (activeWord === key && !audio.paused) {
      stopWordPronunciation()
      return
    }

    document.querySelectorAll('audio').forEach(item => item.pause())
    setActiveWord(key)
    setWordStatus(`Preparing ${RECITER_NAMES[wordReciter]}…`)

    try {
      const timing = await getTimingData(wordReciter, activeVerse.chapterId)
      const verseTiming = timing?.timestamps.find(
        item => item.verseKey === activeVerse.verseKey,
      )
      const segment =
        verseTiming?.segments.find(item => item[0] === word.position) ??
        verseTiming?.segments[word.position - 1]

      if (timing?.audioUrl && segment) {
        await loadAudioSource(audio, timing.audioUrl)
        audio.currentTime = segment[1] / 1000
        wordAudioStopAt.current = segment[2] / 1000
        setWordStatus(`${RECITER_NAMES[wordReciter]} · word ${word.position}`)
        await audio.play()
        return
      }

      if (word.audioUrl) {
        await loadAudioSource(audio, word.audioUrl)
        audio.currentTime = 0
        wordAudioStopAt.current = Number.POSITIVE_INFINITY
        setWordStatus('Reference word pronunciation')
        await audio.play()
        return
      }

      throw new Error('Word pronunciation is unavailable.')
    } catch {
      wordAudioStopAt.current = Number.POSITIVE_INFINITY
      setActiveWord('')
      setWordStatus('Pronunciation is unavailable for this word.')
    }
  }

  async function submitSearch(event: React.FormEvent) {
    event.preventDefault()
    const query = searchQuery.trim()
    if (query.length < 2) return
    setSearching(true)
    setError('')
    try {
      const payload = await apiJson<QuranSearchResponse>(
        `/api/quran/search?q=${encodeURIComponent(query)}&translations=131`,
      )
      setSearchResults(payload.data)
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : 'Search failed.')
    } finally {
      setSearching(false)
    }
  }

  function openSearchResult(verseKey: string) {
    const [chapterNumber, ayahNumber] = verseKey.split(':').map(Number)
    if (!chapterNumber || !ayahNumber) return

    stopWordPronunciation()
    if (mode === 'chapter' && selection === chapterNumber) {
      const verseIndex = verses.findIndex(verse => verse.verseNumber === ayahNumber)
      if (verseIndex >= 0) setActiveVerseIndex(verseIndex)
    } else {
      pendingPosition.current = ayahNumber
      setMode('chapter')
      setSelection(chapterNumber)
    }
    setSearchResults(null)
    setSearchQuery('')
  }

  return (
    <div className={styles.page}>
      <header className={styles.focusHeader}>
        <div>
          <span>Hifdh reader</span>
          <h1>One āyah at a time</h1>
          <p>Listen, follow, repeat, then practise from memory.</p>
        </div>
        {activeVerse && (
          <Link
            className={styles.primaryPractice}
            href={`/recite?surah=${activeVerse.chapterId}&ayah=${activeVerse.verseNumber}`}
          >
            <Volume2 size={17} aria-hidden="true" />
            Practise this āyah
          </Link>
        )}
      </header>

      <section className={styles.focusControls} aria-label="Hifdh reader controls">
        <label className={styles.surahPicker}>
          <span>Sūrah</span>
          <select
            value={activeChapter?.id ?? selection}
            onChange={event => changeSelection('chapter', Number(event.target.value))}
            aria-label="Choose a surah"
          >
            {chapters.map(chapter => (
              <option key={chapter.id} value={chapter.id}>
                {chapter.id}. {chapter.nameSimple}
              </option>
            ))}
          </select>
        </label>

        <label className={styles.ayahPicker}>
          <span>Āyah</span>
          <select
            value={activeVerseIndex}
            onChange={event => {
              stopWordPronunciation()
              setActiveVerseIndex(Number(event.target.value))
            }}
            aria-label="Choose an ayah"
            disabled={verses.length === 0}
          >
            {verses.map((verse, index) => (
              <option key={verse.verseKey} value={index}>
                {verse.verseNumber} of {verses.length}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.scriptTabs} aria-label="Qur’an display">
          {([
            ['uthmani', 'Uthmani'],
            ['indopak', 'Indo-Pak'],
            ['tajweed', 'Tajweed'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={script === value ? styles.activeTab : ''}
              onClick={() => chooseScript(value)}
              aria-pressed={script === value}
            >
              {value === 'tajweed' && <Sparkles size={14} aria-hidden="true" />}
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`${styles.meaningToggle} ${showWordHelp ? styles.toggleActive : ''}`}
          onClick={toggleWordHelp}
          aria-pressed={showWordHelp}
        >
          <Headphones size={15} aria-hidden="true" />
          Word help
        </button>

        <button
          type="button"
          className={`${styles.meaningToggle} ${showMeaning ? styles.toggleActive : ''}`}
          onClick={toggleMeaning}
          aria-pressed={showMeaning}
        >
          <Languages size={15} aria-hidden="true" />
          Meaning
        </button>
      </section>

      <div className={styles.progressTrack} aria-label={`${progress}% through this selection`}>
        <span style={{ width: `${progress}%` }} />
      </div>

      {warnings.map(warning => (
        <p key={warning} className={styles.warning}>{warning}</p>
      ))}
      {script === 'tajweed' && !tajweedAvailable && !loading && (
        <p className={styles.warning}>
          Tajweed colours are temporarily unavailable. The verified Uthmani text is
          shown instead.
        </p>
      )}
      {error && <div className={styles.error}>{error}</div>}
      {loading && <div className={styles.loading}>Preparing your āyah…</div>}

      {!loading && !error && activeVerse && (
        <main className={styles.focusWorkspace}>
          <div className={styles.contextRow}>
            <div>
              <span>
                {activeChapter?.nameSimple ?? `Sūrah ${activeVerse.chapterId}`}
              </span>
              <strong>
                Āyah {activeVerse.verseNumber}
                <small> · Juz {activeVerse.juzNumber || '—'}</small>
              </strong>
            </div>
            <span>{activeVerseIndex + 1} / {verses.length}</span>
          </div>

          <article className={styles.ayahCanvas}>
            {showWordHelp && (
              <div className={styles.wordHelpBar} role="status">
                <span>
                  <Headphones size={15} aria-hidden="true" />
                  Tap any word to hear it
                </span>
                <strong>
                  {wordStatus || `${RECITER_NAMES[wordReciter]} selected`}
                </strong>
              </div>
            )}

            <div
              className={`${styles.arabic} ${script === 'indopak' ? styles.indopak : ''}`}
              lang="ar"
              dir="rtl"
              translate="no"
            >
              {script === 'tajweed' && tajweedAvailable && activeVerse.words.length ? (
                <TajweedWords
                  words={activeVerse.words}
                  onWordClick={showWordHelp ? playWord : undefined}
                  activeWord={activeWord}
                />
              ) : showWordHelp && activeVerse.words.length ? (
                <PronunciationWords
                  words={activeVerse.words}
                  mode={script}
                  activeWord={activeWord}
                  onWordClick={playWord}
                />
              ) : (
                scriptText(activeVerse, script)
              )}
            </div>

            {script === 'tajweed' && (
              <details className={styles.tajweedHelp}>
                <summary>Tajweed colour guide</summary>
                <p>
                  Colours mark supported rules such as madd, ghunnah, qalqalah,
                  ikhfa and idgham. Keep the same reciter selected below while
                  switching between display styles.
                </p>
              </details>
            )}

            <QuranAudioPlayer
              compact
              showFollowText={false}
              showQueueControls={false}
              onReciterChange={handleWordReciterChange}
              onPlaybackStart={stopWordPronunciation}
              title={`${activeChapter?.nameSimple ?? 'Qur’an'} · Āyah ${activeVerse.verseNumber}`}
              verses={[
                {
                  surahId: activeVerse.chapterId,
                  ayahNumber: activeVerse.verseNumber,
                  text: activeVerse.textQpcHafs || activeVerse.textUthmani,
                },
              ]}
            />

            <audio
              ref={wordAudio}
              preload="metadata"
              onTimeUpdate={event => {
                if (
                  Number.isFinite(wordAudioStopAt.current) &&
                  event.currentTarget.currentTime >= wordAudioStopAt.current - 0.025
                ) {
                  event.currentTarget.pause()
                  wordAudioStopAt.current = Number.POSITIVE_INFINITY
                  setActiveWord('')
                }
              }}
              onEnded={() => {
                wordAudioStopAt.current = Number.POSITIVE_INFINITY
                setActiveWord('')
              }}
            />

            {showMeaning && activeVerse.translations.length > 0 && (
              <section className={styles.meaning}>
                <span>
                  {activeVerse.translations[0].resourceName || 'English meaning'}
                </span>
                <p translate="no">{activeVerse.translations[0].text}</p>
              </section>
            )}
          </article>

          <nav className={styles.ayahNavigation} aria-label="Move between ayat">
            <button type="button" onClick={movePrevious} disabled={!canMovePrevious}>
              <ChevronLeft size={18} aria-hidden="true" />
              <span>Previous</span>
            </button>
            <Link href={`/recite?surah=${activeVerse.chapterId}&ayah=${activeVerse.verseNumber}`}>
              <Volume2 size={17} aria-hidden="true" />
              Recite from memory
            </Link>
            <button type="button" onClick={moveNext} disabled={!canMoveNext}>
              <span>Next āyah</span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </nav>
        </main>
      )}

      <details className={styles.findPanel}>
        <summary>
          <Compass size={17} aria-hidden="true" />
          Find another passage
          <span>Search or browse by juz, page, hizb and rub</span>
        </summary>
        <div className={styles.findContent}>
          <form className={styles.search} onSubmit={submitSearch}>
            <Search size={17} aria-hidden="true" />
            <input
              value={searchQuery}
              onChange={event => setSearchQuery(event.target.value)}
              placeholder="Search the Qur’an"
              aria-label="Search the Qur’an"
            />
            <button type="submit" disabled={searching || searchQuery.trim().length < 2}>
              {searching ? 'Searching…' : 'Search'}
            </button>
          </form>

          <div className={styles.browseControls}>
            <label>
              <span>Browse by</span>
              <select
                value={mode}
                onChange={event =>
                  changeSelection(event.target.value as NavigationMode, 1)
                }
              >
                <option value="chapter">Sūrah</option>
                <option value="juz">Juz</option>
                <option value="page">Page</option>
                <option value="hizb">Hizb</option>
                <option value="rub">Rub el Hizb</option>
              </select>
            </label>
            <label>
              <span>{navigationLabel(mode)}</span>
              <select
                value={selection}
                onChange={event => changeSelection(mode, Number(event.target.value))}
              >
                {Array.from(
                  { length: NAVIGATION_LIMITS[mode] },
                  (_, index) => index + 1,
                ).map(value => (
                  <option key={value} value={value}>
                    {mode === 'chapter'
                      ? `${value}. ${
                          chapters.find(chapter => chapter.id === value)?.nameSimple ??
                          'Sūrah'
                        }`
                      : value}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {searchResults && (
            <section className={styles.searchResults}>
              <header>
                <strong>{searchResults.total} results</strong>
                <button type="button" onClick={() => setSearchResults(null)}>
                  Close
                </button>
              </header>
              {searchResults.results.map(result => (
                <button
                  key={result.verseKey}
                  type="button"
                  className={styles.searchResult}
                  onClick={() => openSearchResult(result.verseKey)}
                >
                  <span>{result.chapterName || 'Qur’an'} · {result.verseKey}</span>
                  <strong lang="ar" dir="rtl" translate="no">{result.text}</strong>
                  {result.translation && <small translate="no">{result.translation}</small>}
                </button>
              ))}
            </section>
          )}
        </div>
      </details>

      {source && (
        <footer className={styles.sourceLine}>
          <span>
            {source.degraded ? 'Verified offline fallback' : 'Qur’an content from'}
            {' '}{source.label}
          </span>
          <Link href="/sources">Sources and limitations</Link>
        </footer>
      )}
    </div>
  )
}
