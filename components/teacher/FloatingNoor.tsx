'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { getStats, getStreak, getTotalSessions } from '@/lib/store'
import { getAllReviewItems } from '@/lib/review/store'
import { getReviewSummary } from '@/lib/review/scheduler'
import { getTeacherPreferences, saveTeacherPreferences } from '@/lib/teacher/preferences'
import styles from './floating-noor.module.css'

interface CompanionSnapshot {
  streak: number
  memorised: number
  weak: number
  due: number
  overdue: number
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
  memorised: 0,
  weak: 0,
  due: 0,
  overdue: 0,
  sessions: 0,
}

function getSnapshot(): CompanionSnapshot {
  const stats = getStats()
  const today = new Date().toISOString().split('T')[0]
  const review = getReviewSummary(getAllReviewItems(), today)

  return {
    streak: getStreak(),
    memorised: stats.memorised,
    weak: stats.needReview,
    due: review.dueToday,
    overdue: review.overdue,
    sessions: getTotalSessions(),
  }
}

function getGuidance(pathname: string, snapshot: CompanionSnapshot): RouteGuidance {
  const reviewCount = snapshot.overdue || snapshot.due

  if (pathname === '/') {
    return {
      label: 'Your companion is here',
      message: snapshot.sessions === 0
        ? 'Assalāmu ʿalaykum. I will stay with you from your first recitation through every future review. Let us begin with one short passage.'
        : reviewCount > 0
          ? `Welcome back. ${reviewCount} āyāt are ready for reinforcement, or we can continue the lesson prepared for today.`
          : 'Welcome back. Your scheduled reviews are clear, so we can continue today’s lesson or practise a passage you choose.',
      actionLabel: reviewCount > 0 ? 'Begin due reviews' : 'Begin today’s lesson',
      actionHref: reviewCount > 0 ? '/review' : '/lesson',
      collapsedHint: reviewCount > 0 ? `${reviewCount} reviews are ready` : 'I’m ready to guide you',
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

  if (pathname.startsWith('/lesson')) {
    return {
      label: 'Today’s path',
      message: 'I have arranged this lesson in a gentle order. Begin with the review items, then move to new memorisation when you feel ready.',
      actionLabel: 'Continue the lesson',
      actionHref: '/lesson',
      collapsedHint: 'I’ll guide today’s lesson',
    }
  }

  if (pathname.startsWith('/review')) {
    return {
      label: 'Strengthen your memory',
      message: reviewCount > 0
        ? `${reviewCount} āyāt are ready for reinforcement. Let us take them one at a time—there is no need to rush.`
        : 'Your scheduled queue is clear. A short voluntary review can still keep an earlier passage fresh.',
      actionLabel: 'Begin review',
      actionHref: '/review',
      collapsedHint: reviewCount > 0 ? `${reviewCount} reviews are ready` : 'Your review queue is clear',
    }
  }

  if (pathname.startsWith('/test')) {
    return {
      label: 'Recall without prompts',
      message: 'I will help you practise independent recall. Choose a comfortable difficulty first, then reduce the hints as your confidence grows.',
      actionLabel: 'Start a test',
      actionHref: '/test',
      collapsedHint: 'Ready for a recall test?',
    }
  }

  if (pathname.startsWith('/progress')) {
    return {
      label: 'Your journey',
      message: snapshot.weak > 0
        ? `You have ${snapshot.weak} āyāt that would benefit from attention. The numbers are here to guide your next practice—not to judge your effort.`
        : 'Your progress is building steadily. Keep the routine small enough that you can return tomorrow.',
      actionLabel: snapshot.weak > 0 ? 'Review weak āyāt' : 'Practise an āyah',
      actionHref: snapshot.weak > 0 ? '/review' : '/recite',
      collapsedHint: snapshot.weak > 0 ? `${snapshot.weak} āyāt need attention` : 'Your progress is on track',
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

  if (pathname.startsWith('/insights')) {
    return {
      label: 'Notice the pattern',
      message: 'Look for one repeated difficulty rather than trying to fix everything today. I can bring that weak area into your next practice.',
      actionLabel: snapshot.weak > 0 ? 'Review weak āyāt' : 'Record a new attempt',
      actionHref: snapshot.weak > 0 ? '/review' : '/recite',
      collapsedHint: 'Choose one pattern to improve',
    }
  }

  if (pathname.startsWith('/similar')) {
    return {
      label: 'Distinguish similar āyāt',
      message: 'Focus on the first word that changes between the passages. That small distinction can become your memory anchor.',
      actionLabel: 'Begin a comparison',
      actionHref: '/similar',
      collapsedHint: 'Find the distinguishing word',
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
      actionLabel: 'Open review queue',
      actionHref: '/madrasah',
      collapsedHint: 'See who needs attention',
    }
  }

  if (pathname.startsWith('/how-it-works')) {
    return {
      label: 'Let me show you around',
      message: 'Start with the five-step learning loop, or open any feature section when you need detailed guidance.',
      actionLabel: 'Begin today’s lesson',
      actionHref: '/lesson',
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
      : 'I am here whenever you are ready. We can review something familiar or continue today’s lesson.',
    actionLabel: snapshot.sessions === 0 ? 'Start your first recitation' : 'Open today’s lesson',
    actionHref: snapshot.sessions === 0 ? '/recite' : '/lesson',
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
      if (!introduced) {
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
    if (snapshot.overdue > 0) items.push(`${snapshot.overdue} overdue review${snapshot.overdue === 1 ? '' : 's'}`)
    else if (snapshot.due > 0) items.push(`${snapshot.due} due today`)
    if (snapshot.weak > 0) items.push(`${snapshot.weak} weak āyah${snapshot.weak === 1 ? '' : 's'}`)
    if (snapshot.streak > 0) items.push(`${snapshot.streak}-day streak`)
    else if (snapshot.sessions > 0) items.push('A new streak can begin today')
    return items.slice(0, 3)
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

  return (
    <aside
      className={`${styles.companion} ${expanded ? styles.expanded : ''}`}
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
