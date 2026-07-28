'use client'

import { useState, useEffect } from 'react'
import { getOrCreateTodayLesson } from '@/lib/lesson/generator'
import { getGoal } from '@/lib/lesson/goal'
import { getScopeLabel } from '@/lib/lesson/types'
import type { DailyLesson } from '@/lib/lesson/types'
import Link from 'next/link'
import styles from '@/components/dashboard/home-cards.module.css'

interface TodaysLessonCardProps {
  onStartLesson?: () => void
}

export default function TodaysLessonCard({ onStartLesson }: TodaysLessonCardProps) {
  const [lesson, setLesson] = useState<DailyLesson | null>(null)
  const [goal, setGoal] = useState(getGoal())

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setLesson(getOrCreateTodayLesson())
      setGoal(getGoal())
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  if (!lesson) return null

  const reviewCount = lesson.items.filter(i => i.type === 'review' || i.type === 'warmup').length
  const newCount = lesson.items.filter(i => i.type === 'new').length
  const completedCount = lesson.items.filter(i => i.status === 'completed').length
  const totalItems = lesson.items.length
  const progressPercent = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0

  if (lesson.status === 'missed') {
    return (
      <article className={styles.restCard}>
        <span className={styles.eyebrow}>Today&apos;s lesson</span>
        <strong>A gentle pause in your plan</strong>
        <p>
          {goal.studyDays.length < 7
            ? 'No lesson scheduled today — it is a rest day.'
            : 'No lesson scheduled for today.'}
        </p>
      </article>
    )
  }

  return (
    <article className={styles.lessonCard}>
      <div className={styles.cardTop}>
        <div>
          <span className={styles.eyebrow}>Today&apos;s lesson</span>
          <strong className={styles.lessonTitle}>{getScopeLabel(goal.scope)}</strong>
        </div>
        <span className={styles.bookMark} aria-hidden="true">اقرأ</span>
      </div>

      <div className={styles.lessonMeta}>
        <span><strong>{reviewCount}</strong> review</span>
        <span><strong>{newCount}</strong> new āyah</span>
        <span><strong>~{lesson.estimatedMinutes} min</strong></span>
      </div>

      {totalItems > 0 && (
        <div className={styles.lessonProgress}>
          <div className={styles.progressLabel}>
            <span>Lesson progress</span>
            <span>{completedCount}/{totalItems}</span>
          </div>
          <div className={styles.progressTrack}>
            <span style={{ width: `${progressPercent}%` }} />
          </div>
        </div>
      )}

      {lesson.notes && (
        <p className={styles.lessonNote}>{lesson.notes}</p>
      )}

      <div className={styles.actions}>
        <Link
          href="/lesson"
          className={styles.primaryAction}
          onClick={onStartLesson}
        >
          Begin today&apos;s lesson
        </Link>
        <Link href="/how-it-works#daily-lesson" className={styles.secondaryAction}>
          How lessons work
        </Link>
      </div>
    </article>
  )
}
