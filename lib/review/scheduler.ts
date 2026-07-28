/**
 * scheduler.ts — Due review queue with prioritisation
 *
 * Priority order:
 *   1. Overdue weak ayat (grade < 3, past due date)
 *   2. Failed recent ayat (lapses > 0, due or overdue)
 *   3. Standard due reviews
 *   4. Optional extra review (not yet due)
 */

import type { ReviewState, ReviewGrade, ReviewMode, ReviewSessionConfig } from './types'
import { isDue, daysOverdue } from './sm2'

export interface ReviewItem {
  surahId: number
  ayahNumber: number
  review: ReviewState
  priority: number // Lower = higher priority
  reason: string  // Why this was selected
}

/**
 * Build a prioritised due review queue.
 * Items already in today's lesson are excluded.
 */
export function buildDueQueue(
  items: { surahId: number; ayahNumber: number; review: ReviewState }[],
  today: string,
  config: ReviewSessionConfig,
  excludeKeys?: Set<string>
): ReviewItem[] {
  const candidates: ReviewItem[] = []

  for (const item of items) {
    const key = `${item.surahId}:${item.ayahNumber}`
    if (excludeKeys?.has(key)) continue

    const r = item.review
    const overdue = daysOverdue(r, today)
    const dueNow = isDue(r, today)

    // Determine priority and reason
    let priority = 100
    let reason = ''

    if (dueNow && r.lastGrade !== null && r.lastGrade! < 3) {
      priority = 0
      reason = 'Failed — needs reinforcement'
    } else if (overdue > 0 && (r.lapses || 0) > 0) {
      priority = 1
      reason = `Overdue by ${overdue} day(s) — weak item`
    } else if (overdue > 0) {
      priority = 2
      reason = `Overdue by ${overdue} day(s) — due for review`
    } else if (dueNow && r.repetitions <= 1) {
      priority = 3
      reason = 'Recently memorised — early review'
    } else if (dueNow) {
      priority = 4
      reason = 'Due for reinforcement'
    } else if (config.mode === 'difficult' && r.easeFactor < 2.0) {
      priority = 10
      reason = 'Difficult item — optional extra review'
    } else {
      continue // Not due, skip
    }

    // Filter by mode
    if (config.mode === 'difficult' && r.easeFactor >= 2.0) continue

    candidates.push({
      surahId: item.surahId,
      ayahNumber: item.ayahNumber,
      review: r,
      priority,
      reason,
    })
  }

  // Sort by priority, then by overdue days (within same priority)
  candidates.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority
    return daysOverdue(b.review, today) - daysOverdue(a.review, today)
  })

  // Limit to max items
  return candidates.slice(0, config.maxItems)
}

/**
 * Get summary statistics for the dashboard.
 */
export function getReviewSummary(
  items: { surahId: number; ayahNumber: number; review: ReviewState }[],
  today: string
): {
  dueToday: number
  overdue: number
  weakItems: number
  strongItems: number
  predictedWorkload: { date: string; count: number }[]
} {
  let dueToday = 0
  let overdue = 0
  let weakItems = 0
  let strongItems = 0

  for (const item of items) {
    const r = item.review
    if (isDue(r, today)) dueToday++
    if (daysOverdue(r, today) > 0) overdue++
    if (r.lapses && r.lapses > 0) weakItems++
    if (r.easeFactor >= 3.0 && r.repetitions >= 3) strongItems++
  }

  // Predict workload for next 7 days
  const predictedWorkload: { date: string; count: number }[] = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(today + 'T12:00:00')
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]
    const count = items.filter(item => isDue(item.review, dateStr)).length
    predictedWorkload.push({ date: dateStr, count })
  }

  return {
    dueToday,
    overdue,
    weakItems,
    strongItems,
    predictedWorkload,
  }
}

/**
 * Estimate review time (in minutes) for a list of items.
 * Roughly 1-2 minutes per item depending on mode.
 */
export function estimateReviewTime(count: number, mode: ReviewMode): number {
  const secondsPerItem = mode === 'blind' ? 60 : mode === 'quick' ? 45 : 90
  return Math.ceil((count * secondsPerItem) / 60)
}
