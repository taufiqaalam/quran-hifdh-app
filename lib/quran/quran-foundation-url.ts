const LEGACY_CONTENT_API_URL = 'https://api.quran.com'

/**
 * Quran Foundation's migration guide documents the same v4 route contract on
 * the official Quran.com endpoint.
 */
export function legacyContentApiUrl(
  path: string,
  query: URLSearchParams,
): URL | null {
  const prefix = '/content/api/v4/'
  if (!path.startsWith(prefix)) return null

  const url = new URL(
    `/api/v4/${path.slice(prefix.length)}`,
    LEGACY_CONTENT_API_URL,
  )
  url.search = query.toString()
  return url
}
