// Dependency-free policy helpers, shared by routes and unit tests.
export function bearerToken(header: string | null): string | null {
  const token = header?.match(/^Bearer ([^\s]+)$/i)?.[1]
  return token && token.length <= 8192 ? token : null
}

export function ownerAllowed(verifiedUser: string, requestedUser: unknown): boolean {
  return Boolean(verifiedUser) && (requestedUser === undefined || requestedUser === verifiedUser)
}

export function quotaStatus(data: unknown, error: unknown): 200 | 429 | 503 {
  return error || typeof data !== 'boolean' ? 503 : data ? 200 : 429
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function integer(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function optionalInteger(value: unknown, min: number, max: number): boolean {
  return value === undefined || integer(value, min, max)
}

export function validProgress(body: unknown): boolean {
  if (!record(body)) return false
  if (body.session !== undefined) {
    const session = body.session
    return record(session) &&
      optionalInteger(session.durationMinutes, 0, 1440) &&
      optionalInteger(session.ayatReviewed, 0, 6236) &&
      optionalInteger(session.avgAccuracy, 0, 100)
  }
  return integer(body.surahId, 1, 114) &&
    integer(body.ayahNumber, 1, 286) &&
    (body.status === undefined || ['learning', 'reviewing', 'memorised'].some(status => status === body.status)) &&
    optionalInteger(body.accuracy, 0, 100) &&
    optionalInteger(body.timesReviewed, 0, 1000000)
}
