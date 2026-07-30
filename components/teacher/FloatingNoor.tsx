'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { getStreak, getTotalSessions } from '@/lib/store'
import { ADVANCED_FEATURES } from '@/lib/product-features'
import { getTeacherPreferences, saveTeacherPreferences } from '@/lib/teacher/preferences'
import styles from './floating-noor.module.css'

interface CompanionSnapshot {
  streak: number
  sessions: number
}

interface RouteGuidance {
  label: string
  message: string
  actionLabel: string
  actionHref: string
  collapsedHint: string
}

interface LiveGuidance extends RouteGuidance {
  open?: boolean
}

const EMPTY_SNAPSHOT: CompanionSnapshot = {
  streak: 0,
  sessions: 0,
}

function getSnapshot(): CompanionSnapshot {
  return {
    streak: getStreak(),
    sessions: getTotalSessions(),
  }
}

function getGuidance(pathname: string, snapshot: CompanionSnapshot): RouteGuidance {
  if (pathname === '/') {
    return {
      label: 'Your companion is here',
      message: snapshot.sessions === 0
        ? 'Assalāmu ʿalaykum. Choose a sūrah, listen once, then recite when you feel ready. I will guide each step.'
        : 'Welcome back. You can continue with a familiar sūrah or choose a new passage to practise.',
      actionLabel: 'Start reciting',
      actionHref: '/recite',
      collapsedHint: 'I’m ready to guide you',
    }
  }

  if (pathname.startsWith('/recite')) {
    return {
      label: 'I am listening with you',
      message: 'Choose an āyah, range or whole sūrah. When you stop recording, I will stay with you while the app prepares the transcript, accuracy and next-step feedback automatically.',
      actionLabel: 'Go to the microphone',
      actionHref: '/recite#recording-studio-heading',
      collapsedHint: 'I’ll guide your recitation',
    }
  }

  if (ADVANCED_FEATURES.some(feature => pathname.startsWith(feature.route))) {
    return {
      label: 'Saved for a future release',
      message: 'This advanced feature is preserved for later. The current AyahNest experience focuses on browsing, listening and reciting reliably.',
      actionLabel: 'Return to recitation',
      actionHref: '/recite',
      collapsedHint: 'Return to the focused experience',
    }
  }

  if (pathname.startsWith('/surah/')) {
    const surahId = pathname.split('/')[2] || '78'
    return {
      label: 'Explore this sūrah',
      message: 'Listen once while following the Indo-Pak script, then choose one āyah or a short range to practise from memory.',
      actionLabel: 'Practise this sūrah',
      actionHref: `/recite?surah=${surahId}`,
      collapsedHint: 'Listen, then practise a passage',
    }
  }

  if (pathname.startsWith('/family')) {
    return {
      label: 'Support with kindness',
      message: 'Use the family view to notice consistency and offer encouragement. Avoid comparing learners—their pace and strengths will differ.',
      actionLabel: 'View family progress',
      actionHref: '/family',
      collapsedHint: 'Encourage the next small step',
    }
  }

  if (pathname.startsWith('/madrasah')) {
    return {
      label: 'Teacher workspace',
      message: 'Automated results can help prioritise submissions, but the teacher’s listening and judgement remain the final reference.',
      actionLabel: 'Open Madrasah',
      actionHref: '/madrasah',
      collapsedHint: 'See who needs attention',
    }
  }

  if (pathname.startsWith('/how-it-works')) {
    return {
      label: 'Let me show you around',
      message: 'AyahNest has three core steps: choose a passage, listen carefully, then recite and check the text.',
      actionLabel: 'Start reciting',
      actionHref: '/recite',
      collapsedHint: 'I can show you around',
    }
  }

  if (pathname.startsWith('/account') || pathname.startsWith('/billing')) {
    return {
      label: 'Your preferences',
      message: 'Keep only the guidance that helps you focus. Your companion preferences and learning data remain under your control.',
      actionLabel: 'Return to dashboard',
      actionHref: '/',
      collapsedHint: 'Your settings are in your hands',
    }
  }

  return {
    label: 'Your next step',
    message: snapshot.sessions === 0
      ? 'Let us begin gently. Choose one short passage, listen once, then recite when you feel ready.'
      : 'I am here whenever you are ready. Choose a passage and I will guide you through listening and recitation.',
    actionLabel: snapshot.sessions === 0 ? 'Start your first recitation' : 'Start reciting',
    actionHref: '/recite',
    collapsedHint: 'Ask Noor what comes next',
  }
}

