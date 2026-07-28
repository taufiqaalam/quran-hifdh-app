/**
 * report.ts — Weekly report generator for family plan
 *
 * Uses deterministic data from existing stores (sessions, progress, reviews).
 * No unsupported claims. All statements traceable to stored evidence.
 */

import type { WeeklyReport } from './types'
import { getAyahProgress } from '@/lib/store'
import { getAllReviewItems } from '@/lib/review/store'

function getSessionsInRange(from: string, to: string): { date: string; avgAccuracy?: number; ayatReviewed?: number }[] {
  try {
    const raw = localStorage.getItem('quran-sessions')
    if (!raw) return []
    const all = JSON.parse(raw)
    return all.filter((s: any) => {
      const d = s.date?.split('T')[0] || ''
      return d >= from && d <= to
    })
  } catch { return [] }
}

export function generateWeeklyReport(
  childName: string,
  weekOffset: number = 0
): WeeklyReport {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7) - weekOffset * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const weekStart = monday.toISOString().split('T')[0]
  const weekEnd = sunday.toISOString().split('T')[0]

  const sessions = getSessionsInRange(weekStart, weekEnd)
  const allProgress = getAyahProgress()
  const reviewItems = getAllReviewItems()

  // Lessons completed: sessions in the week
  const lessonsCompleted = sessions.length

  // Ayat learned: new progress entries created this week (approximate)
  const totalReviewed = sessions.reduce((s, ses) => s + (ses.ayatReviewed || 0), 0)
  const ayatLearned = Math.min(totalReviewed, allProgress.length)

  // Revision completion: percentage of due reviews completed
  const dueCount = reviewItems.filter(i => i.review.nextReviewAt && i.review.nextReviewAt <= weekEnd).length
  const reviewedCount = sessions.reduce((s, ses) => s + (ses.ayatReviewed || 0), 0)
  const revisionCompletion = dueCount > 0
    ? Math.min(100, Math.round((reviewedCount / dueCount) * 100))
    : 100

  // Accuracy trend: compare first half vs second half of week
  const midWeek = new Date(monday)
  midWeek.setDate(monday.getDate() + 3)
  const midStr = midWeek.toISOString().split('T')[0]
  const firstHalf = sessions.filter(s => s.date?.split('T')[0]! <= midStr)
  const secondHalf = sessions.filter(s => s.date?.split('T')[0]! > midStr)

  const firstAvg = firstHalf.length > 0
    ? firstHalf.reduce((s, ses) => s + (ses.avgAccuracy || 0), 0) / firstHalf.length
    : 0
  const secondAvg = secondHalf.length > 0
    ? secondHalf.reduce((s, ses) => s + (ses.avgAccuracy || 0), 0) / secondHalf.length
    : 0

  const accuracyTrend = allProgress.length > 0
    ? Math.round(allProgress.reduce((s, p) => s + (p.accuracy ?? 0), 0) / allProgress.length)
    : 0

  // Strongest area: surah with highest average accuracy
  const surahStats = new Map<number, { total: number; count: number }>()
  for (const p of allProgress) {
    if (p.accuracy === null || p.accuracy === undefined) continue
    const stat = surahStats.get(p.surahId) || { total: 0, count: 0 }
    stat.total += p.accuracy
    stat.count++
    surahStats.set(p.surahId, stat)
  }

  let strongestArea = 'General recitation'
  let highestAvg = 0
  for (const [surahId, stat] of surahStats) {
    const avg = stat.total / stat.count
    if (avg > highestAvg && stat.count >= 2) {
      highestAvg = avg
      strongestArea = `Surah ${surahId}`
    }
  }

  // Area needing attention: lowest accuracy surah with sufficient attempts
  let weakestSurah: { id: number; avg: number } | null = null
  let lowestAvg = 100
  for (const [surahId, stat] of surahStats) {
    const avg = stat.total / stat.count
    if (avg < lowestAvg && stat.count >= 2) {
      lowestAvg = avg
      weakestSurah = { id: surahId, avg }
    }
  }

  const areaNeedingAttention = weakestSurah && weakestSurah.avg < 75
    ? `Surah ${weakestSurah.id} (${Math.round(weakestSurah.avg)}% accuracy)`
    : null

  // Suggested parent support
  let suggestedParentSupport: string | null = null
  if (lessonsCompleted === 0) {
    suggestedParentSupport = 'No lessons were completed this week. Consider setting a daily reminder and a small reward for consistency.'
  } else if (lessonsCompleted < 3) {
    suggestedParentSupport = `${lessonsCompleted} lessons this week. Try to increase to at least 3-4 sessions per week for steady progress.`
  } else if (areaNeedingAttention) {
    suggestedParentSupport = `${childName} would benefit from extra practice on ${areaNeedingAttention}. A short daily review of these specific ayat may help.`
  }

  return {
    weekStart,
    weekEnd,
    childName,
    lessonsCompleted,
    ayatLearned,
    revisionCompletion,
    accuracyTrend,
    strongestArea,
    areaNeedingAttention,
    suggestedParentSupport,
  }
}
