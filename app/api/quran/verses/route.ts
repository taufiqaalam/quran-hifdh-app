import type { NextRequest } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import {
  enforceQuranRateLimit,
  quranResponse,
  quranRouteError,
} from '@/lib/quran/route'
import {
  integerList,
  integerParam,
  verseKey,
} from '@/lib/quran/validation'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-verses')
  if (limited) return limited
  try {
    const params = request.nextUrl.searchParams
    const query = {
      chapter: integerParam(params.get('chapter'), 'chapter', 1, 114),
      page: integerParam(params.get('page'), 'page', 1, 610),
      juz: integerParam(params.get('juz'), 'juz', 1, 30),
      hizb: integerParam(params.get('hizb'), 'hizb', 1, 60),
      rubElHizb: integerParam(params.get('rub'), 'rub', 1, 240),
      verseKey: verseKey(params.get('verseKey')),
      mushaf: integerParam(params.get('mushaf'), 'mushaf', 1, 30),
      translationIds: integerList(params.get('translations')),
      tafsirIds: integerList(params.get('tafsirs')),
      includeWords: params.get('words') !== 'false',
    }
    const spans = [
      query.chapter,
      query.page,
      query.juz,
      query.hizb,
      query.rubElHizb,
      query.verseKey,
    ].filter(value => value != null)
    if (spans.length !== 1) {
      throw new Error(
        'Exactly one of chapter, page, juz, hizb, rub, or verseKey is required.',
      )
    }
    return quranResponse(await quranRepository.getVerses(query))
  } catch (error) {
    return quranRouteError(error)
  }
}
