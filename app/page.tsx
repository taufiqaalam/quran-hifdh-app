'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { BookOpenText, Headphones, Mic } from 'lucide-react'
import { getAllSurahs, QURAN_SOURCES, type SurahMeta } from '@/lib/quran-data'
import { getTotalSessions } from '@/lib/store'
import { trackEvent } from '@/lib/analytics/events'
import VirtualTeacher from '@/components/teacher/VirtualTeacher'
import styles from './dashboard.module.css'

export default function Dashboard() {
  const [surahs, setSurahs] = useState<SurahMeta[]>([])
  const [totalSessions, setTotalSessions] = useState(0)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    getAllSurahs()
      .then(data => {
        setSurahs(data)
        setTotalSessions(getTotalSessions())
      })
      .finally(() => setLoading(false))

    trackEvent('app_opened', { route: '/' })
  }, [])

  const filteredSurahs = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return surahs

    return surahs.filter(surah =>
      `${surah.id} ${surah.nameEn} ${surah.nameTrans} ${surah.nameAr}`
        .toLowerCase()
        .includes(normalized),
    )
  }, [query, surahs])

  if (loading) {
    return (
      <div className={styles.loadingShell} aria-label="Loading AyahNest">
        <div className={styles.loadingHero} />
        <div className={styles.loadingGrid}>
          <span />
          <span />
          <span />
        </div>
      </div>
    )
  }

  return (
    <div className={styles.dashboard}>
      <section className={styles.welcome}>
        <div>
          <p className={styles.eyebrow}>Welcome to AyahNest</p>
          <h1>A calmer way to practise the Qur’an</h1>
          <p className={styles.intro}>
            Choose a sūrah, listen to a trusted reciter, then practise one āyah,
            a range, or the whole sūrah.
          </p>
        </div>
        <p className={`${styles.bismillah} quran-text`} lang="ar" dir="rtl">
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>
      </section>

      <VirtualTeacher
        variant="home"
        className={styles.noorSpotlight}
        state={totalSessions === 0 ? 'welcome' : 'ready_to_begin'}
        showAction
        actionLabel="Start reciting"
        onAction={() => window.location.assign('/recite')}
        secondaryActionLabel="See how it works"
        onSecondaryAction={() => window.location.assign('/how-it-works')}
        contextOverride={{ totalSessions }}
      />

      <section className={styles.coreFlow} aria-labelledby="core-flow-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Simple by design</p>
            <h2 id="core-flow-heading">One workspace for your Hifdh</h2>
          </div>
          <p className={styles.sectionIntro}>
            Everything you need for a focused practice session—without the clutter.
          </p>
        </div>

        <div className={styles.flowGrid}>
          <Link href="/recite" className={styles.flowCard}>
            <span><BookOpenText size={21} aria-hidden="true" /></span>
            <small>Step 1</small>
            <strong>Choose your passage</strong>
            <p>Select a sūrah and āyah without leaving the Hifdh workspace.</p>
          </Link>
          <Link href="/recite?surah=78&ayah=1" className={styles.flowCard}>
            <span><Headphones size={21} aria-hidden="true" /></span>
            <small>Step 2</small>
            <strong>Listen with support</strong>
            <p>Choose the Arabic style, translation, transliteration or Tajweed word audio.</p>
          </Link>
          <Link href="/recite" className={`${styles.flowCard} ${styles.flowCardPrimary}`}>
            <span><Mic size={21} aria-hidden="true" /></span>
            <small>Step 3</small>
            <strong>Record and check</strong>
            <p>Record one āyah, a range or a whole sūrah and receive simple textual feedback.</p>
          </Link>
        </div>

        <div className={styles.flowAction}>
          <Link href="/recite">
            <Mic size={17} aria-hidden="true" />
            Open Hifdh workspace
          </Link>
          <Link href="/how-it-works">
            View the simple guide <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className={styles.library} aria-labelledby="surah-library-heading">
        <div className={styles.libraryHeading}>
          <div>
            <p className={styles.eyebrow}>Qur’an library</p>
            <h2 id="surah-library-heading">Choose a sūrah</h2>
            <p>Choose any sūrah and begin in the same listening and recording workspace.</p>
          </div>
          <label className={styles.searchBox}>
            <span className="sr-only">Search surahs</span>
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search by name or number"
            />
          </label>
        </div>

        <div className={styles.surahGrid}>
          {filteredSurahs.map(surah => (
            <Link
              key={surah.id}
              href={`/recite?surah=${surah.id}&ayah=1`}
              className={styles.surahCard}
            >
              <span className={styles.surahNumber}>{surah.id}</span>
              <span className={styles.surahNames}>
                <strong>{surah.nameEn}</strong>
                <small>{surah.nameTrans}</small>
                <small>{surah.ayahCount} ayat · {surah.revelationType}</small>
              </span>
              <span className={`${styles.surahArabic} quran-text`} lang="ar" dir="rtl">
                {surah.nameAr.replace(/^سُورَةُ\s*/u, '')}
              </span>
            </Link>
          ))}
        </div>

        {filteredSurahs.length === 0 && (
          <p className={styles.emptySearch}>No sūrah matches “{query}”.</p>
        )}

        <div className={styles.sourceNote}>
          <span aria-hidden="true">◈</span>
          <p>
            Arabic: <strong>Indo-Pak</strong> · Transliteration: <strong>English Transliteration</strong> ·
            Meaning: <strong>{QURAN_SOURCES.translationName}</strong> — sourced from{' '}
            <a href={QURAN_SOURCES.providerUrl} target="_blank" rel="noreferrer">
              {QURAN_SOURCES.provider}
            </a>.
          </p>
        </div>
      </section>
    </div>
  )
}
