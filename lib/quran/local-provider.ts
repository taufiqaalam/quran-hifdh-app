import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { QuranContentProvider } from './provider.ts'
import { emptyResources } from './provider.ts'
import type {
  QuranChapter,
  QuranContentResult,
  QuranMushafPage,
  QuranSearchResponse,
  QuranVerse,
  QuranVerseQuery,
} from './types.ts'

interface LocalAyah {
  id: number
  surahId: number
  ayahNumber: number
  textAr: string
  textIndopak: string
  textEn: string
  textTransliteration: string
  juz: number
  page: number
}

interface LocalSurah {
  id: number
  nameAr: string
  nameEn: string
  nameTrans: string
  revelationType: 'Meccan' | 'Medinan'
  ayahCount: number
  pageStart: number
  pageEnd: number
  ayat: LocalAyah[]
}

interface LocalMeta {
  surahs: Array<Omit<LocalSurah, 'ayat'>>
}

const quranDirectory = path.join(process.cwd(), 'public', 'quran')
let metadataPromise: Promise<LocalMeta> | null = null
const surahPromises = new Map<number, Promise<LocalSurah>>()

async function readJson<T>(filePath: string): Promise<T> {
  return JSON.parse(await readFile(filePath, 'utf8')) as T
}

function source(degraded = true) {
  return {
    provider: 'local' as const,
    label: 'AyahNest integrity-checked local Qur’an fallback',
    url: '/sources',
    degraded,
    fetchedAt: new Date().toISOString(),
  }
}

async function getMetadata(): Promise<LocalMeta> {
  metadataPromise ??= readJson<LocalMeta>(path.join(quranDirectory, 'meta.json'))
  return metadataPromise
}

async function getSurah(id: number): Promise<LocalSurah> {
  let promise = surahPromises.get(id)
  if (!promise) {
    promise = readJson<LocalSurah>(
      path.join(quranDirectory, 'surahs', `${id}.json`),
    )
    surahPromises.set(id, promise)
  }
  return promise
}

function localVerse(ayah: LocalAyah): QuranVerse {
  return {
    id: ayah.id,
    verseKey: `${ayah.surahId}:${ayah.ayahNumber}`,
    chapterId: ayah.surahId,
    verseNumber: ayah.ayahNumber,
    juzNumber: ayah.juz,
    hizbNumber: 0,
    rubElHizbNumber: 0,
    pageNumber: ayah.page,
    rukuNumber: null,
    manzilNumber: null,
    textUthmani: ayah.textAr,
    textUthmaniSimple: ayah.textAr,
    textQpcHafs: ayah.textAr,
    textIndopak: ayah.textIndopak,
    textImlaei: ayah.textAr,
    textTajweed: '',
    transliteration: ayah.textTransliteration,
    words: [],
    translations: [
      {
        resourceId: 0,
        resourceName: 'Saheeh International (local fallback)',
        languageName: 'English',
        text: ayah.textEn,
      },
    ],
    tafsirs: [],
  }
}

async function allLocalVerses(): Promise<QuranVerse[]> {
  const metadata = await getMetadata()
  const surahs = await Promise.all(metadata.surahs.map(item => getSurah(item.id)))
  return surahs.flatMap(surah => surah.ayat.map(localVerse))
}

export const localQuranProvider: QuranContentProvider = {
  id: 'local',
  isConfigured: () => true,

  async listChapters(): Promise<QuranContentResult<QuranChapter[]>> {
    const metadata = await getMetadata()
    return {
      data: metadata.surahs.map(chapter => ({
        id: chapter.id,
        nameArabic: chapter.nameAr,
        nameSimple: chapter.nameEn,
        nameTranslated: chapter.nameTrans,
        revelationPlace:
          chapter.revelationType === 'Meccan' ? 'makkah' : 'madinah',
        versesCount: chapter.ayahCount,
        pageStart: chapter.pageStart,
        pageEnd: chapter.pageEnd,
      })),
      source: source(),
      warnings: [],
    }
  },

  async getVerses(query: QuranVerseQuery) {
    let verses: QuranVerse[]
    if (query.chapter) {
      const surah = await getSurah(query.chapter)
      verses = surah.ayat.map(localVerse)
    } else {
      verses = await allLocalVerses()
    }

    if (query.verseKey) {
      verses = verses.filter(verse => verse.verseKey === query.verseKey)
    }
    if (query.page) {
      verses = verses.filter(verse => verse.pageNumber === query.page)
    }
    if (query.juz) {
      verses = verses.filter(verse => verse.juzNumber === query.juz)
    }
    if (query.hizb || query.rubElHizb) {
      verses = []
    }

    const warnings = [
      'Using the integrity-checked local fallback. Word metadata, Tajweed rendering, tafsir, and detailed structural navigation require Quran Foundation.',
    ]
    return { data: verses, source: source(true), warnings }
  },

  async getMushafPage(page: number, mushaf: number) {
    const verses = (await this.getVerses({ page })).data
    const data: QuranMushafPage = {
      pageNumber: page,
      mushaf,
      lines: [],
      verses,
    }
    return {
      data,
      source: source(true),
      warnings: [
        'Exact Mushaf line layout is unavailable in local fallback mode.',
      ],
    }
  },

  async listResources() {
    return {
      data: emptyResources(),
      source: source(true),
      warnings: ['Online translation, tafsir, and recitation catalogues are unavailable.'],
    }
  },

  async search(query, page, size) {
    const normalized = query.trim().toLocaleLowerCase()
    const chapters = (await this.listChapters()).data
    const allVerses = await allLocalVerses()
    const matching = allVerses.filter(verse => {
      const chapter = chapters[verse.chapterId - 1]
      const translation = verse.translations[0]?.text ?? ''
      return (
        verse.textUthmani.includes(query) ||
        translation.toLocaleLowerCase().includes(normalized) ||
        chapter?.nameSimple.toLocaleLowerCase().includes(normalized) ||
        chapter?.nameTranslated.toLocaleLowerCase().includes(normalized)
      )
    })
    const start = (page - 1) * size
    const data: QuranSearchResponse = {
      query,
      total: matching.length,
      page,
      size,
      results: matching.slice(start, start + size).map(verse => ({
        verseKey: verse.verseKey,
        text: verse.textUthmani,
        highlighted: '',
        translation: verse.translations[0]?.text ?? '',
        chapterName: chapters[verse.chapterId - 1]?.nameSimple ?? '',
      })),
    }
    return {
      data,
      source: source(true),
      warnings: ['Using basic local text search rather than Quran Foundation Search.'],
    }
  },

  async getChapterRecitation() {
    return {
      data: null,
      source: source(true),
      warnings: ['Official recitation timing requires Quran Foundation.'],
    }
  },
}
