/**
 * types.ts — SM-2 spaced repetition types for Hifdh review scheduling
 *
 * Approach: SM-2 (SuperMemo 2)
 * - Deterministic, well-documented, testable
 * - No external dependencies
 * - Each ayah tracked independently with ease factor, interval, repetitions
 *
 * Grade scale:
 *   0 = unable to recall
 *   1 = major mistakes
 *   2 = difficult recall
 *   3 = recalled with minor mistakes
 *   4 = strong recall
 *   5 = effortless recall
 */

export type ReviewGrade = 0 | 1 | 2 | 3 | 4 | 5

export interface ReviewState {
  /** Number of consecutive successful repetitions */
  repetitions: number
  /** Ease factor (minimum 1.3, starts at 2.5) */
  easeFactor: number
  /** Current interval in days */
  interval: number
  /** Total number of times this item was failed (grade < 3) */
  lapses: number
  /** Date of next review (ISO date string YYYY-MM-DD) */
  nextReviewAt: string | null
  /** Date of last review */
  lastReviewedAt: string | null
  /** Last grade received */
  lastGrade: ReviewGrade | null
  /** Consecutive successes (for streak tracking) */
  consecutiveSuccesses: number
  /** Stability estimate (days) */
  stability: number
  /** When this card was first memorised */
  memorisedAt: string | null
}

export function createInitialReviewState(): ReviewState {
  return {
    repetitions: 0,
    easeFactor: 2.5,
    interval: 0,
    lapses: 0,
    nextReviewAt: null,
    lastReviewedAt: null,
    lastGrade: null,
    consecutiveSuccesses: 0,
    stability: 0,
    memorisedAt: null,
  }
}

export type ReviewMode =
  | 'normal'        // Show ayah text
  | 'blind'         // Don't show text — recite from memory
  | 'prompt'        // Show first few words
  | 'random'        // Random due ayah
  | 'difficult'     // Only low-ease-factor items
  | 'quick'         // Quick 5-minute session

export interface ReviewSessionConfig {
  mode: ReviewMode
  maxItems: number
  maxMinutes: number
}

export const QUICK_SESSION: ReviewSessionConfig = { mode: 'quick', maxItems: 10, maxMinutes: 5 }
export const NORMAL_SESSION: ReviewSessionConfig = { mode: 'normal', maxItems: 20, maxMinutes: 30 }

export function gradeLabel(grade: ReviewGrade): string {
  switch (grade) {
    case 0: return 'Unable to recall'
    case 1: return 'Major mistakes'
    case 2: return 'Difficult recall'
    case 3: return 'Minor mistakes'
    case 4: return 'Strong recall'
    case 5: return 'Effortless recall'
  }
}

export function gradeColor(grade: ReviewGrade): string {
  if (grade >= 4) return '#22c55e'
  if (grade >= 3) return '#eab308'
  if (grade >= 2) return '#f97316'
  return '#ef4444'
}

export function difficultyLabel(easeFactor: number): string {
  if (easeFactor >= 3.0) return 'Easy'
  if (easeFactor >= 2.5) return 'Medium'
  if (easeFactor >= 2.0) return 'Hard'
  return 'Very hard'
}

export function getNextReviewLabel(nextReviewAt: string | null): string {
  if (!nextReviewAt) return 'Not scheduled'
  const today = new Date().toISOString().split('T')[0]
  const diff = Math.round((new Date(nextReviewAt).getTime() - new Date(today).getTime()) / 86400000)
  if (diff < 0) return `Overdue by ${Math.abs(diff)} day(s)`
  if (diff === 0) return 'Due today'
  if (diff === 1) return 'Due tomorrow'
  return `Due in ${diff} days`
}
