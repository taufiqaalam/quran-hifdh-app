/**
 * generator.ts — Question generation from confirmed memorised range only
 *
 * NEVER generates Quran text — all text sourced from lib/quran-data.
 * Questions limited to ayat with accuracy >= 80% or status 'memorised'.
 */

import type { TestQuestion, TestMode, TestDifficulty } from './types'
import { getAyahProgress } from '@/lib/store'
import { getAyah, getComparisonText } from '@/lib/quran-data'

export interface GenerateOptions {
  mode: TestMode
  difficulty: TestDifficulty
  count: number
}

/**
 * Get the user's confirmed memorised range (accuracy >= 80% or status 'memorised').
 */
function getMemorisedAyat(): { surahId: number; ayahNumber: number; accuracy: number }[] {
  const all = getAyahProgress()
  return all
    .filter(a => a.status === 'memorised' || (a.accuracy ?? 0) >= 80)
    .map(a => ({ surahId: a.surahId, ayahNumber: a.ayahNumber, accuracy: a.accuracy ?? 80 }))
}

/**
 * Generate a list of test questions.
 * Returns empty array if insufficient memorised ayat.
 */
export async function generateQuestions(options: GenerateOptions): Promise<TestQuestion[]> {
  const memorised = getMemorisedAyat()
  if (memorised.length === 0) return []

  const questions: TestQuestion[] = []
  const maxQuestions = Math.min(options.count, memorised.length)

  // Shuffle for variety
  const shuffled = [...memorised].sort(() => Math.random() - 0.5)
  const selected = shuffled.slice(0, maxQuestions)

  for (let i = 0; i < selected.length; i++) {
    const item = selected[i]
    const ayah = await getAyah(item.surahId, item.ayahNumber)
    if (!ayah) continue

    const comparisonText = getComparisonText(ayah)
    const words = comparisonText.split(/\s+/).filter(Boolean)
    let promptWordCount = 0
    let hiddenWordCount = 0
    let adjacentOffset = 0

    switch (options.mode) {
      case 'continue-ayah':
        promptWordCount = options.difficulty === 'easy' ? Math.ceil(words.length * 0.4)
          : options.difficulty === 'normal' ? Math.ceil(words.length * 0.2)
          : 1
        break
      case 'complete-ending':
        hiddenWordCount = options.difficulty === 'easy' ? Math.ceil(words.length * 0.3)
          : options.difficulty === 'normal' ? Math.ceil(words.length * 0.5)
          : Math.ceil(words.length * 0.7)
        break
      case 'prev-next-ayah':
        adjacentOffset = i % 2 === 0 ? -1 : 1
        break
      default:
        break
    }

    questions.push({
      id: `${item.surahId}:${item.ayahNumber}:${options.mode}:${Date.now()}:${i}`,
      mode: options.mode,
      surahId: item.surahId,
      ayahNumber: item.ayahNumber,
      promptWordCount,
      hiddenWordCount,
      adjacentOffset,
      correctText: comparisonText,
      passed: null,
      hintsUsed: [],
      accuracy: null,
      recallScore: null,
      consistencyScore: null,
      retries: 0,
      responseDelay: null,
    })
  }

  return questions
}

/**
 * Get surah names for display.
 */
const SURAH_NAMES: Record<number, string> = {
  1: 'Al-Fatiha', 78: "An-Naba'",
}

export function getSurahName(id: number): string {
  return SURAH_NAMES[id] || `Surah ${id}`
}
