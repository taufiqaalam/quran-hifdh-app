/**
 * generator.ts — Deterministic daily lesson generator
 *
 * Rules (from spec):
 * - Prioritise weak and overdue review
 * - Do not add new if recent accuracy < threshold (60%)
 * - Reduce new after missed days
 * - Never stack all missed new ayat
 * - Preserve existing lesson plans (regenerate only when none exists for today)
 */

import type { DailyLesson, LessonItem, MemorisationGoal, LessonItemStatus } from './types'
import { getLesson, getRecentLessons, saveLesson, todayDateString } from './store'
import { getGoal } from './goal'
import { getAyahProgress, getStats } from '@/lib/store'
import { getAllReviewItems } from '@/lib/review/store'
import { isDue, daysOverdue } from '@/lib/review/sm2'
import { runFullAnalysis } from '@/lib/analytics/service'

// ---------- helpers ----------

function isStudyDay(date: Date, goal: MemorisationGoal): boolean {
  const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const
  const day = dayNames[date.getDay()]
  return goal.studyDays.includes(day)
}

function daysBetween(a: Date, b: Date): number {
  return Math.floor((b.getTime() - a.getTime()) / 86400000)
}

function countMissedDays(goal: MemorisationGoal): number {
  const lessons = getRecentLessons(30)
  const studiedDates = new Set(lessons.filter(l => l.status === 'completed').map(l => l.date))
  const today = new Date()
  let missed = 0
  for (let i = 1; i <= 14; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const ds = d.toISOString().split('T')[0]
    if (!studiedDates.has(ds) && isStudyDay(d, goal)) missed++
  }
  return missed
}

function getWeakAyat(): { surahId: number; ayahNumber: number; accuracy: number }[] {
  const all = getAyahProgress()
  return all
    .filter(a => a.accuracy !== null && a.accuracy < 70)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
    .map(a => ({ surahId: a.surahId, ayahNumber: a.ayahNumber, accuracy: a.accuracy ?? 0 }))
}

function getCompletedAyat(): Set<string> {
  const all = getAyahProgress()
  return new Set(all.filter(a => a.status === 'memorised' || a.accuracy >= 80).map(a => `${a.surahId}:${a.ayahNumber}`))
}

function getReviewedAyat(): Set<string> {
  const all = getAyahProgress()
  return new Set(all.map(a => `${a.surahId}:${a.ayahNumber}`))
}

function nextNewAyah(
  goal: MemorisationGoal,
  completedKeys: Set<string>,
  existingItems: Set<string>
): { surahId: number; ayahNumber: number } | null {
  // Scan forward from start position to find first uncompleted ayah
  const maxScanAyat = 500 // safety limit
  let surahId = goal.startSurahId
  let ayahNumber = goal.startAyahNumber

  for (let i = 0; i < maxScanAyat; i++) {
    const key = `${surahId}:${ayahNumber}`
    if (!completedKeys.has(key) && !existingItems.has(key)) {
      return { surahId, ayahNumber }
    }
    ayahNumber++
    // If we exceed the surah count, move to next surah
    if (ayahNumber > getSurahAyahCount(surahId)) {
      surahId++
      ayahNumber = 1
      if (surahId > 114) return null // finished whole Quran
    }
  }
  return null
}

// Approximate ayah counts for scanning
function getSurahAyahCount(id: number): number {
  const counts: Record<number, number> = {
    1: 7, 2: 286, 3: 200, 4: 176, 5: 120, 6: 165, 7: 206, 8: 75, 9: 129, 10: 109,
    11: 123, 12: 111, 13: 43, 14: 52, 15: 99, 16: 128, 17: 111, 18: 110, 19: 98, 20: 135,
    21: 112, 22: 78, 23: 118, 24: 64, 25: 77, 26: 227, 27: 93, 28: 88, 29: 69, 30: 60,
    31: 34, 32: 30, 33: 73, 34: 54, 35: 45, 36: 83, 37: 182, 38: 88, 39: 75, 40: 85,
    41: 54, 42: 53, 43: 89, 44: 59, 45: 37, 46: 35, 47: 38, 48: 29, 49: 18, 50: 45,
    51: 60, 52: 49, 53: 62, 54: 55, 55: 78, 56: 96, 57: 29, 58: 22, 59: 24, 60: 13,
    61: 14, 62: 11, 63: 11, 64: 18, 65: 12, 66: 12, 67: 30, 68: 52, 69: 52, 70: 44,
    71: 28, 72: 28, 73: 20, 74: 56, 75: 40, 76: 31, 77: 50, 78: 40, 79: 46, 80: 42,
    81: 29, 82: 19, 83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20,
    91: 15, 92: 21, 93: 11, 94: 8, 95: 8, 96: 19, 97: 5, 98: 8, 99: 8, 100: 11,
    101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7, 108: 3, 109: 6, 110: 3,
    111: 5, 112: 4, 113: 5, 114: 6,
  }
  return counts[id] || 40
}

// ---------- main generator ----------

export interface GenerateOptions {
  forceRegenerate?: boolean
  goalOverride?: MemorisationGoal
}

