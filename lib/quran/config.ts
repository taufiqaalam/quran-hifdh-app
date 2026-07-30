const MAX_CACHE_TTL_SECONDS = 60 * 60 * 24 * 7

function boundedInteger(
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const parsed = Number(value)
  if (!Number.isInteger(parsed)) return fallback
  return Math.min(maximum, Math.max(minimum, parsed))
}

export const quranConfig = {
  primaryProvider:
    process.env.QURAN_PRIMARY_PROVIDER === 'local'
      ? 'local'
      : 'quran-foundation',
  fallbackProvider: 'local' as const,
  studyProvider:
    process.env.QURAN_STUDY_PROVIDER === 'quran-mcp'
      ? 'quran-mcp'
      : 'disabled',
  qfEnvironment:
    process.env.QF_ENV === 'production' ? 'production' : 'prelive',
  qfClientId: process.env.QF_CLIENT_ID ?? '',
  qfClientSecret: process.env.QF_CLIENT_SECRET ?? '',
  quranMcpUrl: process.env.QURAN_MCP_URL ?? 'https://mcp.quran.ai/',
  timeoutMs: boundedInteger(
    process.env.QURAN_PROVIDER_TIMEOUT_MS,
    8_000,
    1_000,
    30_000,
  ),
  cacheTtlSeconds: boundedInteger(
    process.env.QURAN_CACHE_TTL_SECONDS,
    3_600,
    60,
    MAX_CACHE_TTL_SECONDS,
  ),
} as const

export function isQuranFoundationConfigured(): boolean {
  return Boolean(quranConfig.qfClientId && quranConfig.qfClientSecret)
}
