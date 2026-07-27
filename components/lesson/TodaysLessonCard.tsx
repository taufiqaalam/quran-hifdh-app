'use client'

import { useState, useEffect } from 'react'
import { getOrCreateTodayLesson } from '@/lib/lesson/generator'
import { getGoal } from '@/lib/lesson/goal'
import { getScopeLabel } from '@/lib/lesson/types'
import type { DailyLesson } from '@/lib/lesson/types'
import Link from 'next/link'

interface TodaysLessonCardProps {
  onStartLesson?: () => void
}

export default function TodaysLessonCard({ onStartLesson }: TodaysLessonCardProps) {
  const [lesson, setLesson] = useState<DailyLesson | null>(null)
  const [goal, setGoal] = useState(getGoal())

  useEffect(() => {
    const l = getOrCreateTodayLesson()
    setLesson(l)
    setGoal(getGoal())
  }, [])

  if (!lesson) return null

  const reviewCount = lesson.items.filter(i => i.type === 'review' || i.type === 'warmup').length
  const newCount = lesson.items.filter(i => i.type === 'new').length
  const completedCount = lesson.items.filter(i => i.status === 'completed').length
  const totalItems = lesson.items.length
  const progressPercent = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0

  if (lesson.status === 'missed') {
    return (
      <div style={{
        background: 'var(--card-bg)', borderRadius: 12, border: '1px solid var(--border)',
        padding: 20, marginBottom: 24,
      }}>
        <div style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 4 }}>📅 Today's Lesson</div>
        <p style={{ fontSize: 14, color: 'var(--text-dim)', margin: 0 }}>
          {goal.studyDays.length < 7
            ? 'No lesson scheduled today — it is a rest day.'
            : 'No lesson scheduled for today.'}
        </p>
      </div>
    )
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
      borderRadius: 12, padding: 20, color: 'white', marginBottom: 24,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 2 }}>📅 Today's Lesson</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{getScopeLabel(goal.scope)}</div>
        </div>
        <div style={{ fontSize: 28, opacity: 0.9 }}>📖</div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 12, fontSize: 13 }}>
        <div><strong>{reviewCount}</strong> review</div>
        <div><strong>{newCount}</strong> new</div>
        <div><strong>~{lesson.estimatedMinutes} min</strong></div>
      </div>

      {/* Progress bar */}
      {totalItems > 0 && (
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, opacity: 0.8, marginBottom: 4 }}>
            <span>Lesson progress</span>
            <span>{completedCount}/{totalItems}</span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.2)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${progressPercent}%`, background: 'white', borderRadius: 3, transition: 'width 0.5s' }} />
          </div>
        </div>
      )}

      {/* Teacher note */}
      {lesson.notes && (
        <p style={{ fontSize: 12, opacity: 0.85, marginBottom: 12, fontStyle: 'italic' }}>{lesson.notes}</p>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8 }}>
        <Link href="/lesson" style={{
          background: 'white', color: 'var(--primary)', padding: '8px 20px',
          borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 700, display: 'inline-block',
        }}>
          🎯 Start Lesson
        </Link>
        <Link href="/lesson/settings" style={{
          background: 'rgba(255,255,255,0.15)', color: 'white', padding: '8px 14px',
          borderRadius: 6, textDecoration: 'none', fontSize: 13, display: 'inline-block',
        }}>
          Adjust
        </Link>
      </div>
    </div>
  )
}
