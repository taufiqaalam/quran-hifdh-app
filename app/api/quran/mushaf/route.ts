import type { NextRequest } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import {
  enforceQuranRateLimit,
  quranResponse,
  quranRouteError,
} from '@/lib/quran/route'
import { integerParam } from '@/lib/quran/validation'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-mushaf')
  if (limited) return limited
  try {
    const page =
      integerParam(request.nextUrl.searchParams.get('page'), 'page', 1, 610) ??
      1
    const mushaf =
      integerParam(
        request.nextUrl.searchParams.get('mushaf'),
        'mushaf',
        1,
        30,
      ) ?? 1
    return quranResponse(await quranRepository.getMushafPage(page, mushaf))
  } catch (error) {
    return quranRouteError(error)
  }
}
