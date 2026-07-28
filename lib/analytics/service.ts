/**
 * service.ts — Recitation Weakness Intelligence engine
 *
 * All computations are from structured stored data (SM-2 review states + sessions).
 * No LLM used for core calculations. Every insight has supporting evidence.
 */

import type { Insight, InsightType, EvidencePiece, AnalyticsResult } from './types'
import { INSIGHT_THRESHOLDS } from './types'
import { getAllReviewItems } from '@/lib/review/store'
import { getAyahProgress } from '@/lib/store'
import { getSurahName } from '@/lib/test/generator'

// ---------- helpers ----------

function todayISO(): string {
  return new Date().toISOString().split('T')[0]
}

function ayahRef(surahId: number, ayahNumber: number): string {
  return `${getSurahName(surahId)} (${surahId}:${ayahNumber})`
}

// ---------- insight generators ----------

function generateWeakAyahInsights(): Insight[] {
  const items = getAllReviewItems()
  const insights: Insight[] = []

  for (const item of items) {
    const r = item.review
    if ((r.lapses ?? 0) >= INSIGHT_THRESHOLDS.weakLapseThreshold && (r.repetitions ?? 0) >= INSIGHT_THRESHOLDS.minAttempts) {
      insights.push({
        id: `weak-${item.surahId}-${item.ayahNumber}-${Date.now()}`,
        type: 'weak_ayah',
        title: `${ayahRef(item.surahId, item.ayahNumber)} needs attention`,
        description: `You have had difficulty with this ayah in ${r.lapses} of your last ${r.repetitions + r.lapses} attempts. It has been reset and requires focused practice.`,
        evidence: [{
          description: `Failed ${r.lapses} time(s) across ${r.repetitions + r.lapses} total attempt(s)`,
          references: [{ surahId: item.surahId, ayahNumber: item.ayahNumber }],
          values: [r.lapses, r.repetitions, r.easeFactor.toFixed(2)],
        }],
        confidence: Math.min(100, Math.round((r.lapses / Math.max(1, r.repetitions + r.lapses)) * 100)),
        affectedAyat: [{ surahId: item.surahId, ayahNumber: item.ayahNumber }],
        dateRange: { from: r.lastReviewedAt || todayISO(), to: todayISO() },
        recommendedAction: `Practice ${ayahRef(item.surahId, item.ayahNumber)} in the Review page. Start with the text visible, then attempt blind recitation.`,
        generatedAt: new Date().toISOString(),
      })
    }
  }

  return insights
}

function generateRepeatedLapseInsights(): Insight[] {
  const items = getAllReviewItems()
  const insights: Insight[] = []

  // Group by surah to find ayat with repeated failures
  const surahMap = new Map<number, typeof items>()
  for (const item of items) {
    if ((item.review.lapses ?? 0) >= 1) {
      const existing = surahMap.get(item.surahId) || []
      existing.push(item)
      surahMap.set(item.surahId, existing)
    }
  }

  for (const [surahId, surahItems] of surahMap) {
    const multipleLapses = surahItems.filter(i => (i.review.lapses ?? 0) >= INSIGHT_THRESHOLDS.minOccurrences)
    if (multipleLapses.length >= INSIGHT_THRESHOLDS.minOccurrences) {
      insights.push({
        id: `lapse-${surahId}-${Date.now()}`,
        type: 'repeated_lapse',
        title: `Multiple ayat need review in ${getSurahName(surahId)}`,
        description: `In ${getSurahName(surahId)}, ${multipleLapses.length} ayat have been reset one or more times. This suggests the surah may benefit from a complete review session.`,
        evidence: [{
          description: `${multipleLapses.length} ayat with repeated failures`,
          references: multipleLapses.map(i => ({ surahId: i.surahId, ayahNumber: i.ayahNumber })),
          values: multipleLapses.map(i => i.review.lapses),
        }],
        confidence: Math.min(100, multipleLapses.length * 20),
        affectedAyat: multipleLapses.map(i => ({ surahId: i.surahId, ayahNumber: i.ayahNumber })),
        dateRange: { from: todayISO(), to: todayISO() },
        recommendedAction: `Spend a full session reviewing these ayat in ${getSurahName(surahId)}. Use the Review page with 'Difficult' mode.`,
        generatedAt: new Date().toISOString(),
      })
    }
  }

  return insights
}

function generateStrengthInsights(): Insight[] {
  const items = getAllReviewItems()
  const insights: Insight[] = []

  const strong = items.filter(i =>
    (i.review.easeFactor ?? 2.5) >= 3.0 &&
    (i.review.repetitions ?? 0) >= 3 &&
    (i.review.lapses ?? 0) === 0
  )

  if (strong.length >= INSIGHT_THRESHOLDS.minOccurrences) {
    // Group by surah
    const surahMap = new Map<number, typeof strong>()
    for (const item of strong) {
      const existing = surahMap.get(item.surahId) || []
      existing.push(item)
      surahMap.set(item.surahId, existing)
    }

    for (const [surahId, ayat] of surahMap) {
      if (ayat.length >= 2) {
        insights.push({
          id: `strength-${surahId}-${Date.now()}`,
          type: 'strength',
          title: `Strong retention in ${getSurahName(surahId)}`,
          description: `You have consistently recalled ${ayat.length} ayat in ${getSurahName(surahId)} without any failures. Ease factor is above 3.0 for each.`,
          evidence: [{
            description: `${ayat.length} ayat with ease factor ≥ 3.0, zero lapses`,
            references: ayat.map(i => ({ surahId: i.surahId, ayahNumber: i.ayahNumber })),
            values: ayat.map(i => `${i.review.easeFactor.toFixed(2)} EF`),
          }],
          confidence: Math.min(100, ayat.length * 15 + 50),
          affectedAyat: ayat.map(i => ({ surahId: i.surahId, ayahNumber: i.ayahNumber })),
          dateRange: { from: todayISO(), to: todayISO() },
          recommendedAction: `Continue your current review schedule for ${getSurahName(surahId)}. These ayat are well-established.`,
          generatedAt: new Date().toISOString(),
        })
      }
    }
  }

  return insights
}

