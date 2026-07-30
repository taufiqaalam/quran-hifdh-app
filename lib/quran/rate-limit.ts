import type { NextRequest } from 'next/server'

interface Counter {
  count: number
  resetsAt: number
}

const counters = new Map<string, Counter>()

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  retryAfterSeconds: number
}

export function checkQuranRateLimit(
  request: NextRequest,
  bucket: string,
  limit = 90,
  windowMs = 60_000,
): RateLimitResult {
  const forwarded = request.headers.get('x-forwarded-for')
  const client = forwarded?.split(',')[0]?.trim() || 'anonymous'
  const key = `${bucket}:${client}`
  const now = Date.now()
  let counter = counters.get(key)
  if (!counter || counter.resetsAt <= now) {
    counter = { count: 0, resetsAt: now + windowMs }
  }
  counter.count += 1
  counters.set(key, counter)

  if (counters.size > 5_000) {
    for (const [storedKey, value] of counters) {
      if (value.resetsAt <= now) counters.delete(storedKey)
    }
  }

  return {
    allowed: counter.count <= limit,
    remaining: Math.max(0, limit - counter.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((counter.resetsAt - now) / 1_000),
    ),
  }
}
