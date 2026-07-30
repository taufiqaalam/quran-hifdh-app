export type QuranProviderId = 'quran-foundation' | 'local'

export interface QuranSource {
  provider: QuranProviderId
  label: string
  url: string
  degraded: boolean
  fetchedAt: string
}

export interface QuranChapter {
  id: number
  nameArabic: string
  nameSimple: string
  nameTranslated: string
  revelationPlace: 'makkah' | 'madinah' | 'unknown'
  versesCount: number
  pageStart: number
  pageEnd: number
}

export interface QuranWord {
  id: number
  position: number
  location: string
  verseKey: string
  textUthmani: string
  textUthmaniSimple: string
  textQpcHafs: string
  textIndopak: string
  textImlaei: string
  textTajweed: string
  qcfCode: string
  charType: string
  transliteration: string
  translation: string
  audioUrl: string | null
  pageNumber: number
  lineNumber: number | null
}

export interface QuranTranslation {
  resourceId: number
  resourceName: string
  languageName: string
  text: string
}

export interface QuranTafsir {
  resourceId: number
  resourceName: string
  languageName: string
  text: string
}

export interface QuranVerse {
  id: number
  verseKey: string
  chapterId: number
  verseNumber: number
  juzNumber: number
  hizbNumber: number
  rubElHizbNumber: number
  pageNumber: number
  rukuNumber: number | null
  manzilNumber: number | null
  textUthmani: string
  textUthmaniSimple: string
  textQpcHafs: string
  textIndopak: string
  textImlaei: string
  textTajweed: string
  transliteration: string
  words: QuranWord[]
  translations: QuranTranslation[]
  tafsirs: QuranTafsir[]
}

export interface QuranVerseQuery {
  chapter?: number
  page?: number
  juz?: number
  hizb?: number
  rubElHizb?: number
  verseKey?: string
  translationIds?: number[]
  tafsirIds?: number[]
  includeWords?: boolean
  mushaf?: number
}

export interface QuranContentResult<T> {
  data: T
  source: QuranSource
  warnings: string[]
}

export interface QuranResource {
  id: number
  name: string
  authorName: string
  languageName: string
  slug: string
}

export interface QuranResources {
  translations: QuranResource[]
  tafsirs: QuranResource[]
  recitations: QuranResource[]
}

export interface QuranSearchResult {
  verseKey: string
  text: string
  highlighted: string
  translation: string
  chapterName: string
}

export interface QuranSearchResponse {
  query: string
  results: QuranSearchResult[]
  total: number
  page: number
  size: number
}

export interface QuranMushafLine {
  pageNumber: number
  lineNumber: number
  words: QuranWord[]
}

export interface QuranMushafPage {
  pageNumber: number
  mushaf: number
  lines: QuranMushafLine[]
  verses: QuranVerse[]
}
