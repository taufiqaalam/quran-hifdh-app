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
  provider: 'Quran.Foundation',
  providerUrl: 'https://api-docs.quran.com/docs/tutorials/fonts/font-rendering/',
  arabicEdition: 'Indo-Pak Nastaleeq',
  arabicField: 'text_indopak',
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

export async function getAllSurahs(): Promise<SurahMeta[]> {
  return metadataPayload.surahs as SurahMeta[]
}

export async function getSurah(id: number): Promise<Surah | null> {
  if (!Number.isInteger(id) || id < 1 || id > 114) return null

  const cached = cachedSurahs.get(id)
  if (cached) return cached

  const response = await fetch(`/quran/surahs/${id}.json`)
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Unable to load Surah ${id} (${response.status})`)
  }

  const surah = await response.json() as Surah
  cachedSurahs.set(id, surah)
  return surah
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
