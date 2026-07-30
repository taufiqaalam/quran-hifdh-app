import type {
  QuranChapter,
  QuranContentResult,
  QuranMushafPage,
  QuranResource,
  QuranResources,
  QuranSearchResponse,
  QuranVerse,
  QuranVerseQuery,
} from './types.ts'

export interface QuranContentProvider {
  readonly id: 'quran-foundation' | 'local'
  isConfigured(): boolean
  listChapters(): Promise<QuranContentResult<QuranChapter[]>>
  getVerses(query: QuranVerseQuery): Promise<QuranContentResult<QuranVerse[]>>
  getMushafPage(page: number, mushaf: number): Promise<QuranContentResult<QuranMushafPage>>
  listResources(): Promise<QuranContentResult<QuranResources>>
  search(
    query: string,
    page: number,
    size: number,
    translationIds: number[],
  ): Promise<QuranContentResult<QuranSearchResponse>>
  getChapterRecitation(
    reciterId: number,
    chapterId: number,
  ): Promise<QuranContentResult<unknown>>
}

export function emptyResources(): QuranResources {
  return {
    translations: [],
    tafsirs: [],
    recitations: [],
  }
}

export function asResource(value: unknown): QuranResource | null {
  if (!value || typeof value !== 'object') return null
  const record = value as Record<string, unknown>
  const id = Number(record.id)
  const name = String(record.name ?? record.translated_name ?? '')
  if (!Number.isInteger(id) || !name) return null
  return {
    id,
    name,
    authorName: String(record.author_name ?? record.authorName ?? ''),
    languageName: String(record.language_name ?? record.languageName ?? ''),
    slug: String(record.slug ?? ''),
  }
}
