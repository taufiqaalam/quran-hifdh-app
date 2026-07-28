/**
 * types.ts — Teacher Test Mode types
 *
 * Questions are generated ONLY from the user's confirmed memorised range.
 * Quran text comes ONLY from the trusted dataset (public/quran.json).
 */

export type TestMode =
  | 'random-start'       // Random ayah from memorised range, show only number
  | 'continue-ayah'      // Show first few words, user continues
  | 'complete-ending'    // Show beginning, user completes ending
  | 'prev-next-ayah'     // Show one ayah, ask for preceding or following
  | 'mixed-review'       // Across different memorised surahs
  | 'timed-assessment'   // Configurable number of questions, timed

export type TestDifficulty = 'easy' | 'normal' | 'strict'

export type HintType = 'first-word' | 'next-word' | 'reveal-arabic' | 'play-previous'

export interface TestQuestion {
  id: string
  mode: TestMode
  surahId: number
  ayahNumber: number
  /** For continue-ayah: how many words to show */
  promptWordCount: number
  /** For complete-ending: how many words to hide */
  hiddenWordCount: number
  /** For prev-next-ayah: -1 for previous, +1 for next */
  adjacentOffset: number
  /** The correct full text from trusted dataset */
  correctText: string
  /** Whether this question was answered correctly */
  passed: boolean | null
  /** Hints used during this question */
  hintsUsed: HintType[]
  /** Recitation accuracy (0-100) */
  accuracy: number | null
  /** Independent recall score (0-100) - how much was recalled without prompts */
  recallScore: number | null
  /** Consistency score (0-100) */
  consistencyScore: number | null
  /** Number of retries */
  retries: number
  /** Response delay in seconds (approximate) */
  responseDelay: number | null
}

export interface TestResult {
  id: string
  date: string
  mode: TestMode
  difficulty: TestDifficulty
  totalQuestions: number
  passed: number
  needsReview: number
  totalHintsUsed: number
  strongestSurahId: number | null
  weakestTestedArea: string | null
  reviewRecommendations: { surahId: number; ayahNumber: number; reason: string }[]
  questions: TestQuestion[]
  averageAccuracy: number
  averageRecall: number
  averageConsistency: number
  durationSeconds: number
  completedAt: string
}

export function testModeLabel(mode: TestMode): string {
  switch (mode) {
    case 'random-start': return 'Random Start'
    case 'continue-ayah': return 'Continue the Ayah'
    case 'complete-ending': return 'Complete the Ending'
    case 'prev-next-ayah': return 'Previous / Next Ayah'
    case 'mixed-review': return 'Mixed Review'
    case 'timed-assessment': return 'Timed Assessment'
  }
}

export function difficultyLabel(d: TestDifficulty): string {
  switch (d) {
    case 'easy': return 'Easy'
    case 'normal': return 'Normal'
    case 'strict': return 'Strict'
  }
}

export function hintLabel(h: HintType): string {
  switch (h) {
    case 'first-word': return 'First word'
    case 'next-word': return 'Next word'
    case 'reveal-arabic': return 'Reveal Arabic'
    case 'play-previous': return 'Play previous ayah'
  }
}

export function hintPenalty(hints: HintType[]): number {
  // Each hint reduces recall score by 15 points
  return Math.min(100, hints.length * 15)
}
