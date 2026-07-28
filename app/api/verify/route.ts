/**
 * POST /api/verify
 * 
 * Takes recited text + ayah reference, returns a deterministic word comparison.
 * Long selections return a capped, ayah-aware review focus.
 * This endpoint cannot assess audio pronunciation or Tajweed.
 * 
 * Client example:
 *   const res = await fetch('/api/verify', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({ recitedText, correctText, ayahRef })
 *   })
 *   const { accuracy, correctWords, wrongWords, suggestions } = await res.json()
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  compareArabicWords,
  type PassageInput,
} from '@/lib/recitation/compare'

export async function POST(req: NextRequest) {
  try {
    const { recitedText, correctText, ayahRef, passages = [] } = await req.json()

    if (!recitedText || !correctText) {
      return NextResponse.json(
        { success: false, error: 'Missing recitedText or correctText' },
        { status: 400 }
      )
    }

    const safePassages = Array.isArray(passages)
      ? passages.filter(
          (passage): passage is PassageInput =>
            Number.isInteger(passage?.ayahNumber) && typeof passage?.text === 'string',
        )
      : []
    const comparison = compareArabicWords(correctText.trim(), recitedText.trim(), safePassages)

    return NextResponse.json({
      success: true,
      ayahRef: ayahRef || 'Unknown',
      ...comparison,
      suggestions: comparison.mismatchCount > 0
        ? ['Review the first highlighted section and repeat it slowly.']
        : ['Repeat once more to strengthen your recall.'],
      overallTip: comparison.mismatchCount > 0
        ? 'Listen to the first weak section, then try it again.'
        : 'The compared words matched closely.',
    })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Verification failed' },
      { status: 500 }
    )
  }
}
