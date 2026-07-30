import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import { quranConfig } from '@/lib/quran/config'
import { enforceQuranRateLimit } from '@/lib/quran/route'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-status', 30)
  if (limited) return limited
  return NextResponse.json({
    success: true,
    ...quranRepository.status(),
    quranMcpOfficialHost:
      new URL(quranConfig.quranMcpUrl).hostname === 'mcp.quran.ai',
  })
}
