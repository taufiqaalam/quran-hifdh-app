/**
 * Complete Quran data source.
 *
 * Arabic fallback: Al Quran Cloud `quran-uthmani`
 * Display script: Quran.Foundation `text_indopak`
 * Transliteration: Al Quran Cloud `en.transliteration`
 * English meaning: Al Quran Cloud `en.sahih` (Saheeh International)
 *
 * The generated files are aligned and validated by
 * scripts/enrich-quran-data.mjs. Quranic Arabic is never generated or
 * modified by the application.
 */

import metadataPayload from '@/public/quran/meta.json'
import { stripLeadingBasmala } from '@/lib/recitation/compare'
import type { QuranChapter, QuranVerse } from '@/lib/quran/types'

export interface Ayah {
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

export interface SurahMeta {
  id: number
  nameAr: string
  nameEn: string
  nameTrans: string
  revelationType: 'Meccan' | 'Medinan'
  ayahCount: number
  pageStart: number
  pageEnd: number
}

export interface Surah extends SurahMeta {
  ayat: Ayah[]
}

export const QURAN_SOURCES = {
  provider: 'Quran Foundation / Quran.com',
  providerUrl: 'https://api-docs.quran.foundation/',
  arabicEdition: 'QPC Hafs, Uthmani and Indo-Pak',
  arabicField: 'text_qpc_hafs, text_uthmani and text_indopak',
  fallbackArabicProvider: 'Al Quran Cloud',
  fallbackArabicEdition: 'quran-uthmani',
  transliterationEdition: 'en.transliteration',
  translationEdition: 'en.sahih',
  translationName: 'Saheeh International',
} as const

/**
 * Al Quran Cloud includes the Bismillah at the start of the first ayah of most
 * surahs, while the Indo-Pak verse text and chapter-recitation timings treat it
 * separately. Keep the source text intact, but remove that hidden prefix for
 * comparison everywhere except Al-Fatihah, where it is Ayah 1.
 */
export function getComparisonText(ayah: Ayah): string {
  if (ayah.surahId === 1 || ayah.ayahNumber !== 1) return ayah.textAr.trim()
  return stripLeadingBasmala(ayah.textAr)
}

const cachedSurahs = new Map<number, Surah>()
let cachedMetadata: SurahMeta[] | null = null

export async function getAllSurahs(): Promise<SurahMeta[]> {
  if (cachedMetadata) return cachedMetadata
  try {
    const response = await fetch('/api/quran/chapters')
    if (!response.ok) throw new Error('Online chapter metadata is unavailable.')
    const payload = await response.json() as {
      success?: boolean
      data?: QuranChapter[]
    }
    if (!payload.success || !Array.isArray(payload.data) || payload.data.length !== 114) {
      throw new Error('Online chapter metadata is incomplete.')
    }
    cachedMetadata = payload.data.map(chapter => ({
      id: chapter.id,
      nameAr: chapter.nameArabic,
      nameEn: chapter.nameSimple,
      nameTrans: chapter.nameTranslated,
      revelationType: chapter.revelationPlace === 'madinah' ? 'Medinan' : 'Meccan',
      ayahCount: chapter.versesCount,
      pageStart: chapter.pageStart,
      pageEnd: chapter.pageEnd,
    }))
    return cachedMetadata
  } catch {
    cachedMetadata = metadataPayload.surahs as SurahMeta[]
    return cachedMetadata
  }
}

export async function getSurah(id: number): Promise<Surah | null> {
  if (!Number.isInteger(id) || id < 1 || id > 114) return null

  const cached = cachedSurahs.get(id)
  if (cached) return cached

  try {
    const [metadata, response, localFallback] = await Promise.all([
      getAllSurahs(),
      fetch(`/api/quran/verses?chapter=${id}&translations=131&words=true`),
      fetch(`/quran/surahs/${id}.json`)
        .then(async result => (result.ok ? (await result.json()) as Surah : null))
        .catch(() => null),
    ])
    if (!response.ok) throw new Error(`Online Surah ${id} is unavailable.`)
    const payload = await response.json() as {
      success?: boolean
      data?: QuranVerse[]
    }
    const meta = metadata.find(chapter => chapter.id === id)
    if (!payload.success || !meta || !Array.isArray(payload.data)) {
      throw new Error(`Online Surah ${id} is incomplete.`)
    }
    const localAyat = new Map(
      (localFallback?.ayat ?? []).map(ayah => [ayah.ayahNumber, ayah]),
    )
    const surah: Surah = {
      ...meta,
      ayat: payload.data.map(verse => {
        const fallback = localAyat.get(verse.verseNumber)
        return {
          id: verse.id,
          surahId: verse.chapterId,
          ayahNumber: verse.verseNumber,
          textAr:
            verse.textUthmani || verse.textQpcHafs || fallback?.textAr || '',
          textIndopak:
            verse.textIndopak ||
            fallback?.textIndopak ||
            verse.textQpcHafs ||
            verse.textUthmani,
          textEn: verse.translations[0]?.text || fallback?.textEn || '',
          textTransliteration:
            verse.transliteration || fallback?.textTransliteration || '',
          juz: verse.juzNumber || fallback?.juz || 0,
          page: verse.pageNumber || fallback?.page || 0,
        }
      }),
    }
    if (surah.ayat.length !== meta.ayahCount) {
      throw new Error(`Online Surah ${id} has an unexpected ayah count.`)
    }
    cachedSurahs.set(id, surah)
    return surah
  } catch {
    const response = await fetch(`/quran/surahs/${id}.json`)
    if (response.status === 404) return null
    if (!response.ok) {
      throw new Error(`Unable to load Surah ${id} (${response.status})`)
    }
    const surah = await response.json() as Surah
    cachedSurahs.set(id, surah)
    return surah
  }
}

export async function getAyah(
  surahId: number,
  ayahNumber: number,
): Promise<Ayah | null> {
  const surah = await getSurah(surahId)
  if (!surah) return null
  return surah.ayat.find(ayah => ayah.ayahNumber === ayahNumber) ?? null
}

export async function loadQuranData(): Promise<Surah[]> {
  const metadata = await getAllSurahs()
  const surahs = await Promise.all(metadata.map(surah => getSurah(surah.id)))
  return surahs.filter((surah): surah is Surah => surah !== null)
}
