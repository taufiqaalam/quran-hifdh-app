export function integerParam(
  value: string | null,
  name: string,
  minimum: number,
  maximum: number,
): number | undefined {
  if (value == null || value === '') return undefined
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new Error(`${name} must be an integer from ${minimum} to ${maximum}.`)
  }
  return parsed
}

export function integerList(value: string | null): number[] {
  if (!value) return []
  const parsed = value
    .split(',')
    .map(item => Number(item.trim()))
    .filter(item => Number.isInteger(item) && item > 0)
  return [...new Set(parsed)].slice(0, 10)
}

export function verseKey(value: string | null): string | undefined {
  if (!value) return undefined
  if (!/^(?:[1-9]|[1-9]\d|1[01]\d|114):[1-9]\d{0,2}$/.test(value)) {
    throw new Error('verseKey must use the format surah:ayah.')
  }
  return value
}
