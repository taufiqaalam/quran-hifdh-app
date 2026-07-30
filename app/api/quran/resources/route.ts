import type { NextRequest } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import {
  enforceQuranRateLimit,
  quranResponse,
  quranRouteError,
} from '@/lib/quran/route'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-resources', 30)
  if (limited) return limited
  try {
    return quranResponse(await quranRepository.listResources())
  } catch (error) {
    return quranRouteError(error)
  }
}
