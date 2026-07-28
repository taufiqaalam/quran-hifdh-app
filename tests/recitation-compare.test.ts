import assert from 'node:assert/strict'
import test from 'node:test'
import {
  compareArabicWords,
  normaliseArabicVariants,
  normaliseArabicWord,
  stripLeadingBasmala,
} from '../lib/recitation/compare.ts'

test('normalises Quranic marks without changing the word sequence', () => {
  assert.equal(normaliseArabicWord('ٱلۡكِتَٰبُ'), 'الكتب')
  assert.deepEqual(normaliseArabicVariants('ٱلۡكِتَٰبُ'), ['الكتب', 'الكتاب'])
  assert.equal(normaliseArabicWord('هُدًى'), 'هدي')
})

test('removes the dataset Bismillah prefix without removing the first ayah', () => {
  assert.equal(
    stripLeadingBasmala(
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ الٓمٓ',
    ),
    'الٓمٓ',
  )
  assert.equal(
    stripLeadingBasmala(
      'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ عَمَّ يَتَسَآءَلُونَ',
    ),
    'عَمَّ يَتَسَآءَلُونَ',
  )
})

test('returns 100 percent when every word matches', () => {
  const result = compareArabicWords(
    'ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ فِيهِ',
    'ذلك الكتاب لا ريب فيه',
    [{ ayahNumber: 2, text: 'ذَٰلِكَ ٱلْكِتَٰبُ لَا رَيْبَ فِيهِ' }],
  )

  assert.equal(result.accuracy, 100)
  assert.equal(result.mismatchCount, 0)
  assert.equal(result.wordResults.every(word => word.correct), true)
})

test('reports one substituted word without shifting later matches', () => {
  const result = compareArabicWords(
    'ذلك الكتاب لا ريب فيه هدى للمتقين',
    'ذلك القلم لا ريب فيه هدى للمتقين',
    [{ ayahNumber: 2, text: 'ذلك الكتاب لا ريب فيه هدى للمتقين' }],
  )

  assert.equal(result.accuracy, 86)
  assert.equal(result.mismatchCount, 1)
  assert.deepEqual(result.mismatches[0], {
    type: 'substituted',
    expected: 'الكتاب',
    heard: 'القلم',
    ayahNumber: 2,
  })
  assert.equal(result.correctWords.includes('للمتقين'), true)
})

test('handles repeated words without cascading false errors', () => {
  const result = compareArabicWords(
    'قالوا يا موسى قالوا آمنا',
    'قالوا يا عيسى قالوا آمنا',
    [{ ayahNumber: 1, text: 'قالوا يا موسى قالوا آمنا' }],
  )

  assert.equal(result.mismatchCount, 1)
  assert.equal(result.mismatches[0].type, 'substituted')
  assert.equal(result.correctWords.length, 4)
})

test('distinguishes an omitted word from an inserted word', () => {
  const omitted = compareArabicWords(
    'بسم الله الرحمن الرحيم',
    'بسم الله الرحيم',
    [{ ayahNumber: 1, text: 'بسم الله الرحمن الرحيم' }],
  )
  const inserted = compareArabicWords(
    'بسم الله الرحمن الرحيم',
    'بسم الله هو الرحمن الرحيم',
    [{ ayahNumber: 1, text: 'بسم الله الرحمن الرحيم' }],
  )

  assert.equal(omitted.mismatches[0].type, 'omitted')
  assert.equal(omitted.mismatches[0].expected, 'الرحمن')
  assert.equal(inserted.mismatches[0].type, 'inserted')
  assert.equal(inserted.mismatches[0].heard, 'هو')
})

test('attributes range errors to the correct ayah', () => {
  const passages = [
    { ayahNumber: 1, text: 'الحمد لله رب العالمين' },
    { ayahNumber: 2, text: 'الرحمن الرحيم' },
  ]
  const result = compareArabicWords(
    passages.map(passage => passage.text).join(' '),
    'الحمد لله رب العالمين الرحمن الكريم',
    passages,
  )

  assert.deepEqual(result.affectedAyat, [2])
  assert.equal(result.passageResults.find(item => item.ayahNumber === 1)?.accuracy, 100)
  assert.equal(result.passageResults.find(item => item.ayahNumber === 2)?.accuracy, 50)
})

test('rejects a transcript with no Arabic words', () => {
  assert.throws(
    () => compareArabicWords('الحمد لله', 'hello world'),
    /No Arabic words were detected/,
  )
})
