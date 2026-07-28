/**
 * store.ts — Similar Ayat progress tracking in localStorage
 */

import type { SimilarAyahProgress } from './types'

const PROGRESS_KEY = 'quran-similar-progress'

function getAll(): Record<string, SimilarAyahProgress> {
  if (typeof window === 'undefined') return {}
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}') } catch { return {} }
}

function saveAll(data: Record<string, SimilarAyahProgress>): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(data))
}

export function getSimilarProgress(groupId: string): SimilarAyahProgress {
  const all = getAll()
  return all[groupId] || {
    groupId,
    practisedCount: 0,
    confusionCount: 0,
    correctCount: 0,
    lastPractised: null,
    nextReview: null,
    masteryLevel: 'new',
  }
}

export function recordSimilarAttempt(groupId: string, correct: boolean): void {
  const all = getAll()
  const current = all[groupId] || {
    groupId,
    practisedCount: 0,
    confusionCount: 0,
    correctCount: 0,
    lastPractised: null,
    nextReview: null,
    masteryLevel: 'new' as const,
  }

  current.practisedCount++
  if (correct) current.correctCount++
  else current.confusionCount++
  current.lastPractised = new Date().toISOString().split('T')[0]

  // Calculate mastery
  const accuracy = current.practisedCount > 0
    ? Math.round((current.correctCount / current.practisedCount) * 100)
    : 0

  if (current.practisedCount >= 5 && accuracy >= 90) current.masteryLevel = 'mastered'
  else if (current.practisedCount >= 3 && accuracy >= 70) current.masteryLevel = 'familiar'
  else if (current.practisedCount >= 1) current.masteryLevel = 'learning'

  // Set next review (SM-2 inspired simple schedule)
  if (current.masteryLevel === 'mastered') {
    const d = new Date(); d.setDate(d.getDate() + 30)
    current.nextReview = d.toISOString().split('T')[0]
  } else if (current.masteryLevel === 'familiar') {
    const d = new Date(); d.setDate(d.getDate() + 7)
    current.nextReview = d.toISOString().split('T')[0]
  } else {
    const d = new Date(); d.setDate(d.getDate() + 1)
    current.nextReview = d.toISOString().split('T')[0]
  }

  all[groupId] = current
  saveAll(all)
}

export function getSimilarSummary(): {
  total: number
  mastered: number
  familiar: number
  learning: number
} {
  const all = getAll()
  const entries = Object.values(all)
  return {
    total: entries.length,
    mastered: entries.filter(e => e.masteryLevel === 'mastered').length,
    familiar: entries.filter(e => e.masteryLevel === 'familiar').length,
    learning: entries.filter(e => e.masteryLevel === 'learning').length,
  }
}

export function getDueSimilarGroups(): string[] {
  const all = getAll()
  const today = new Date().toISOString().split('T')[0]
  return Object.entries(all)
    .filter(([_, p]) => p.nextReview && p.nextReview <= today)
    .map(([id, _]) => id)
}
