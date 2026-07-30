import { quranConfig } from './config'
import { localQuranProvider } from './local-provider'
import type { QuranContentProvider } from './provider'
import { quranFoundationProvider } from './quran-foundation-provider'
import type {
  QuranChapter,
  QuranContentResult,
  QuranMushafPage,
  QuranResources,
  QuranSearchResponse,
  QuranVerse,
  QuranVerseQuery,
} from './types'

const providers = {
  'quran-foundation': quranFoundationProvider,
  local: localQuranProvider,
} satisfies Record<string, QuranContentProvider>

function primaryProvider(): QuranContentProvider {
  const candidate = providers[quranConfig.primaryProvider]
  return candidate.isConfigured() ? candidate : localQuranProvider
}

async function withFallback<T>(
  operation: (provider: QuranContentProvider) => Promise<QuranContentResult<T>>,
): Promise<QuranContentResult<T>> {
  const primary = primaryProvider()
  try {
    return await operation(primary)
  } catch (error) {
    console.warn(
      `[quran] ${primary.id} request failed; using verified local fallback.`,
      error instanceof Error ? error.message : 'Unknown provider error',
    )
    if (primary.id === localQuranProvider.id) throw new Error('Local Qur’an data failed.')
    const fallback = await operation(localQuranProvider)
    return {
      ...fallback,
      source: { ...fallback.source, degraded: true },
      warnings: [
        'Quran Foundation was unavailable; AyahNest switched to its verified local fallback.',
        ...fallback.warnings,
      ],
    }
  }
}

export const quranRepository = {
  async listChapters(): Promise<QuranContentResult<QuranChapter[]>> {
    const result = await withFallback(provider => provider.listChapters())
    if (
      result.data.length === 114 &&
      result.data.every((chapter, index) => chapter.id === index + 1)
    ) {
      return result
    }

    const fallback = await localQuranProvider.listChapters()
    return {
      ...fallback,
      warnings: [
        'The online chapter index was incomplete; AyahNest used its verified 114-surah index.',
        ...fallback.warnings,
      ],
    }
  },

  getVerses(query: QuranVerseQuery): Promise<QuranContentResult<QuranVerse[]>> {
    return withFallback(provider => provider.getVerses(query))
  },

  getMushafPage(
    page: number,
    mushaf: number,
  ): Promise<QuranContentResult<QuranMushafPage>> {
    return withFallback(provider => provider.getMushafPage(page, mushaf))
  },

  listResources(): Promise<QuranContentResult<QuranResources>> {
    return withFallback(provider => provider.listResources())
  },

  search(
    query: string,
    page: number,
    size: number,
    translationIds: number[],
  ): Promise<QuranContentResult<QuranSearchResponse>> {
    return withFallback(provider =>
      provider.search(query, page, size, translationIds),
    )
  },

  getChapterRecitation(reciterId: number, chapterId: number) {
    return withFallback(provider =>
      provider.getChapterRecitation(reciterId, chapterId),
    )
  },

  status() {
    return {
      primary: quranConfig.primaryProvider,
      active: primaryProvider().id,
      fallback: quranConfig.fallbackProvider,
      quranFoundationConfigured: quranFoundationProvider.isConfigured(),
      studyProvider: quranConfig.studyProvider,
      cacheTtlSeconds: quranConfig.cacheTtlSeconds,
    }
  },
}
