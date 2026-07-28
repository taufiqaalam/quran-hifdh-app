export type MismatchType = 'omitted' | 'substituted' | 'inserted'

export interface PassageInput {
  ayahNumber: number
  text: string
}

export interface WordMismatch {
  type: MismatchType
  expected: string | null
  heard: string | null
  ayahNumber: number | null
}

export interface ExpectedWordResult {
  word: string
  normalised: string
  correct: boolean
  type: 'matched' | 'omitted' | 'substituted'
  heard: string | null
  ayahNumber: number | null
}

export interface PassageResult {
  ayahNumber: number
  accuracy: number
  matchedWords: number
  totalWords: number
  mismatchCount: number
}

export interface ComparedWords {
  accuracy: number
  correctWords: string[]
  wrongWords: string[]
  skippedWords: string[]
  mismatches: WordMismatch[]
  mismatchCount: number
  affectedAyat: number[]
  wordResults: ExpectedWordResult[]
  passageResults: PassageResult[]
}

interface ArabicToken {
  display: string
  normalised: string
  variants: string[]
  ayahNumber: number | null
}

interface AlignmentStep {
  type: 'matched' | MismatchType
  expected: ArabicToken | null
  heard: ArabicToken | null
  ayahNumber: number | null
}

const ARABIC_MARKS = /[\u0610-\u061A\u0640\u064B-\u065F\u06D6-\u06ED]/g
const NON_ARABIC = /[^\u0621-\u063A\u0641-\u064A]/g
const MAX_REPORTED_WORDS = 12
const MAX_REPORTED_MISMATCHES = 8
const MAX_ALIGNMENT_CELLS = 45_000_000
const LEADING_BASMALA =
  /^\uFEFF?بِسْمِ\s+[ٱا]للَّهِ\s+[ٱا]لرَّحْمَٰنِ\s+[ٱا]لرَّحِيمِ\s*/

export function stripLeadingBasmala(text: string): string {
  return text.replace(LEADING_BASMALA, '').trim()
}

function normaliseArabicLetters(word: string): string {
  return word
    .normalize('NFKC')
    .replace(ARABIC_MARKS, '')
    .replace(/[ٱإأآ]/g, 'ا')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ى/g, 'ي')
    .replace(NON_ARABIC, '')
}

export function normaliseArabicWord(word: string): string {
  return normaliseArabicLetters(word.replace(/\u0670/g, ''))
}

export function normaliseArabicVariants(word: string): string[] {
  const withoutDaggerAlif = normaliseArabicWord(word)
  const withDaggerAlifExpanded = normaliseArabicLetters(word.replace(/\u0670/g, 'ا'))
  return [...new Set([withoutDaggerAlif, withDaggerAlifExpanded])].filter(Boolean)
}

function tokeniseArabic(text: string, ayahNumber: number | null = null): ArabicToken[] {
  return text
    .split(/\s+/)
    .map(display => ({
      display,
      normalised: normaliseArabicWord(display),
      variants: normaliseArabicVariants(display),
      ayahNumber,
    }))
    .filter(token => token.normalised.length > 0)
}

function tokensMatch(expected: ArabicToken, heard: ArabicToken): boolean {
  return expected.variants.some(variant => heard.variants.includes(variant))
}

function getExpectedTokens(correctText: string, passages: PassageInput[]): ArabicToken[] {
  return passages.length > 0
    ? passages.flatMap(passage => tokeniseArabic(passage.text, passage.ayahNumber))
    : tokeniseArabic(correctText)
}

/**
 * Globally aligns the expected and transcribed word sequences.
 *
 * A global edit-distance alignment prevents a single omitted, inserted, or
 * repeated word from shifting every following comparison. The operation matrix
 * stores one byte per cell while the costs use rolling rows, keeping complete
 * sūrah comparisons within a bounded amount of memory.
 */
function alignTokens(expected: ArabicToken[], heard: ArabicToken[]): AlignmentStep[] {
  const rows = expected.length + 1
  const columns = heard.length + 1
  const cells = rows * columns

  if (cells > MAX_ALIGNMENT_CELLS) {
    throw new Error('The selected passage is too large for one comparison. Choose a smaller range.')
  }

  const operations = new Uint8Array(cells)
  let previous = new Uint32Array(columns)
  let current = new Uint32Array(columns)

  for (let column = 1; column < columns; column += 1) {
    previous[column] = column
    operations[column] = 2
  }

  for (let row = 1; row < rows; row += 1) {
    current[0] = row
    operations[row * columns] = 1

    for (let column = 1; column < columns; column += 1) {
      const matches = tokensMatch(expected[row - 1], heard[column - 1])
      const diagonalCost = previous[column - 1] + (matches ? 0 : 1)
      const omissionCost = previous[column] + 1
      const insertionCost = current[column - 1] + 1
      const index = row * columns + column

      if (diagonalCost <= omissionCost && diagonalCost <= insertionCost) {
        current[column] = diagonalCost
        operations[index] = 0
      } else if (omissionCost <= insertionCost) {
        current[column] = omissionCost
        operations[index] = 1
      } else {
        current[column] = insertionCost
        operations[index] = 2
      }
    }

    const swap = previous
    previous = current
    current = swap
  }

  const reversed: AlignmentStep[] = []
  let row = expected.length
  let column = heard.length

  while (row > 0 || column > 0) {
    const operation = operations[row * columns + column]

    if (row > 0 && column > 0 && operation === 0) {
      const expectedToken = expected[row - 1]
      const heardToken = heard[column - 1]
      const matches = tokensMatch(expectedToken, heardToken)
      reversed.push({
        type: matches ? 'matched' : 'substituted',
        expected: expectedToken,
        heard: heardToken,
        ayahNumber: expectedToken.ayahNumber,
      })
      row -= 1
      column -= 1
      continue
    }

    if (row > 0 && (column === 0 || operation === 1)) {
      const expectedToken = expected[row - 1]
      reversed.push({
        type: 'omitted',
        expected: expectedToken,
        heard: null,
        ayahNumber: expectedToken.ayahNumber,
      })
      row -= 1
      continue
    }

    const heardToken = heard[column - 1]
    const neighbouringAyah = expected[row]?.ayahNumber ?? expected[row - 1]?.ayahNumber ?? null
    reversed.push({
      type: 'inserted',
      expected: null,
      heard: heardToken,
      ayahNumber: neighbouringAyah,
    })
    column -= 1
  }

  return reversed.reverse()
}

