import type { NextRequest } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import {
  enforceQuranRateLimit,
  quranResponse,
  quranRouteError,
} from '@/lib/quran/route'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-chapters')
  if (limited) return limited
  try {
    return quranResponse(await quranRepository.listChapters())
  } catch (error) {
    return quranRouteError(error)
  }
}