function generateInconsistentRevisionInsight(): Insight[] {
  const sessions = getAllSessionsFromLocal()
  const insights: Insight[] = []

  if (sessions.length >= 3) {
    // Check gaps between sessions
    const dates = sessions.map(s => s.date?.split('T')[0] || '').filter(Boolean).sort()
    const gaps: number[] = []
    for (let i = 1; i < dates.length; i++) {
      const diff = Math.round((new Date(dates[i]).getTime() - new Date(dates[i - 1]).getTime()) / 86400000)
      if (diff > INSIGHT_THRESHOLDS.maxDaysSinceReview) gaps.push(diff)
    }

    if (gaps.length >= 2) {
      insights.push({
        id: `inconsistent-${Date.now()}`,
        type: 'inconsistent_revision',
        title: 'Irregular review pattern detected',
        description: `You have had ${gaps.length} gaps of ${Math.max(...gaps)} days or more between sessions. Regular daily practice is more effective than occasional long sessions.`,
        evidence: [{
          description: `${gaps.length} gaps exceeding ${INSIGHT_THRESHOLDS.maxDaysSinceReview} days`,
          references: [],
          values: gaps,
        }],
        confidence: Math.min(100, gaps.length * 20),
        affectedAyat: [],
        dateRange: { from: dates[0] || todayISO(), to: todayISO() },
        recommendedAction: 'Try to practise for at least 10 minutes daily rather than skipping days. Even a quick review of 2-3 ayat helps retention.',
        generatedAt: new Date().toISOString(),
      })
    }
  }

  return insights
}

let allSessionsCache: { date?: string; ayatReviewed?: number; avgAccuracy?: number }[] = []
function getAllSessionsFromLocal(): { date?: string; ayatReviewed?: number; avgAccuracy?: number }[] {
  if (allSessionsCache.length > 0) return allSessionsCache
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('quran-sessions')
      if (raw) allSessionsCache = JSON.parse(raw)
    }
  } catch { /* ignore */ }
  return allSessionsCache
}

// ---------- main analysis ----------

export function runFullAnalysis(): AnalyticsResult {
  const weakInsights = generateWeakAyahInsights()
  const lapseInsights = generateRepeatedLapseInsights()
  const strengthInsights = generateStrengthInsights()
  const revisionInsight = generateInconsistentRevisionInsight()

  const items = getAllReviewItems()
  const progress = getAyahProgress()

  // Weak ayat list
  const weakAyat = items
    .filter(i => (i.review.lapses ?? 0) >= INSIGHT_THRESHOLDS.minOccurrences)
    .map(i => ({ surahId: i.surahId, ayahNumber: i.ayahNumber, lapses: i.review.lapses ?? 0, easeFactor: i.review.easeFactor }))
    .sort((a, b) => b.lapses - a.lapses)

  // Recommended practice
  const recommendedPractice: string[] = []
  if (weakAyat.length > 0) recommendedPractice.push(`Review ${weakAyat.length} weak ayat in the Review page`)
  if (strengthInsights.length > 0) recommendedPractice.push('Maintain strong ayat with weekly review')
  if (revisionInsight.length > 0) recommendedPractice.push('Establish a daily practice routine')
  if (items.length === 0) recommendedPractice.push('Start by memorising a few ayat using the Recite page')

  const totalAttempts = items.reduce((s, i) => s + (i.review.repetitions ?? 0) + (i.review.lapses ?? 0), 0)

  return {
    generatedAt: new Date().toISOString(),
    strengths: strengthInsights,
    weaknesses: [...weakInsights, ...lapseInsights, ...revisionInsight],
    frequentlyMissedWords: [], // No per-word data stored currently
    weakAyat,
    recentImprovement: [],
    recommendedPractice,
    totalAyatAnalysed: items.length,
    totalAttemptsAnalysed: totalAttempts,
  }
}

/**
 * Get teacher explanation text based on analytics.
 */
export function getTeacherAnalysisText(result: AnalyticsResult): string {
  if (result.totalAyatAnalysed === 0) {
    return 'You have not memorised any ayat yet. Start with the Recite page and I will analyse your recitation as you progress.'
  }

  const parts: string[] = []

  if (result.strengths.length > 0) {
    const topStrength = result.strengths[0]
    parts.push(`You are doing well with ${topStrength.affectedAyat.length} ayat in your strong surahs.`)
  }

  if (result.weaknesses.length > 0) {
    const weakCount = result.weakAyat.length
    if (weakCount > 0) {
      parts.push(`I have identified ${weakCount} ayat that need attention.`)
    }
    if (result.weaknesses.some(w => w.type === 'inconsistent_revision')) {
      parts.push('Your practice has been irregular. Even 10 minutes daily helps more than a long session once a week.')
    }
  } else if (result.totalAyatAnalysed > 0) {
    parts.push('All your memorised ayat are well-maintained. Keep up the consistent review schedule.')
  }

  return parts.join(' ')
}
