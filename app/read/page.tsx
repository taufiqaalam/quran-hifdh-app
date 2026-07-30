'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { BookOpen, Headphones, RotateCcw, Search, Volume2 } from 'lucide-react'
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

function WordButton({ word }: { word: QuranWord }) {
  if (!word.audioUrl) {
    return <span className={styles.word}>{word.textQpcHafs || word.textUthmani}</span>
  }
  return (
    <button
      type="button"
      className={styles.wordButton}
      title={`Play pronunciation for word ${word.position}`}
      aria-label={`Play word ${word.position} pronunciation`}
      onClick={() => {
        const audio = new Audio(word.audioUrl ?? '')
        void audio.play()
      }}
    >
      {word.textQpcHafs || word.textUthmani}
    </button>
  )
}

function TajweedWords({ words }: { words: QuranWord[] }) {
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
        {words.map(word => (
          <span
            key={word.location || word.id}
            className={word.pageNumber ? `qcf-tajweed-${word.pageNumber}` : undefined}
            style={{
              fontFamily: word.pageNumber
                ? `"QCF-Tajweed-${word.pageNumber}", var(--font-indopak), serif`
                : 'var(--font-indopak), serif',
            }}
          >
            {word.charType === 'end'
              ? word.textQpcHafs || word.textUthmani
              : word.qcfCode ||
                word.textTajweed ||
                word.textQpcHafs ||
                word.textUthmani}{' '}
          </span>
        ))}
      </span>
    </>
  )
}