export function generateDailyLesson(options: GenerateOptions = {}): DailyLesson {
  const today = todayDateString()
  const goal = options.goalOverride || getGoal()

  // If lesson already exists and not forced, return it
  if (!options.forceRegenerate) {
    const existing = getLesson(today)
    if (existing && existing.status === 'planned') return existing
  }

  // Check if today is a study day
  const todayDate = new Date()
  if (!isStudyDay(todayDate, goal)) {
    return {
      id: today,
      date: today,
      status: 'missed',
      items: [],
      estimatedMinutes: 0,
      startedAt: null,
      completedAt: null,
      averageAccuracy: null,
      weakWords: [],
      notes: 'Rest day. No lesson scheduled.',
      generatedAt: new Date().toISOString(),
    }
  }

  const weakAyat = getWeakAyat()
  const completedKeys = getCompletedAyat()
  const reviewedKeys = getReviewedAyat()
  const missedDays = countMissedDays(goal)
  const stats = getStats()

  // Determine how many new ayat to assign
  let maxNew = goal.revisionOnly ? 0 : goal.maxNewAyatPerDay
  if (missedDays >= 2) maxNew = Math.max(1, Math.floor(maxNew / 2)) // reduce after absence
  if (goal.pace === 'relaxed') maxNew = Math.max(1, maxNew - 1)
  if (goal.pace === 'intense') maxNew = Math.min(10, maxNew + 1)

  // Check recent accuracy threshold
  const recent = getRecentLessons(3).filter(l => l.averageAccuracy !== null)
  const recentAvg = recent.length > 0
    ? recent.reduce((s, l) => s + (l.averageAccuracy ?? 0), 0) / recent.length
    : stats.averageAccuracy

  if (recentAvg < 60 && maxNew > 0 && stats.total > 0) {
    maxNew = 0 // no new until review accuracy improves
  }

  // Analytics: check for high weakness count — reduce new content
  const analytics = runFullAnalysis()
  if (analytics.weakAyat.length >= 3 && maxNew > 1) {
    maxNew = Math.max(1, maxNew - 1)
  }

  // Build items
  const items: LessonItem[] = []
  const existingItemKeys = new Set<string>()

  // --- Warm-up (1-2 recent memorised ayat) ---
  const allProgress = getAyahProgress()
  const recentMemorised = allProgress
    .filter(a => a.status === 'memorised' || (a.accuracy ?? 0) >= 80)
    .sort((a, b) => (b.lastReviewedAt || '').localeCompare(a.lastReviewedAt || ''))
    .slice(0, 2)

  for (const a of recentMemorised) {
    const key = `${a.surahId}:${a.ayahNumber}`
    if (!existingItemKeys.has(key)) {
      items.push({ surahId: a.surahId, ayahNumber: a.ayahNumber, type: 'warmup', accuracy: null, attempts: 0, status: 'pending', completedAt: null })
      existingItemKeys.add(key)
    }
  }

  // --- Review (SM-2 due items first, then weak ayat) ---
  const reviewItems = getAllReviewItems()
  const dueReviewItems = reviewItems
    .filter(item => isDue(item.review, today))
    .sort((a, b) => daysOverdue(b.review, today) - daysOverdue(a.review, today))
    .slice(0, 5)

  for (const item of dueReviewItems) {
    const key = `${item.surahId}:${item.ayahNumber}`
    if (!existingItemKeys.has(key)) {
      items.push({ surahId: item.surahId, ayahNumber: item.ayahNumber, type: 'review', accuracy: null, attempts: 0, status: 'pending', completedAt: null })
      existingItemKeys.add(key)
    }
  }

  // Fallback to weak ayat if not enough due items
  if (dueReviewItems.length < 3) {
    const weakFallback = weakAyat.slice(0, 5 - dueReviewItems.length)
    for (const w of weakFallback) {
      const key = `${w.surahId}:${w.ayahNumber}`
      if (!existingItemKeys.has(key)) {
        items.push({ surahId: w.surahId, ayahNumber: w.ayahNumber, type: 'review', accuracy: null, attempts: 0, status: 'pending', completedAt: null })
        existingItemKeys.add(key)
      }
    }
  }

  // --- New memorisation ---
  if (maxNew > 0) {
    for (let i = 0; i < maxNew; i++) {
      const next = nextNewAyah(goal, completedKeys, existingItemKeys)
      if (!next) break
      const key = `${next.surahId}:${next.ayahNumber}`
      if (!existingItemKeys.has(key)) {
        items.push({ surahId: next.surahId, ayahNumber: next.ayahNumber, type: 'new', accuracy: null, attempts: 0, status: 'pending', completedAt: null })
        existingItemKeys.add(key)
      }
    }
  }

  // Estimate duration (rough: 2 min per review item, 3 min per new item)
  const reviewCount = items.filter(i => i.type === 'review' || i.type === 'warmup').length
  const newCount = items.filter(i => i.type === 'new').length
  const estimatedMinutes = Math.min(60, reviewCount * 2 + newCount * 3)

  const lesson: DailyLesson = {
    id: today,
    date: today,
    status: 'planned',
    items,
    estimatedMinutes,
    startedAt: null,
    completedAt: null,
    averageAccuracy: null,
    weakWords: [],
    notes: missedDays >= 2
      ? `You missed ${missedDays} study day(s). I have reduced today's new material and prioritised review.`
      : goal.revisionOnly
      ? 'Revision-only mode. No new memorisation today.'
      : analytics.weakAyat.length > 0
      ? `Today's lesson: ${reviewCount} review item(s), ${newCount} new item(s). ${analytics.weakAyat.length} weak ayat identified — prioritising review.`
      : `Today's lesson: ${reviewCount} review item(s), ${newCount} new item(s).`,
    generatedAt: new Date().toISOString(),
  }

  saveLesson(lesson)
  return lesson
}

/** Get today's lesson (generates one if none exists) */
export function getOrCreateTodayLesson(): DailyLesson {
  const existing = getLesson(todayDateString())
  if (existing) return existing
  return generateDailyLesson()
}
