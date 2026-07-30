import type { NextRequest } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import {
  enforceQuranRateLimit,
  quranResponse,
  quranRouteError,
} from '@/lib/quran/route'
import { integerList, integerParam } from '@/lib/quran/validation'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-search', 45)
  if (limited) return limited
  try {
    const params = request.nextUrl.searchParams
    const query = (params.get('q') ?? '').trim()
    if (query.length < 2 || query.length > 160) {
      throw new Error('Search query must contain 2 to 160 characters.')
    }
    const page = integerParam(params.get('page'), 'page', 1, 1_000) ?? 1
    const size = integerParam(params.get('size'), 'size', 1, 50) ?? 20
    const translationIds = integerList(params.get('translations'))
    return quranResponse(
      await quranRepository.search(query, page, size, translationIds),
    )
  } catch (error) {
    return quranRouteError(error)
  }
}
