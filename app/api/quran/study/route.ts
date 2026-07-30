import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { quranConfig } from '@/lib/quran/config'
import { callQuranStudyTool } from '@/lib/quran/quran-mcp-client'
import { enforceQuranRateLimit, quranRouteError } from '@/lib/quran/route'
import { QURAN_STUDY_TOOLS, quranStudyRequest } from '@/lib/quran/study'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-study-status', 30)
  if (limited) return limited
  return NextResponse.json({
    success: true,
    enabled: quranConfig.studyProvider === 'quran-mcp',
    provider: quranConfig.studyProvider,
    tools: Object.keys(QURAN_STUDY_TOOLS),
    approvalRequired:
      'Confirm Quran MCP production use and the rights for returned content before enabling this provider in a commercial deployment.',
  })
}

export async function POST(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-study', 15)
  if (limited) return limited

  if (quranConfig.studyProvider !== 'quran-mcp') {
    return NextResponse.json(
      {
        success: false,
        error:
          'Grounded morphology and concordance are disabled until production and content rights are approved.',
      },
      { status: 503 },
    )
  }

  try {
    const parsed = quranStudyRequest.safeParse(await request.json())
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'The Quran study request is invalid.',
          details: parsed.error.issues.map(issue => issue.message),
        },
        { status: 400 },
      )
    }

    return NextResponse.json({
      success: true,
      data: await callQuranStudyTool(parsed.data),
      source: {
        label: 'Quran MCP by Quran Foundation',
        url: 'https://mcp.quran.ai/',
      },
    })
  } catch (error) {
    return quranRouteError(error)
  }
}
