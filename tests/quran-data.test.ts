import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import test from 'node:test'
import {
  compareArabicWords,
  stripLeadingBasmala,
} from '../lib/recitation/compare.ts'

interface AyahRecord {
  surahId: number
  ayahNumber: number
  textAr: string
  textIndopak: string
  textEn: string
  textTransliteration: string
}

interface SurahRecord {
  id: number
  ayahCount: number
  ayat: AyahRecord[]
}

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await readFile(filePath, 'utf8')) as T
}

test('all 114 surah files are present, aligned, and complete', async () => {
  const metaPath = path.join(process.cwd(), 'public/quran/meta.json')
  const metadata = await readJson<{ surahs: Array<{ id: number; ayahCount: number }> }>(metaPath)

  assert.equal(metadata.surahs.length, 114)

  let totalAyat = 0
  for (const meta of metadata.surahs) {
    const surahPath = path.join(process.cwd(), `public/quran/surahs/${meta.id}.json`)
    const surah = await readJson<SurahRecord>(surahPath)

    assert.equal(surah.id, meta.id)
    assert.equal(surah.ayahCount, meta.ayahCount)
    assert.equal(surah.ayat.length, meta.ayahCount)

    if (meta.id !== 1 && meta.id !== 9) {
      const comparisonOpening = stripLeadingBasmala(surah.ayat[0].textAr)
      assert.ok(comparisonOpening, `Surah ${meta.id} lost its first ayah after Bismillah removal`)
      assert.equal(
        comparisonOpening.startsWith('بِسْمِ'),
        false,
        `Surah ${meta.id} still contains a hidden Bismillah`,
      )
    }

    for (let index = 0; index < surah.ayat.length; index += 1) {
      const ayah = surah.ayat[index]
      assert.equal(ayah.surahId, meta.id)
      assert.equal(ayah.ayahNumber, index + 1)
      assert.ok(ayah.textAr.trim(), `${meta.id}:${index + 1} has no comparison text`)
      assert.ok(ayah.textIndopak.trim(), `${meta.id}:${index + 1} has no Indo-Pak text`)
      assert.ok(ayah.textEn.trim(), `${meta.id}:${index + 1} has no English meaning`)
      assert.ok(
        ayah.textTransliteration.trim(),
        `${meta.id}:${index + 1} has no transliteration`,
      )
    }

    totalAyat += surah.ayat.length
  }

  assert.equal(totalAyat, 6236)
})

test('actual Al-Baqarah ayah 2 matches a plain Arabic transcript', async () => {
  const surah = await readJson<SurahRecord>(
    path.join(process.cwd(), 'public/quran/surahs/2.json'),
  )
  const ayah = surah.ayat[1]
  const result = compareArabicWords(
    ayah.textAr,
    'ذلك الكتاب لا ريب فيه هدى للمتقين',
    [{ ayahNumber: 2, text: ayah.textAr }],
  )

  assert.equal(result.accuracy, 100)
  assert.equal(result.mismatchCount, 0)
})

test('the longest surah can be compared as one complete selection', async () => {
  const surah = await readJson<SurahRecord>(
    path.join(process.cwd(), 'public/quran/surahs/2.json'),
  )
  const passages = surah.ayat.map(ayah => ({
    ayahNumber: ayah.ayahNumber,
    text: stripLeadingBasmala(ayah.textAr),
  }))
  const completeText = passages.map(passage => passage.text).join(' ')
  const result = compareArabicWords(completeText, completeText, passages)

  assert.equal(result.accuracy, 100)
  assert.equal(result.mismatchCount, 0)
  assert.equal(result.passageResults.length, 286)
})
