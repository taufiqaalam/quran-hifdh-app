/**
 * store.ts — Test results persistence + scoring logic
 */

import type { TestResult, TestQuestion, TestMode, TestDifficulty, HintType } from './types'
import { localDateString } from '../date'

const RESULTS_KEY = 'quran-test-results'

function getAll(): TestResult[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(RESULTS_KEY) || '[]') } catch { return [] }
}

function saveAll(results: TestResult[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(RESULTS_KEY, JSON.stringify(results))
}

export function saveTestResult(result: TestResult): void {
  const all = getAll()
  all.push(result)
  saveAll(all)
}

export function getTestResults(limit = 10): TestResult[] {
  return getAll()
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .slice(0, limit)
}

export function getLatestTestResult(): TestResult | null {
  return getAll().sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())[0] || null
}

/**
 * Compute a TestResult from completed questions.
 * Scoring: separate measures for textual accuracy, independent recall, consistency.
 */
export function computeTestResult(
  questions: TestQuestion[],
  mode: TestMode,
  difficulty: TestDifficulty,
  durationSeconds: number
): TestResult {
  const completed = questions.filter(q => q.passed !== null)
  const passed = completed.filter(q => q.passed).length
  const needsReview = completed.length - passed
  const totalHintsUsed = questions.reduce((s, q) => s + q.hintsUsed.length, 0)

  // Strongest surah: the one with highest pass rate
  const surahStats = new Map<number, { passed: number; total: number }>()
  for (const q of questions) {
    if (q.passed === null) continue
    const stat = surahStats.get(q.surahId) || { passed: 0, total: 0 }
    stat.total++
    if (q.passed) stat.passed++
    surahStats.set(q.surahId, stat)
  }
  let strongestSurahId: number | null = null
  let strongestRate = 0
  for (const [id, stat] of surahStats) {
    const rate = stat.passed / stat.total
    if (rate > strongestRate) { strongestRate = rate; strongestSurahId = id }
  }

  // Weakest area
  const accuracies = questions.filter(q => q.accuracy !== null).map(q => q.accuracy!)
  const averageAccuracy = accuracies.length > 0
    ? Math.round(accuracies.reduce((s, a) => s + a, 0) / accuracies.length)
    : 0

  const recalls = questions.filter(q => q.recallScore !== null).map(q => q.recallScore!)
  const averageRecall = recalls.length > 0
    ? Math.round(recalls.reduce((s, r) => s + r, 0) / recalls.length)
    : 0

  const consistencies = questions.filter(q => q.consistencyScore !== null).map(q => q.consistencyScore!)
  const averageConsistency = consistencies.length > 0
    ? Math.round(consistencies.reduce((s, c) => s + c, 0) / consistencies.length)
    : 0

  const weakestArea = averageRecall < averageAccuracy
    ? 'Recall (independent memory)'
    : averageAccuracy < 80 ? 'Pronunciation / accuracy'
    : null

  // Review recommendations: failed questions
  const reviewRecommendations = questions
    .filter(q => q.passed === false || (q.accuracy !== null && q.accuracy < 70))
    .map(q => ({
      surahId: q.surahId,
      ayahNumber: q.ayahNumber,
      reason: q.passed === false ? 'Failed in test' : 'Low accuracy',
    }))

  return {
    id: `test-${Date.now()}`,
    date: localDateString(),
    mode,
    difficulty,
    totalQuestions: completed.length,
    passed,
    needsReview,
    totalHintsUsed,
    strongestSurahId,
    weakestTestedArea: weakestArea || 'None',
    reviewRecommendations,
    questions,
    averageAccuracy,
    averageRecall,
    averageConsistency,
    durationSeconds,
    completedAt: new Date().toISOString(),
  }
}

/**
 * Score a question based on transcript accuracy + hints used + retries.
 * Separate scores for textual accuracy, independent recall, consistency.
 */
export function scoreQuestion(
  transcript: string,
  correctText: string,
  hintsUsed: HintType[],
  retries: number
): { accuracy: number; recallScore: number; consistencyScore: number } {
  // Textual accuracy: word-level comparison
  const recitedWords = transcript.split(/\s+/).filter(Boolean)
  const correctWords = correctText.split(/\s+/).filter(Boolean)
  const matched = recitedWords.filter((w, i) => w === correctWords[i]).length
  const total = Math.max(recitedWords.length, correctWords.length)
  const accuracy = total > 0 ? Math.round((matched / total) * 100) : 0

  // Recall score: reduced by hints and retries
  const hintPenalty = hintsUsed.length * 15
  const retryPenalty = Math.max(0, retries - 1) * 10
  const recallScore = Math.max(0, Math.min(100, accuracy - hintPenalty - retryPenalty))

  // Consistency: how evenly the ayah was recalled (bonus for completing without major gaps)
  const gapPenalty = correctWords.length > 0
    ? Math.round((1 - matched / correctWords.length) * 30)
    : 0
  const consistencyScore = Math.max(0, Math.min(100, accuracy - gapPenalty))

  return { accuracy, recallScore, consistencyScore }
}