export default function ReadPage() {
  const [chapters, setChapters] = useState<QuranChapter[]>([])
  const [mode, setMode] = useState<NavigationMode>('chapter')
  const [selection, setSelection] = useState(1)
  const [script, setScript] = useState<ScriptMode>('uthmani')
  const [verses, setVerses] = useState<QuranVerse[]>([])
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
      })
      .catch(loadError =>
        setError(loadError instanceof Error ? loadError.message : 'Could not load verses.'),
      )
      .finally(() => setLoading(false))
  }, [mode, script, selection])

  useEffect(() => {
    const frame = requestAnimationFrame(() => loadVerses())
    return () => cancelAnimationFrame(frame)
  }, [loadVerses])

  const currentChapter = useMemo(
    () => (mode === 'chapter' ? chapters.find(item => item.id === selection) : null),
    [chapters, mode, selection],
  )
  const tajweedAvailable = verses.some(
    verse => verse.words.some(word => word.qcfCode || word.textTajweed),
  )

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
      setSource(payload.source)
      setWarnings(payload.warnings)
    } catch (searchError) {
      setError(searchError instanceof Error ? searchError.message : 'Search failed.')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div>
          <span className={styles.eyebrow}>Verified Qur’an reader</span>
          <h1>Read with clarity and context</h1>
          <p>
            Move by sūrah, juz, page, hizb or rub. Switch scripts, hear individual
            words where available, and use official visual Tajweed rendering.
          </p>
        </div>
        <BookOpen size={42} aria-hidden="true" />
      </section>

      <form className={styles.search} onSubmit={submitSearch}>
        <Search size={18} aria-hidden="true" />
        <input
          value={searchQuery}
          onChange={event => setSearchQuery(event.target.value)}
          placeholder="Search Arabic, translation, chapter or theme"
          aria-label="Search the Qur’an"
        />
        <button type="submit" disabled={searching || searchQuery.trim().length < 2}>
          {searching ? 'Searching…' : 'Search'}
        </button>
      </form>

      {searchResults && (
        <section className={styles.searchResults}>
          <div className={styles.sectionHeading}>
            <div>
              <span>Search results</span>
              <h2>{searchResults.total} matches for “{searchResults.query}”</h2>
            </div>
            <button type="button" onClick={() => setSearchResults(null)}>
              Close
            </button>
          </div>
          {searchResults.results.map(result => (
            <article key={result.verseKey} className={styles.searchResult}>
              <Link href={`/recite?surah=${result.verseKey.split(':')[0]}&ayah=${result.verseKey.split(':')[1]}`}>
                {result.chapterName || 'Qur’an'} · {result.verseKey}
              </Link>
              <p className={styles.arabic} lang="ar" dir="rtl" translate="no">
                {result.text}
              </p>
              {result.translation && <p translate="no">{result.translation}</p>}
            </article>
          ))}
        </section>
      )}

      <section className={styles.controls} aria-label="Reader controls">
        <div className={styles.controlGroup}>
          <label htmlFor="navigation-mode">Navigate by</label>
          <select
            id="navigation-mode"
            value={mode}
            onChange={event => {
              setMode(event.target.value as NavigationMode)
              setSelection(1)
            }}
          >
            <option value="chapter">Sūrah</option>
            <option value="juz">Juz</option>
            <option value="page">Page</option>
            <option value="hizb">Hizb</option>
            <option value="rub">Rub el Hizb</option>
          </select>
        </div>
        <div className={styles.controlGroup}>
          <label htmlFor="navigation-selection">
            {mode === 'chapter' ? 'Sūrah' : mode === 'rub' ? 'Rub' : mode}
          </label>
          <select
            id="navigation-selection"
            value={selection}
            onChange={event => setSelection(Number(event.target.value))}
          >
            {Array.from({ length: NAVIGATION_LIMITS[mode] }, (_, index) => index + 1).map(
              value => (
                <option key={value} value={value}>
                  {mode === 'chapter'
                    ? `${value}. ${chapters.find(item => item.id === value)?.nameSimple ?? 'Sūrah'}`
                    : value}
                </option>
              ),
            )}
          </select>
        </div>
        <div className={styles.scriptTabs} aria-label="Qur’an script">
          {(['uthmani', 'indopak', 'tajweed'] as const).map(value => (
            <button
              key={value}
              type="button"
              className={script === value ? styles.activeTab : ''}
              onClick={() => setScript(value)}
            >
              {value === 'uthmani'
                ? 'Uthmani'
                : value === 'indopak'
                  ? 'Indo-Pak'
                  : 'Tajweed'}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.readerHeader}>
        <div>
          <span>{mode === 'chapter' ? `Sūrah ${selection}` : `${mode} ${selection}`}</span>
          <h2>
            {currentChapter
              ? `${currentChapter.nameSimple} · ${currentChapter.nameTranslated}`
              : `${verses.length} āyāt`}
          </h2>
        </div>
        <button type="button" onClick={loadVerses}>
          <RotateCcw size={15} aria-hidden="true" /> Retry
        </button>
      </section>

      {source && (
        <aside className={source.degraded ? styles.degraded : styles.source}>
          <strong>{source.degraded ? 'Fallback mode' : 'Verified source'}</strong>
          <span>{source.label}</span>
          <Link href="/sources">Sources and limitations</Link>
        </aside>
      )}
      {warnings.map(warning => (
        <p key={warning} className={styles.warning}>{warning}</p>
      ))}
      {script === 'tajweed' && !tajweedAvailable && !loading && (
        <p className={styles.warning}>
          Official Tajweed font data is unavailable in local fallback mode. Uthmani
          text is shown until Quran Foundation credentials are configured.
        </p>
      )}
      {error && <div className={styles.error}>{error}</div>}
      {loading && <div className={styles.loading}>Loading verified Qur’an text…</div>}

      {!loading && !error && (
        <div className={styles.verses}>
          {verses.map(verse => (
            <article key={verse.verseKey} className={styles.verse}>
              <div className={styles.verseMeta}>
                <span>{verse.verseKey}</span>
                <span>Juz {verse.juzNumber || '—'} · Page {verse.pageNumber || '—'}</span>
              </div>
              <div
                className={`${styles.arabic} ${script === 'indopak' ? styles.indopak : ''}`}
                lang="ar"
                dir="rtl"
                translate="no"
              >
                {script === 'tajweed' && tajweedAvailable && verse.words.length ? (
                  <TajweedWords words={verse.words} />
                ) : (
                  scriptText(verse, script)
                )}
              </div>
              {verse.words.length > 0 && script !== 'tajweed' && (
                <div className={styles.wordAudio} dir="rtl">
                  <span><Headphones size={14} aria-hidden="true" /> Tap a word to hear it</span>
                  <div>
                    {verse.words.map(word => (
                      <WordButton key={word.location || word.id} word={word} />
                    ))}
                  </div>
                </div>
              )}
              {verse.translations.map(translation => (
                <div key={`${verse.verseKey}-${translation.resourceId}`} className={styles.translation}>
                  <span>{translation.resourceName || 'Translation'}</span>
                  <p translate="no">{translation.text}</p>
                </div>
              ))}
              {verse.tafsirs.map(tafsir => (
                <details key={`${verse.verseKey}-${tafsir.resourceId}`} className={styles.tafsir}>
                  <summary>{tafsir.resourceName || 'Tafsir'}</summary>
                  <p translate="no">{tafsir.text}</p>
                </details>
              ))}
              <div className={styles.verseActions}>
                <Link href={`/recite?surah=${verse.chapterId}&ayah=${verse.verseNumber}`}>
                  <Volume2 size={15} aria-hidden="true" /> Practise this āyah
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <aside className={styles.tajweedNote}>
        <strong>About Tajweed mode</strong>
        <p>
          Colours come from Quran Foundation’s official QCF Tajweed Mushaf rendering.
          They are a reading aid. AyahNest does not claim to detect madd, ghunnah,
          makhārij or other Tajweed correctness from your recording.
        </p>
      </aside>
    </div>
  )
}
