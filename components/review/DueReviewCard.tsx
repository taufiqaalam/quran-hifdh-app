'use client'

import { useState, useEffect } from 'react'
import { getAllReviewItems } from '@/lib/review/store'
import { getReviewSummary } from '@/lib/review/scheduler'
import Link from 'next/link'
import styles from '@/components/dashboard/home-cards.module.css'

export default function DueReviewCard() {
  const [summary, setSummary] = useState({ dueToday: 0, overdue: 0, weakItems: 0, strongItems: 0, predictedWorkload: [] as { date: string; count: number }[] })

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const items = getAllReviewItems()
      const today = new Date().toISOString().split('T')[0]
      setSummary(getReviewSummary(items, today))
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  if (summary.dueToday === 0 && summary.overdue === 0) {
    return (
      <article className={styles.reviewCard}>
        <div className={styles.reviewHeading}>
          <div>
            <span className={styles.eyebrow}>Smart revision</span>
            <strong>Review queue</strong>
          </div>
        </div>
        <p className={styles.emptyCopy}>
          No reviews due. After you memorise ayat, they will appear here for spaced repetition.
        </p>
      </article>
    )
  }

  return (
    <article className={styles.reviewCard}>
      <div className={styles.reviewHeading}>
        <div>
          <span className={styles.eyebrow}>Smart revision</span>
          <strong>Review queue</strong>
        </div>
        <Link href="/review" className={styles.reviewAction}>
          Begin
        </Link>
      </div>

      <div className={styles.reviewStats}>
        <div className={styles.reviewStat}>
          <strong>{summary.dueToday}</strong>
          <span>Due today</span>
        </div>
        <div className={styles.reviewStat}>
          <strong>{summary.overdue}</strong>
          <span>Overdue</span>
        </div>
        <div className={styles.reviewStat}>
          <strong>{summary.strongItems}</strong>
          <span>Strong</span>
        </div>
      </div>

      {summary.predictedWorkload.length > 0 && (
        <div>
          <span className={styles.weekLabel}>Next seven days</span>
          <div className={styles.week}>
            {summary.predictedWorkload.slice(0, 7).map((day, i) => {
              const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
              const dayName = dayNames[i === 0 ? new Date().getDay() : new Date(new Date().getTime() + i * 86400000).getDay()]
              return (
                <div
                  key={day.date}
                  className={`${styles.day} ${day.count > 0 ? styles.dayDue : ''}`}
                >
                  <strong>{day.count}</strong>
                  <span>{dayName}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </article>
  )
}
