/**
 * Calendar-date helpers for user-facing schedules.
 *
 * `toISOString()` always converts to UTC, which can move an Australian or
 * American user's lesson into the previous/next day. These helpers deliberately
 * use the device's local calendar fields instead.
 */
export function localDateString(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addLocalDays(dateString: string, days: number): string {
  const date = new Date(`${dateString}T12:00:00`)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid calendar date: ${dateString}`)
  }
  date.setDate(date.getDate() + days)
  return localDateString(date)
}

export function calendarDaysBetween(from: string, to: string): number {
  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number)
  const [toYear, toMonth, toDay] = to.split('-').map(Number)
  const fromUtc = Date.UTC(fromYear, fromMonth - 1, fromDay)
  const toUtc = Date.UTC(toYear, toMonth - 1, toDay)
  return Math.round((toUtc - fromUtc) / 86_400_000)
}
