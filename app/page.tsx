'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { getAllSurahs, QURAN_SOURCES, type SurahMeta } from '@/lib/quran-data'
import { getStats, getStreak, getTotalSessions } from '@/lib/store'
import { trackEvent } from '@/lib/analytics/events'
import VirtualTeacher from '@/components/teacher/VirtualTeacher'
import TodaysLessonCard from '@/components/lesson/TodaysLessonCard'
import DueReviewCard from '@/components/review/DueReviewCard'
import styles from './dashboard.module.css'

interface DashboardStats {
  total: number
  learning: number
  reviewing: number
  memorised: number
  averageAccuracy: number
  needReview: number
}

const EMPTY_STATS: DashboardStats = {
  total: 0,
  learning: 0,
  reviewing: 0,
  memorised: 0,
  averageAccuracy: 0,
  needReview: 0,
}

export default function Dashboard() {
  const [surahs, setSurahs] = useState<SurahMeta[]>([])
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS)
  const [streak, setStreak] = useState(0)
  const [totalSessions, setTotalSessions] = useState(0)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')

  useEffect(() => {
    getAllSurahs()
      .then(data => {
        setSurahs(data)
        setStats(getStats())
        setStreak(getStreak())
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

  const totalAyat = surahs.reduce((sum, surah) => sum + surah.ayahCount, 0)
  const memorisedPercent =
    totalAyat > 0 ? Math.round((stats.memorised / totalAyat) * 100) : 0

  if (loading) {
    return (
      <div className={styles.loadingShell} aria-label="Loading dashboard">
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
          <p className={styles.eyebrow}>Assalāmu ʿalaykum · welcome back</p>
          <h1>Continue your journey with the Qur’an</h1>
          <p className={styles.intro}>
            Memorise with a clear plan, practise with confidence, and return to
            every āyah before it fades.
          </p>
        </div>
        <p className={`${styles.bismillah} quran-text`} lang="ar" dir="rtl">
          بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
        </p>
      </section>

      <VirtualTeacher
        variant="home"
        className={styles.noorSpotlight}
        state={
          totalSessions === 0
            ? 'welcome'
            : streak >= 3
              ? 'ready_to_begin'
              : 'returning_after_absence'
        }
        showAction
        actionLabel="Begin today’s lesson"
        onAction={() => window.location.assign('/lesson')}
        secondaryActionLabel="See how Noor guides you"
        onSecondaryAction={() => window.location.assign('/how-it-works')}
        contextOverride={{
          streak,
          ayatCompletedToday: 0,
          weakAyahCount: stats.needReview,
          totalMemorised: stats.memorised,
          averageAccuracy: stats.averageAccuracy,
          totalSessions,
        }}
      />

      <section className={styles.dailyPlan} aria-labelledby="daily-plan-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Prepared by Noor</p>
            <h2 id="daily-plan-heading">Your next best steps</h2>
          </div>
          <p className={styles.sectionIntro}>
            Follow the guided lesson or reinforce what is due today.
          </p>
        </div>
        <div className={styles.learningColumn}>
          <TodaysLessonCard />
          <DueReviewCard />
        </div>
      </section>

      <section className={styles.statsSection} aria-labelledby="progress-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>Your progress</p>
            <h2 id="progress-heading">Small steps, kept consistently</h2>
          </div>
          <Link href="/progress">View full progress <span aria-hidden="true">→</span></Link>
        </div>

        <div className={styles.statGrid}>
          <MetricCard label="Current streak" value={`${streak} days`} detail="Keep returning, even briefly" accent="gold" />
          <MetricCard label="Memorised" value={String(stats.memorised)} detail={`${memorisedPercent}% of the Qur’an`} accent="green" />
          <MetricCard label="Due for review" value={String(stats.needReview)} detail="Ayat needing reinforcement" accent="rose" />
          <MetricCard label="Average accuracy" value={`${stats.averageAccuracy}%`} detail={`${totalSessions} completed sessions`} accent="blue" />
        </div>

        <div className={styles.overallProgress}>
          <div>
            <span>Overall memorisation</span>
            <strong>{stats.memorised.toLocaleString()} of {totalAyat.toLocaleString()} ayat</strong>
          </div>
          <div
            className={styles.progressTrack}
            role="progressbar"
            aria-label="Overall Quran memorisation"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={memorisedPercent}
          >
            <span style={{ width: `${memorisedPercent}%` }} />
          </div>
        </div>
      </section>

      <section className={styles.library} aria-labelledby="surah-library-heading">
        <div className={styles.libraryHeading}>
          <div>
            <p className={styles.eyebrow}>Qur’an library</p>
            <h2 id="surah-library-heading">Choose a sūrah</h2>
            <p>Read the Uthmani Arabic, transliteration and English meaning together.</p>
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
            <Link key={surah.id} href={`/surah/${surah.id}`} className={styles.surahCard}>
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
            Arabic: <strong>Uthmani</strong> · Transliteration: <strong>English Transliteration</strong> ·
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

function MetricCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string
  value: string
  detail: string
  accent: 'gold' | 'green' | 'rose' | 'blue'
}) {
  return (
    <article className={`${styles.metricCard} ${styles[accent]}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  )
}