export default function FloatingNoor() {
  const pathname = usePathname()
  const [expanded, setExpanded] = useState(false)
  const [snapshot, setSnapshot] = useState<CompanionSnapshot>(EMPTY_SNAPSHOT)
  const [enabled, setEnabled] = useState(true)
  const [liveGuidance, setLiveGuidance] = useState<LiveGuidance | null>(null)

  useEffect(() => {
    const refresh = () => {
      setSnapshot(getSnapshot())
      setEnabled(getTeacherPreferences().enabled)
    }

    const frame = requestAnimationFrame(() => {
      refresh()
      const introduced = localStorage.getItem('quran-noor-introduced')
      setLiveGuidance(null)
      setExpanded(false)
      if (!introduced && pathname === '/') {
        setExpanded(true)
        localStorage.setItem('quran-noor-introduced', 'true')
      }
    })

    const handleGuidance = (event: Event) => {
      const detail = (event as CustomEvent<LiveGuidance>).detail
      if (!detail) return
      setLiveGuidance(detail)
      if (detail.open) setExpanded(true)
    }

    window.addEventListener('storage', refresh)
    window.addEventListener('quran-progress-updated', refresh)
    window.addEventListener('quran-teacher-updated', refresh)
    window.addEventListener('quran-noor-guidance', handleGuidance)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('quran-progress-updated', refresh)
      window.removeEventListener('quran-teacher-updated', refresh)
      window.removeEventListener('quran-noor-guidance', handleGuidance)
    }
  }, [pathname])

  const guidance = useMemo(
    () => liveGuidance ?? getGuidance(pathname, snapshot),
    [liveGuidance, pathname, snapshot],
  )
  const reminders = useMemo(() => {
    const items: string[] = []
    if (snapshot.streak > 0) items.push(`${snapshot.streak}-day streak`)
    else if (snapshot.sessions > 0) items.push('A new streak can begin today')
    return items
  }, [snapshot])

  function hideCompanion() {
    const preferences = getTeacherPreferences()
    saveTeacherPreferences({ ...preferences, enabled: false })
    setEnabled(false)
    setExpanded(false)
  }

  function restoreCompanion() {
    const preferences = getTeacherPreferences()
    saveTeacherPreferences({ ...preferences, enabled: true })
    setEnabled(true)
  }

  if (!enabled) {
    if (pathname === '/') return null
    return (
      <button
        type="button"
        className={styles.restoreButton}
        onClick={restoreCompanion}
      >
        <span aria-hidden="true">ن</span>
        Bring Noor back
      </button>
    )
  }

  if (pathname !== '/' && !expanded) {
    return (
      <button
        type="button"
        className={styles.compactButton}
        onClick={() => setExpanded(true)}
        aria-label={`Open Noor: ${guidance.collapsedHint}`}
      >
        <span aria-hidden="true">ن</span>
        Ask Noor
      </button>
    )
  }

  return (
    <aside
      className={`${styles.companion} ${expanded ? styles.expanded : ''} ${pathname === '/' ? '' : styles.compact}`}
      aria-label="Noor, your floating Hifdh companion"
    >
      {expanded && (
        <div className={styles.guidanceCard} aria-live="polite">
          <div className={styles.cardHeading}>
            <div>
              <span>{guidance.label}</span>
              <strong>Noor is with you</strong>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Minimise Noor"
            >
              ×
            </button>
          </div>

          <p>{guidance.message}</p>

          {reminders.length > 0 && (
            <div className={styles.reminders} aria-label="Your reminders">
              {reminders.map(reminder => <span key={reminder}>{reminder}</span>)}
            </div>
          )}

          <div className={styles.cardActions}>
            <Link href={guidance.actionHref} onClick={() => setExpanded(false)}>
              {guidance.actionLabel}
              <span aria-hidden="true">→</span>
            </Link>
            <button type="button" onClick={hideCompanion}>
              Hide Noor
            </button>
          </div>
        </div>
      )}

      {!expanded && (
        <button
          type="button"
          className={styles.hint}
          onClick={() => setExpanded(true)}
          aria-label={`Open Noor: ${guidance.collapsedHint}`}
        >
          <span>{guidance.collapsedHint}</span>
          <i aria-hidden="true">→</i>
        </button>
      )}

      <button
        type="button"
        className={styles.characterButton}
        onClick={() => setExpanded(current => !current)}
        aria-expanded={expanded}
        aria-label={expanded ? 'Minimise Noor' : 'Ask Noor for guidance'}
      >
        <span className={styles.characterGlow} aria-hidden="true" />
        <span className={styles.character}>
          <Image
            src="/companions/noor-guide.png"
            alt=""
            width={156}
            height={234}
            priority
          />
          <i className={styles.gesture} aria-hidden="true" />
        </span>
        {reminders.length > 0 && (
          <span className={styles.reminderCount} aria-label={`${reminders.length} reminders`}>
            {reminders.length}
          </span>
        )}
        <span className={styles.namePlate}>Noor</span>
      </button>
    </aside>
  )
}
