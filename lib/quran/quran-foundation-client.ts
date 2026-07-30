import { quranConfig } from './config'
import { QuranProviderError } from './errors'
import { legacyContentApiUrl } from './quran-foundation-url'

type QuranFoundationScope = 'content' | 'search'

interface CachedToken {
  value: string
  expiresAt: number
}

const cachedTokens = new Map<QuranFoundationScope, CachedToken>()
const inflightTokens = new Map<QuranFoundationScope, Promise<string>>()

const ENVIRONMENT_URLS = {
  prelive: {
    auth: 'https://prelive-oauth2.quran.foundation',
    api: 'https://apis-prelive.quran.foundation',
  },
  production: {
    auth: 'https://oauth2.quran.foundation',
    api: 'https://apis.quran.foundation',
  },
} as const

function clearToken(scope: QuranFoundationScope): void {
  cachedTokens.delete(scope)
}

async function fetchWithTimeout(
  input: string,
  init: RequestInit,
): Promise<Response> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), quranConfig.timeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new QuranProviderError(
        'Quran Foundation request timed out',
        504,
        'quran-foundation',
        true,
      )
    }
    throw new QuranProviderError(
      'Quran Foundation request failed',
      502,
      'quran-foundation',
      true,
    )
  } finally {
    clearTimeout(timeout)
  }
}

async function requestToken(scope: QuranFoundationScope): Promise<string> {
  const { auth } = ENVIRONMENT_URLS[quranConfig.qfEnvironment]
  const basicAuth = Buffer.from(
    `${quranConfig.qfClientId}:${quranConfig.qfClientSecret}`,
  ).toString('base64')
  const response = await fetchWithTimeout(`${auth}/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      scope,
    }),
    cache: 'no-store',
  })
  if (!response.ok) {
    throw new QuranProviderError(
      `Quran Foundation authentication returned ${response.status}`,
      response.status,
      'quran-foundation',
      response.status >= 500,
    )
  }
  const payload = (await response.json()) as {
    access_token?: unknown
    expires_in?: unknown
  }
  if (
    typeof payload.access_token !== 'string' ||
    typeof payload.expires_in !== 'number'
  ) {
    throw new QuranProviderError(
      'Quran Foundation returned an invalid token response',
      502,
      'quran-foundation',
    )
  }
  const token = {
    value: payload.access_token,
    expiresAt: Date.now() + payload.expires_in * 1_000,
  }
  cachedTokens.set(scope, token)
  return token.value
}

async function getToken(scope: QuranFoundationScope): Promise<string> {
  const cachedToken = cachedTokens.get(scope)
  if (cachedToken && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.value
  }
  let inflightToken = inflightTokens.get(scope)
  if (!inflightToken) {
    inflightToken = requestToken(scope).finally(() => {
      inflightTokens.delete(scope)
    })
    inflightTokens.set(scope, inflightToken)
  }
  return inflightToken
}

function retryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get('retry-after')
  const retryAfterSeconds = retryAfter ? Number(retryAfter) : Number.NaN
  if (Number.isFinite(retryAfterSeconds)) {
    return Math.min(2_000, Math.max(0, retryAfterSeconds * 1_000))
  }
  return Math.min(2_000, 250 * 2 ** attempt)
}

async function pause(milliseconds: number): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, milliseconds))
}

export async function qfJson<T>(
  path: string,
  query: URLSearchParams = new URLSearchParams(),
  scope: QuranFoundationScope = 'content',
): Promise<T> {
  const { api } = ENVIRONMENT_URLS[quranConfig.qfEnvironment]
  const url = new URL(path, api)
  url.search = query.toString()
  let token = await getToken(scope)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetchWithTimeout(url.toString(), {
      headers: {
        Accept: 'application/json',
        'x-auth-token': token,
        'x-client-id': quranConfig.qfClientId,
      },
      next: { revalidate: quranConfig.cacheTtlSeconds },
    })

    if (response.ok) return (await response.json()) as T

    if (response.status === 404) {
      const fallbackUrl = legacyContentApiUrl(path, query)
      if (fallbackUrl) {
        const fallbackResponse = await fetchWithTimeout(fallbackUrl.toString(), {
          headers: { Accept: 'application/json' },
          next: { revalidate: quranConfig.cacheTtlSeconds },
        })
        if (fallbackResponse.ok) return (await fallbackResponse.json()) as T
      }
    }

    if (response.status === 401 && attempt === 0) {
      clearToken(scope)
      token = await getToken(scope)
      continue
    }

    const retryable = response.status === 429 || response.status >= 500
    if (retryable && attempt < 2) {
      await pause(retryDelay(response, attempt))
      continue
    }

    throw new QuranProviderError(
      `Quran Foundation returned ${response.status}`,
      response.status,
      'quran-foundation',
      retryable,
    )
  }

  throw new QuranProviderError(
    'Quran Foundation retry budget exhausted',
    502,
    'quran-foundation',
    true,
  )
}
