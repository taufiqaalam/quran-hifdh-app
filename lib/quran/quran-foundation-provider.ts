import { isQuranFoundationConfigured } from './config'
import type { QuranContentProvider } from './provider'
import { asResource, emptyResources } from './provider'
import { qfJson } from './quran-foundation-client'
import type {
  QuranChapter,
  QuranContentResult,
  QuranMushafLine,
  QuranMushafPage,
  QuranResource,
  QuranResources,
  QuranSearchResponse,
  QuranTranslation,
  QuranTafsir,
  QuranVerse,
  QuranVerseQuery,
  QuranWord,
} from './types'

type JsonRecord = Record<string, unknown>

function record(value: unknown): JsonRecord {
  return value && typeof value === 'object' ? (value as JsonRecord) : {}
}

function numberValue(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function plainText(value: unknown): string {
  return stringValue(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()
}

function source() {
  return {
    provider: 'quran-foundation' as const,
    label: 'Quran Foundation / Quran.com',
    url: 'https://quran.foundation',
    degraded: false,
    fetchedAt: new Date().toISOString(),
  }
}

function translationFrom(value: unknown): QuranTranslation {
  const item = record(value)
  return {
    resourceId: numberValue(item.resource_id),
    resourceName: stringValue(item.resource_name),
    languageName: stringValue(item.language_name),
    text: plainText(item.text),
  }
}

function tafsirFrom(value: unknown): QuranTafsir {
  const item = record(value)
  return {
    resourceId: numberValue(item.resource_id),
    resourceName: stringValue(item.resource_name),
    languageName: stringValue(item.language_name),
    text: plainText(item.text),
  }
}

function wordFrom(value: unknown): QuranWord {
  const item = record(value)
  const translation = record(item.translation)
  const transliteration = record(item.transliteration)
  const audioUrl = stringValue(item.audio_url)
  return {
    id: numberValue(item.id),
    position: numberValue(item.position),
    location: stringValue(item.location),
    verseKey: stringValue(item.verse_key),
    textUthmani: stringValue(item.text_uthmani),
    textUthmaniSimple: stringValue(item.text_uthmani_simple),
    textQpcHafs: stringValue(item.text_qpc_hafs),
    textIndopak: stringValue(item.text_indopak),
    textImlaei: stringValue(item.text_imlaei),
    textTajweed: stringValue(item.text_uthmani_tajweed),
    qcfCode: stringValue(item.code_v2),
    charType: stringValue(item.char_type_name),
    transliteration: stringValue(transliteration.text),
    translation: stringValue(translation.text),
    audioUrl: audioUrl
      ? new URL(audioUrl.replace(/^\/+/, ''), 'https://audio.qurancdn.com/').toString()
      : null,
    pageNumber: numberValue(item.page_number),
    lineNumber: item.line_number == null ? null : numberValue(item.line_number),
  }
}

function verseFrom(value: unknown): QuranVerse {
  const item = record(value)
  const verseKey = stringValue(item.verse_key)
  const chapterFromKey = numberValue(verseKey.split(':')[0])
  const words = Array.isArray(item.words) ? item.words.map(wordFrom) : []
  return {
    id: numberValue(item.id),
    verseKey,
    chapterId: numberValue(item.chapter_id, chapterFromKey),
    verseNumber: numberValue(item.verse_number),
    juzNumber: numberValue(item.juz_number),
    hizbNumber: numberValue(item.hizb_number),
    rubElHizbNumber: numberValue(item.rub_el_hizb_number),
    pageNumber: numberValue(item.page_number),
    rukuNumber: item.ruku_number == null ? null : numberValue(item.ruku_number),
    manzilNumber:
      item.manzil_number == null ? null : numberValue(item.manzil_number),
    textUthmani: stringValue(item.text_uthmani),
    textUthmaniSimple: stringValue(item.text_uthmani_simple),
    textQpcHafs: stringValue(item.text_qpc_hafs),
    textIndopak: stringValue(item.text_indopak),
    textImlaei: stringValue(item.text_imlaei),
    textTajweed: stringValue(item.text_uthmani_tajweed),
    transliteration: words.map(word => word.transliteration).filter(Boolean).join(' '),
    words,
    translations: Array.isArray(item.translations)
      ? item.translations.map(translationFrom)
      : [],
    tafsirs: Array.isArray(item.tafsirs) ? item.tafsirs.map(tafsirFrom) : [],
  }
}

function verseEndpoint(query: QuranVerseQuery): string {
  if (query.verseKey) {
    return `/content/api/v4/verses/by_key/${encodeURIComponent(query.verseKey)}`
  }
  if (query.chapter) return `/content/api/v4/verses/by_chapter/${query.chapter}`
  if (query.page) return `/content/api/v4/verses/by_page/${query.page}`
  if (query.juz) return `/content/api/v4/verses/by_juz/${query.juz}`
  if (query.hizb) return `/content/api/v4/verses/by_hizb/${query.hizb}`
  if (query.rubElHizb) return `/content/api/v4/verses/by_rub/${query.rubElHizb}`
  throw new Error('A supported Qur’an span is required.')
}

function verseQuery(query: QuranVerseQuery): URLSearchParams {
  const params = new URLSearchParams({
    language: 'en',
    words: query.includeWords === false ? 'false' : 'true',
    fields:
      'chapter_id,text_uthmani,text_uthmani_simple,text_qpc_hafs,text_indopak,text_imlaei,text_uthmani_tajweed,page_number,juz_number,hizb_number,rub_el_hizb_number,ruku_number,manzil_number',
    word_fields:
      'verse_id,chapter_id,verse_key,location,char_type_name,text_uthmani,text_uthmani_simple,text_qpc_hafs,text_indopak,text_imlaei,text_uthmani_tajweed,code_v2,page_number,line_number,audio_url',
    per_page: '300',
  })
  if (query.translationIds?.length) {
    params.set('translations', query.translationIds.join(','))
  }
  if (query.tafsirIds?.length) params.set('tafsirs', query.tafsirIds.join(','))
  if (query.mushaf) params.set('mushaf', String(query.mushaf))
  return params
}

function resourceList(value: unknown): QuranResource[] {
  return Array.isArray(value)
    ? value.map(asResource).filter((item): item is QuranResource => item !== null)
    : []
}

export const quranFoundationProvider: QuranContentProvider = {
  id: 'quran-foundation',
  isConfigured: isQuranFoundationConfigured,

  async listChapters(): Promise<QuranContentResult<QuranChapter[]>> {
    const payload = await qfJson<JsonRecord>(
      '/content/api/v4/chapters',
      new URLSearchParams({ language: 'en', per_page: '114' }),
    )
    const chapters = Array.isArray(payload.chapters) ? payload.chapters : []
    return {
      data: chapters.map(value => {
        const item = record(value)
        const translated = record(item.translated_name)
        const pages = Array.isArray(item.pages) ? item.pages : []
        return {
          id: numberValue(item.id),
          nameArabic: stringValue(item.name_arabic),
          nameSimple: stringValue(item.name_simple),
          nameTranslated: stringValue(translated.name),
          revelationPlace:
            item.revelation_place === 'makkah' || item.revelation_place === 'madinah'
              ? item.revelation_place
              : 'unknown',
          versesCount: numberValue(item.verses_count),
          pageStart: numberValue(pages[0]),
          pageEnd: numberValue(pages[1]),
        }
      }),
      source: source(),
      warnings: [],
    }
  },

  async getVerses(query) {
    const payload = await qfJson<JsonRecord>(
      verseEndpoint(query),
      verseQuery(query),
    )
    const values = Array.isArray(payload.verses)
      ? payload.verses
      : payload.verse
        ? [payload.verse]
        : []
    return {
      data: values.map(verseFrom),
      source: source(),
      warnings: [],
    }
  },

  async getMushafPage(page, mushaf) {
    const versesResult = await this.getVerses({
      page,
      mushaf,
      includeWords: true,
    })
    const lineMap = new Map<number, QuranWord[]>()
    for (const verse of versesResult.data) {
      for (const word of verse.words) {
        if (word.lineNumber == null) continue
        const words = lineMap.get(word.lineNumber) ?? []
        words.push(word)
        lineMap.set(word.lineNumber, words)
      }
    }
    const lines: QuranMushafLine[] = [...lineMap.entries()]
      .sort(([left], [right]) => left - right)
      .map(([lineNumber, words]) => ({ pageNumber: page, lineNumber, words }))
    const data: QuranMushafPage = {
      pageNumber: page,
      mushaf,
      lines,
      verses: versesResult.data,
    }
    return { data, source: source(), warnings: [] }
  },

  async listResources() {
    const [translations, tafsirs, recitations] = await Promise.all([
      qfJson<JsonRecord>('/content/api/v4/resources/translations'),
      qfJson<JsonRecord>('/content/api/v4/resources/tafsirs'),
      qfJson<JsonRecord>('/content/api/v4/resources/recitations'),
    ])
    const data: QuranResources = {
      ...emptyResources(),
      translations: resourceList(translations.translations),
      tafsirs: resourceList(tafsirs.tafsirs),
      recitations: resourceList(recitations.recitations),
    }
    return { data, source: source(), warnings: [] }
  },

  async search(query, page, size, translationIds) {
    const params = new URLSearchParams({
      mode: 'advanced',
      query,
      page: String(page),
      size: String(size),
    })
    if (translationIds.length) {
      params.set('translation_ids', translationIds.join(','))
    }
    const payload = await qfJson<JsonRecord>(
      '/search/api/v1/search',
      params,
      'search',
    )
    const resultContainer = record(payload.search)
    const values = Array.isArray(resultContainer.results)
      ? resultContainer.results
      : Array.isArray(payload.results)
        ? payload.results
        : []
    const data: QuranSearchResponse = {
      query,
      page,
      size,
      total: numberValue(resultContainer.total_results ?? payload.total),
      results: values.map(value => {
        const item = record(value)
        const translations = Array.isArray(item.translations)
          ? item.translations
          : []
        const firstTranslation = record(translations[0])
        return {
          verseKey: stringValue(item.verse_key),
          text: stringValue(item.text),
          highlighted: stringValue(item.highlighted),
          translation: plainText(firstTranslation.text),
          chapterName: stringValue(item.chapter_name),
        }
      }),
    }
    return { data, source: source(), warnings: [] }
  },

  async getChapterRecitation(reciterId, chapterId) {
    const payload = await qfJson<unknown>(
      `/content/api/v4/chapter_recitations/${reciterId}/${chapterId}`,
      new URLSearchParams({ segments: 'true' }),
    )
    return { data: payload, source: source(), warnings: [] }
  },
}
