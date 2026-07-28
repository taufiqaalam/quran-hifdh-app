/**
 * sm2.ts — SM-2 spaced repetition algorithm implementation
 *
 * Algorithm (SuperMemo 2):
 *   Grade < 3: Reset repetitions to 0, interval = 1
 *   Grade >= 3:
 *     First: interval = 1
 *     Second: interval = 6
 *     Subsequent: interval = Math.round(interval * easeFactor)
 *   Ease factor: EF' = EF + (0.1 - (5-q) * (0.08 + (5-q) * 0.02))
 *   Minimum EF = 1.3
 *
 * All functions are pure and deterministic.
 */

import type { ReviewState, ReviewGrade } from './types'
import { createInitialReviewState } from './types'

/**
 * Update the review schedule based on a grade.
 * Returns a new ReviewState (does not mutate the input).
 */
export function updateReviewSchedule(
  previous: ReviewState,
  grade: ReviewGrade,
  reviewDate: string // ISO date YYYY-MM-DD
): ReviewState {
  const next = { ...previous }

  // Update ease factor
  const q = grade
  next.easeFactor = Math.max(1.3, previous.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))

  next.lastGrade = grade
  next.lastReviewedAt = reviewDate

  if (grade < 3) {
    // Failed recall — reset
    next.repetitions = 0
    next.interval = 1
    next.consecutiveSuccesses = 0
    next.lapses = (previous.lapses || 0) + 1
    next.stability = 1
  } else {
    // Successful recall
    next.consecutiveSuccesses = (previous.consecutiveSuccesses || 0) + 1
    next.lapses = previous.lapses || 0

    if (previous.repetitions === 0) {
      next.interval = 1
    } else if (previous.repetitions === 1) {
      next.interval = 6
    } else {
      next.interval = Math.round((previous.interval || 1) * previous.easeFactor)
    }

    next.repetitions = (previous.repetitions || 0) + 1
    next.stability = next.interval

    // Set memorisedAt on first successful recall
    if (!next.memorisedAt && previous.repetitions === 0) {
      next.memorisedAt = reviewDate
    }
  }

  // Cap maximum interval (configurable, default 365 days)
  const MAX_INTERVAL = 365
  next.interval = Math.min(next.interval, MAX_INTERVAL)

  // Calculate next review date
  if (next.interval > 0 && grade < 3) {
    // Failed items return tomorrow
    next.nextReviewAt = addDays(reviewDate, 1)
  } else if (next.interval > 0) {
    next.nextReviewAt = addDays(reviewDate, next.interval)
  }

  return next
}

/**
 * Compute a review grade from accuracy data.
 * Maps 0-100 accuracy + attempt info to SM-2 grade 0-5.
 */
export function accuracyToGrade(
  accuracy: number,
  attempts: number,
  wasBlind: boolean
): ReviewGrade {
  if (accuracy >= 95 && attempts <= 1) return 5  // Effortless
  if (accuracy >= 85 && attempts <= 1) return 4  // Strong
  if (accuracy >= 75 || (accuracy >= 70 && !wasBlind)) return 3  // Minor mistakes
  if (accuracy >= 50) return 2  // Difficult
  if (accuracy >= 25) return 1  // Major mistakes
  return 0  // Unable to recall
}

/**
 * Get the default schedule for a newly memorised ayah.
 */
export function getInitialSchedule(): ReviewState {
  return createInitialReviewState()
}

/**
 * Mark an item for manual review (reset schedule to make it due soon).
 */
export function markAsWeak(state: ReviewState, today: string): ReviewState {
  return updateReviewSchedule(
    { ...state, repetitions: 0, interval: 0 },
    2, // Difficult recall — forces 1-day interval
    today
  )
}

/**
 * Mark an item as easy (boost ease factor, schedule further out).
 */
export function markAsEasy(state: ReviewState, today: string): ReviewState {
  // Simulate a grade 5 on top of existing state
  return updateReviewSchedule(
    { ...state, easeFactor: Math.min(3.5, state.easeFactor + 0.3) },
    5,
    today
  )
}

/**
 * Schedule review for tomorrow regardless of state.
 */
export function reviewTomorrow(state: ReviewState, today: string): ReviewState {
  return {
    ...state,
    nextReviewAt: addDays(today, 1),
    lastReviewedAt: today,
  }
}

/**
 * Reset review history to initial state.
 */
export function resetReviewHistory(): ReviewState {
  return createInitialReviewState()
}

// ---------- helpers ----------

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T12:00:00') // Use noon to avoid timezone issues
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

/**
 * Check if an item is due for review on a given date.
 */
export function isDue(item: ReviewState, date: string): boolean {
  if (!item.nextReviewAt) return false
  return item.nextReviewAt <= date
}

/**
 * Get the number of days overdue.
 */
export function daysOverdue(item: ReviewState, today: string): number {
  if (!item.nextReviewAt) return 0
  const diff = Math.round((new Date(today).getTime() - new Date(item.nextReviewAt).getTime()) / 86400000)
  return Math.max(0, diff)
}
