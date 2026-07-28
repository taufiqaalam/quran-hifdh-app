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

type MismatchType = 'omitted' | 'substituted' | 'inserted'

interface WordMismatch {
  type: MismatchType
  expected: string | null
  heard: string | null
  ayahNumber: number | null
}

interface ComparedWords {
  accuracy: number
  correctWords: string[]
  wrongWords: string[]
  skippedWords: string[]
  mismatches: WordMismatch[]
  mismatchCount: number
  affectedAyat: number[]
}

interface PassageInput {
  ayahNumber: number
  text: string
}

interface ArabicToken {
  display: string
  normalised: string
  ayahNumber: number | null
}

const ARABIC_MARKS = /[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g
const NON_ARABIC = /[^\u0621-\u063A\u0641-\u064A]/g

function normaliseArabicWord(word: string): string {
  return word
    .replace(ARABIC_MARKS, '')
    .replace(/[ٱإأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(NON_ARABIC, '')
}

function tokeniseArabic(text: string, ayahNumber: number | null = null): ArabicToken[] {
  return text
    .split(/\s+/)
    .map(display => ({ display, normalised: normaliseArabicWord(display), ayahNumber }))
    .filter(token => token.normalised.length > 0)
}

function compareArabicWords(
  correctText: string,
  recitedText: string,
  passages: PassageInput[] = [],
): ComparedWords {
  const expected = passages.length > 0
    ? passages.flatMap(passage => tokeniseArabic(passage.text, passage.ayahNumber))
    : tokeniseArabic(correctText)
  const heard = tokeniseArabic(recitedText)

  const correctWords: string[] = []
  const wrongWords: string[] = []
  const skippedWords: string[] = []
  const mismatches: WordMismatch[] = []
  const affectedAyat = new Set<number>()
  const lookAhead = 12
  let mismatchCount = 0
  let expectedIndex = 0
  let heardIndex = 0

  const addMismatch = (mismatch: WordMismatch) => {
    mismatchCount += 1
    if (mismatch.expected && wrongWords.length < 12) wrongWords.push(mismatch.expected)
    if (mismatch.type === 'inserted' && mismatch.heard && wrongWords.length < 12) {
      wrongWords.push(mismatch.heard)
    }
    if (mismatch.type === 'omitted' && mismatch.expected && skippedWords.length < 12) {
      skippedWords.push(mismatch.expected)
    }
    if (mismatch.ayahNumber !== null) affectedAyat.add(mismatch.ayahNumber)
    if (mismatches.length < 8) mismatches.push(mismatch)
  }

  while (expectedIndex < expected.length && heardIndex < heard.length) {
    const expectedToken = expected[expectedIndex]
    const heardToken = heard[heardIndex]

    if (expectedToken.normalised === heardToken.normalised) {
      correctWords.push(expectedToken.display)
      expectedIndex += 1
      heardIndex += 1
      continue
    }

    const expectedOffset = expected
      .slice(expectedIndex + 1, expectedIndex + 1 + lookAhead)
      .findIndex(token => token.normalised === heardToken.normalised)
    const heardOffset = heard
      .slice(heardIndex + 1, heardIndex + 1 + lookAhead)
      .findIndex(token => token.normalised === expectedToken.normalised)

    if (expectedOffset >= 0 && (heardOffset < 0 || expectedOffset <= heardOffset)) {
      const omissions = expectedOffset + 1
      for (let offset = 0; offset < omissions; offset += 1) {
        const omitted = expected[expectedIndex + offset]
        addMismatch({
          type: 'omitted',
          expected: omitted.display,
          heard: null,
          ayahNumber: omitted.ayahNumber,
        })
      }
      expectedIndex += omissions
      continue
    }

    if (heardOffset >= 0) {
      const insertions = heardOffset + 1
      for (let offset = 0; offset < insertions; offset += 1) {
        addMismatch({
          type: 'inserted',
          expected: null,
          heard: heard[heardIndex + offset].display,
          ayahNumber: expectedToken.ayahNumber,
        })
      }
      heardIndex += insertions
      continue
    }

    addMismatch({
      type: 'substituted',
      expected: expectedToken.display,
      heard: heardToken.display,
      ayahNumber: expectedToken.ayahNumber,
    })
    expectedIndex += 1
    heardIndex += 1
  }

  while (expectedIndex < expected.length) {
    const omitted = expected[expectedIndex]
    addMismatch({
      type: 'omitted',
      expected: omitted.display,
      heard: null,
      ayahNumber: omitted.ayahNumber,
    })
    expectedIndex += 1
  }

  while (heardIndex < heard.length) {
    addMismatch({
      type: 'inserted',
      expected: null,
      heard: heard[heardIndex].display,
      ayahNumber: expected.at(-1)?.ayahNumber ?? null,
    })
    heardIndex += 1
  }

  const comparisonLength = Math.max(expected.length, heard.length, 1)
  return {
    accuracy: Math.round((correctWords.length / comparisonLength) * 100),
    correctWords,
    wrongWords,
    skippedWords,
    mismatches,
    mismatchCount,
    affectedAyat: [...affectedAyat],
  }
}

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
    const comparison = compareArabicWords(correctText, recitedText, safePassages)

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
