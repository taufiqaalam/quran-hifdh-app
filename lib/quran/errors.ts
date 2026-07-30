export class QuranProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly provider: string,
    readonly retryable = false,
  ) {
    super(message)
    this.name = 'QuranProviderError'
  }
}

export function publicQuranError(error: unknown): {
  message: string
  status: number
} {
  if (error instanceof QuranProviderError) {
    return {
      message:
        error.status === 429
          ? 'The Qur’an data service is busy. Please try again shortly.'
          : error.status === 404
            ? 'The requested Qur’an content was not found.'
            : 'The Qur’an data service is temporarily unavailable.',
      status: error.status === 404 ? 404 : 502,
    }
  }
  return {
    message: 'The Qur’an data service is temporarily unavailable.',
    status: 502,
  }
}
