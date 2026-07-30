import { NextResponse, type NextRequest } from 'next/server'
import { publicQuranError } from './errors'
import { checkQuranRateLimit } from './rate-limit'

export function enforceQuranRateLimit(
  request: NextRequest,
  bucket: string,
  limit?: number,
): NextResponse | null {
  const rateLimit = checkQuranRateLimit(request, bucket, limit)
  if (rateLimit.allowed) return null
  return NextResponse.json(
    {
      success: false,
      error: 'Too many requests. Please wait a moment and try again.',
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(rateLimit.retryAfterSeconds),
        'X-RateLimit-Remaining': '0',
      },
    },
  )
}

export function quranRouteError(error: unknown): NextResponse {
  if (error instanceof Error && /must|format|required/.test(error.message)) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 400 },
    )
  }
  const publicError = publicQuranError(error)
  return NextResponse.json(
    { success: false, error: publicError.message },
    { status: publicError.status },
  )
}

export function quranResponse<T>(result: {
  data: T
  source: unknown
  warnings: string[]
}): NextResponse {
  return NextResponse.json({
    success: true,
    ...result,
  })
}