export function compareArabicWords(
  correctText: string,
  recitedText: string,
  passages: PassageInput[] = [],
): ComparedWords {
  const expected = getExpectedTokens(correctText, passages)
  const heard = tokeniseArabic(recitedText)

  if (expected.length === 0) {
    throw new Error('The selected Qur’an passage does not contain comparable Arabic words.')
  }
  if (heard.length === 0) {
    throw new Error('No Arabic words were detected in the recording. Try again in a quieter place.')
  }

  const alignment = alignTokens(expected, heard)
  const correctWords: string[] = []
  const wrongWords: string[] = []
  const skippedWords: string[] = []
  const mismatches: WordMismatch[] = []
  const wordResults: ExpectedWordResult[] = []
  const affectedAyat = new Set<number>()
  const perAyah = new Map<number, { matched: number; total: number; mismatches: number }>()
  const insertedByAyah = new Map<number, number>()
  let mismatchCount = 0

  for (const step of alignment) {
    if (step.expected?.ayahNumber !== null && step.expected?.ayahNumber !== undefined) {
      const counts = perAyah.get(step.expected.ayahNumber) ?? {
        matched: 0,
        total: 0,
        mismatches: 0,
      }
      counts.total += 1
      if (step.type === 'matched') counts.matched += 1
      else counts.mismatches += 1
      perAyah.set(step.expected.ayahNumber, counts)
    } else if (step.type === 'inserted' && step.ayahNumber !== null) {
      insertedByAyah.set(step.ayahNumber, (insertedByAyah.get(step.ayahNumber) ?? 0) + 1)
    }

    if (step.type === 'matched' && step.expected) {
      correctWords.push(step.expected.display)
      wordResults.push({
        word: step.expected.display,
        normalised: step.expected.normalised,
        correct: true,
        type: 'matched',
        heard: step.heard?.display ?? null,
        ayahNumber: step.expected.ayahNumber,
      })
      continue
    }

    mismatchCount += 1
    if (step.ayahNumber !== null) affectedAyat.add(step.ayahNumber)

    if (step.expected) {
      if (wrongWords.length < MAX_REPORTED_WORDS) wrongWords.push(step.expected.display)
      if (step.type === 'omitted' && skippedWords.length < MAX_REPORTED_WORDS) {
        skippedWords.push(step.expected.display)
      }
      wordResults.push({
        word: step.expected.display,
        normalised: step.expected.normalised,
        correct: false,
        type: step.type === 'omitted' ? 'omitted' : 'substituted',
        heard: step.heard?.display ?? null,
        ayahNumber: step.expected.ayahNumber,
      })
    } else if (step.heard && wrongWords.length < MAX_REPORTED_WORDS) {
      wrongWords.push(step.heard.display)
    }

    if (mismatches.length < MAX_REPORTED_MISMATCHES) {
      mismatches.push({
        type: step.type as MismatchType,
        expected: step.expected?.display ?? null,
        heard: step.heard?.display ?? null,
        ayahNumber: step.ayahNumber,
      })
    }
  }

  const passageResults = [...perAyah.entries()].map(([ayahNumber, counts]) => {
    const inserted = insertedByAyah.get(ayahNumber) ?? 0
    const mismatchTotal = counts.mismatches + inserted
    return {
      ayahNumber,
      accuracy: Math.round(
        (counts.matched / Math.max(counts.total + inserted, 1)) * 100,
      ),
      matchedWords: counts.matched,
      totalWords: counts.total,
      mismatchCount: mismatchTotal,
    }
  })

  return {
    accuracy: Math.round((correctWords.length / Math.max(expected.length, heard.length, 1)) * 100),
    correctWords,
    wrongWords,
    skippedWords,
    mismatches,
    mismatchCount,
    affectedAyat: [...affectedAyat].sort((a, b) => a - b),
    wordResults,
    passageResults,
  }
}
