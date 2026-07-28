/**
 * store.ts — Review state persistence in localStorage
 *
 * Stores SM-2 ReviewState per ayah, keyed by "surahId:ayahNumber".
 * Merges with existing ayah progress from lib/store.ts.
 */

import type { ReviewState } from './types'
import { createInitialReviewState } from './types'
import { updateReviewSchedule, accuracyToGrade } from './sm2'
import { getAyahProgress } from '../store'
import { localDateString } from '../date'

const REVIEW_KEY = 'quran-review-states'

function getAll(): Record<string, ReviewState> {
  if (typeof window === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem(REVIEW_KEY) || '{}') } catch { return {} }
}

function saveAll(data: Record<string, ReviewState>): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(REVIEW_KEY, JSON.stringify(data))
  window.dispatchEvent(new Event('quran-progress-updated'))
}

function key(surahId: number, ayahNumber: number): string {
  return `${surahId}:${ayahNumber}`
}

export function getReviewState(surahId: number, ayahNumber: number): ReviewState {
  const all = getAll()
  return all[key(surahId, ayahNumber)] || createInitialReviewState()
}

export function saveReviewState(surahId: number, ayahNumber: number, state: ReviewState): void {
  const all = getAll()
  all[key(surahId, ayahNumber)] = state
  saveAll(all)
}

/**
 * Record a review attempt for an ayah.
 * Automatically computes grade from accuracy + attempts, updates SM-2 schedule.
 */
export function recordReview(
  surahId: number,
  ayahNumber: number,
  accuracy: number,
  attempts: number,
  wasBlind: boolean,
  gradeOverride?: number
): ReviewState {
  const today = localDateString()
  const prev = getReviewState(surahId, ayahNumber)
  const grade = gradeOverride !== undefined ? gradeOverride as 0|1|2|3|4|5 : accuracyToGrade(accuracy, attempts, wasBlind)
  const updated = updateReviewSchedule(prev, grade, today)
  saveReviewState(surahId, ayahNumber, updated)
  return updated
}

/**
 * Import legacy progress from ayah progress into review states.
 * Assigns initial schedules based on existing accuracy.
 */
export function importLegacyProgress(): number {
  const all = getAll()
  const progress = getAyahProgress()
  let imported = 0

  for (const p of progress) {
    const k = key(p.surahId, p.ayahNumber)
    if (all[k]) continue // Already has review state

    const initial = createInitialReviewState()

    if (p.accuracy !== null && p.accuracy !== undefined) {
      // Seed with appropriate schedule based on accuracy
      const grade = accuracyToGrade(p.accuracy, p.timesReviewed || 1, false)
      const today = localDateString()
      const seeded = updateReviewSchedule(initial, grade, today)
      all[k] = seeded
      imported++
    }
  }

  saveAll(all)
  return imported
}

/**
 * Get all review items (for building due queue).
 */
export function getAllReviewItems(): { surahId: number; ayahNumber: number; review: ReviewState }[] {
  const all = getAll()
  return Object.entries(all).map(([k, review]) => {
    const [surahId, ayahNumber] = k.split(':').map(Number)
    return { surahId, ayahNumber, review }
  })
}

/**
 * Mark an item as excluded from automatic scheduling.
 */
export function setExcluded(surahId: number, ayahNumber: number, excluded: boolean): void {
  const state = getReviewState(surahId, ayahNumber)
  saveReviewState(surahId, ayahNumber, { ...state, nextReviewAt: excluded ? 'never' : null })
}

/**
 * Get review history for a specific ayah (just the current state + imported progress).
 */
export function getReviewHistory(surahId: number, ayahNumber: number): {
  state: ReviewState
  accuracy: number | null
  lastReviewedAt: string | null
} {
  const state = getReviewState(surahId, ayahNumber)
  const progress = getAyahProgress()
  const ayah = progress.find(p => p.surahId === surahId && p.ayahNumber === ayahNumber)
  return {
    state,
    accuracy: ayah?.accuracy ?? null,
    lastReviewedAt: ayah?.lastReviewedAt ?? null,
  }
}
