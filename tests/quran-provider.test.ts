import assert from 'node:assert/strict'
import test from 'node:test'
import { localQuranProvider } from '../lib/quran/local-provider.ts'
import { legacyContentApiUrl } from '../lib/quran/quran-foundation-url.ts'
import { integerList, integerParam, verseKey } from '../lib/quran/validation.ts'
import { quranStudyRequest } from '../lib/quran/study.ts'

test('local provider exposes every chapter and all 6,236 numbered ayat', async () => {
  const chapters = await localQuranProvider.listChapters()
  assert.equal(chapters.data.length, 114)

  const chapterResults = await Promise.all(
    chapters.data.map(chapter =>
      localQuranProvider.getVerses({ chapter: chapter.id }),
    ),
  )
  const total = chapterResults.reduce(
    (sum, chapter) => sum + chapter.data.length,
    0,
  )
  assert.equal(total, 6_236)

  chapterResults.forEach((result, chapterIndex) => {
    const chapter = chapters.data[chapterIndex]
    assert.equal(result.data.length, chapter.versesCount)
    result.data.forEach((verse, verseIndex) => {
      assert.equal(verse.chapterId, chapter.id)
      assert.equal(verse.verseNumber, verseIndex + 1)
      assert.equal(verse.verseKey, `${chapter.id}:${verseIndex + 1}`)
      assert.ok(verse.textUthmani.trim())
      assert.ok(verse.textIndopak.trim())
    })
  })
})

test('local provider supports page and juz fallback navigation', async () => {
  const page = await localQuranProvider.getVerses({ page: 604 })
  assert.ok(page.data.length > 0)
  assert.ok(page.data.every(verse => verse.pageNumber === 604))

  const juz = await localQuranProvider.getVerses({ juz: 30 })
  assert.ok(juz.data.length > 0)
  assert.ok(juz.data.every(verse => verse.juzNumber === 30))
})

test('local provider returns explicit degraded-mode warnings', async () => {
  const result = await localQuranProvider.getVerses({ chapter: 1 })
  assert.equal(result.source.provider, 'local')
  assert.equal(result.source.degraded, true)
  assert.ok(result.warnings.some(warning => warning.includes('fallback')))
})

test('local search returns traceable verse keys', async () => {
  const result = await localQuranProvider.search('Merciful', 1, 10, [])
  assert.ok(result.data.total > 0)
  assert.ok(result.data.results.every(item => /^\d+:\d+$/.test(item.verseKey)))
})

test('Quran route parameters reject invalid structural references', () => {
  assert.equal(integerParam('114', 'chapter', 1, 114), 114)
  assert.throws(() => integerParam('115', 'chapter', 1, 114))
  assert.equal(verseKey('2:255'), '2:255')
  assert.throws(() => verseKey('2-255'))
  assert.deepEqual(integerList('131,20,131,invalid'), [131, 20])
})

test('Quran MCP study requests are allow-listed and strictly validated', () => {
  assert.equal(
    quranStudyRequest.safeParse({
      tool: 'morphology',
      arguments: { ayah_key: '2:255', word_position: 2 },
    }).success,
    true,
  )
  assert.equal(
    quranStudyRequest.safeParse({
      tool: 'morphology',
      arguments: { ayah_key: '2:255', word: 'ٱللَّهُ' },
    }).success,
    false,
  )
  assert.equal(
    quranStudyRequest.safeParse({
      tool: 'fetch_quran',
      arguments: { ayahs: '2:255' },
    }).success,
    false,
  )
})

test('official Quran.com fallback preserves the Foundation content route and query', () => {
  const query = new URLSearchParams({
    words: 'true',
    fields: 'text_uthmani,text_uthmani_tajweed',
    mushaf: '19',
  })
  const fallback = legacyContentApiUrl(
    '/content/api/v4/verses/by_chapter/8',
    query,
  )

  assert.equal(
    fallback?.toString(),
    'https://api.quran.com/api/v4/verses/by_chapter/8?words=true&fields=text_uthmani%2Ctext_uthmani_tajweed&mushaf=19',
  )
  assert.equal(legacyContentApiUrl('/search/api/v1/search', query), null)
})
