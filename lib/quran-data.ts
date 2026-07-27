/**
 * quran-data.ts — Complete Quran data source
 * 
 * Loads all 114 surahs and 6236 ayat from public/quran.json.
 * Fetched once and cached in memory.
 */

export interface Ayah {
  id: number
  surahId: number
  ayahNumber: number
  textAr: string
  textEn: string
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

let cachedData: { surahs: Surah[] } | null = null

export async function loadQuranData(): Promise<Surah[]> {
  if (cachedData) return cachedData.surahs

  const res = await fetch('/quran.json')
  const json = await res.json()
  const rawSurahs = json.data?.surahs || json

  const surahs: Surah[] = rawSurahs.map((s: any) => ({
    id: s.number || s.index || s.number,
    nameAr: s.name || s.titleAr || '',
    nameEn: s.englishName || s.title || '',
    nameTrans: s.englishNameTranslation || '',
    revelationType: s.revelationType === 'Meccan' ? 'Meccan' : 'Medinan',
    ayahCount: s.numberOfAyahs || s.ayahCount || s.count || s.ayahs?.length || 0,
    pageStart: s.page || s.pages?.[0] || 1,
    pageEnd: s.page || s.pages?.[1] || 1,
    ayat: (s.ayahs || []).map((a: any, i: number) => ({
      id: a.number || i + 1,
      surahId: s.number || s.index || s.number,
      ayahNumber: a.numberInSurah || a.index || i + 1,
      textAr: a.text || '',
      textEn: a.textEn || a.translation || '',
      juz: a.juz || 1,
      page: a.page || s.page || 1,
    })),
  }))

  cachedData = { surahs }
  return surahs
}

export async function getAllSurahs(): Promise<SurahMeta[]> {
  const surahs = await loadQuranData()
  return surahs.map(({ ayat, ...meta }) => meta)
}

export async function getSurah(id: number): Promise<Surah | null> {
  const surahs = await loadQuranData()
  return surahs.find(s => s.id === id) || null
}

export async function getAyah(surahId: number, ayahNumber: number): Promise<Ayah | null> {
  const surah = await getSurah(surahId)
  if (!surah) return null
  return surah.ayat.find(a => a.ayahNumber === ayahNumber) || null
}
