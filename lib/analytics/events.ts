/**
 * events.ts — Privacy-safe product analytics events
 *
 * NEVER send: raw audio, transcripts, Quran text, email, child names, teacher notes.
 * Safe properties only: anonymous ID, plan, route, duration/accuracy buckets.
 */

export type AnalyticsEventName =
  | 'app_opened'
  | 'onboarding_started'
  | 'onboarding_completed'
  | 'daily_lesson_viewed'
  | 'daily_lesson_started'
  | 'recording_started'
  | 'recording_completed'
  | 'transcription_requested'
  | 'transcription_succeeded'
  | 'transcription_failed'
  | 'accuracy_checked'
  | 'ayah_retried'
  | 'ayah_completed'
  | 'lesson_completed'
  | 'review_started'
  | 'review_completed'
  | 'teacher_minimised'
  | 'teacher_disabled'
  | 'feedback_submitted'
  | 'upgrade_viewed'
  | 'checkout_started'

export type DeviceCategory = 'desktop' | 'tablet' | 'mobile'

export interface AnalyticsEvent {
  name: AnalyticsEventName
  timestamp: string
  anonymousId: string
  /** Safe properties only */
  properties: AnalyticsProperties
}

export interface AnalyticsProperties {
  plan?: string
  deviceCategory?: DeviceCategory
  appVersion?: string
  route?: string
  durationBucket?: '0-5min' | '5-15min' | '15-30min' | '30-60min' | '60min+'
  accuracyBucket?: '0-49' | '50-79' | '80-89' | '90-100'
  errorCode?: string
  lessonItemCount?: number
  reviewItemCount?: number
  feedbackCategory?: string
}

// ---------- Anonymous ID ----------

let _anonymousId: string | null = null

function getAnonymousId(): string {
  if (_anonymousId) return _anonymousId
  try {
    let id = localStorage.getItem('quran-analytics-id')
    if (!id) {
      id = `anon-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem('quran-analytics-id', id)
    }
    _anonymousId = id
    return id
  } catch {
    return 'unknown'
  }
}

// ---------- App version ----------

function getAppVersion(): string {
  try {
    return process.env.NEXT_PUBLIC_APP_VERSION || '0.1.0'
  } catch { return '0.1.0' }
}

// ---------- Device category ----------

function getDeviceCategory(): DeviceCategory {
  if (typeof window === 'undefined') return 'desktop'
  const w = window.innerWidth
  if (w < 480) return 'mobile'
  if (w < 1024) return 'tablet'
  return 'desktop'
}

// ---------- Bucket helpers ----------

function durationBucket(minutes: number): AnalyticsProperties['durationBucket'] {
  if (minutes < 5) return '0-5min'
  if (minutes < 15) return '5-15min'
  if (minutes < 30) return '15-30min'
  if (minutes < 60) return '30-60min'
  return '60min+'
}

function accuracyBucket(percent: number): AnalyticsProperties['accuracyBucket'] {
  if (percent < 50) return '0-49'
  if (percent < 80) return '50-79'
  if (percent < 90) return '80-89'
  return '90-100'
}

// ---------- Track ----------

const eventLog: AnalyticsEvent[] = []

export function trackEvent(
  name: AnalyticsEventName,
  extraProps: Partial<AnalyticsProperties> = {}
): void {
  const event: AnalyticsEvent = {
    name,
    timestamp: new Date().toISOString(),
    anonymousId: getAnonymousId(),
    properties: {
      appVersion: getAppVersion(),
      deviceCategory: getDeviceCategory(),
      ...extraProps,
    },
  }
  eventLog.push(event)
  persistEvent(event)
}

export function trackWithDuration(name: AnalyticsEventName, durationMinutes: number): void {
  trackEvent(name, { durationBucket: durationBucket(durationMinutes) })
}

export function trackWithAccuracy(name: AnalyticsEventName, accuracy: number): void {
  trackEvent(name, { accuracyBucket: accuracyBucket(accuracy) })
}

// ---------- Persistence ----------

const STORAGE_KEY = 'quran-analytics-events'

function persistEvent(event: AnalyticsEvent): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const events: AnalyticsEvent[] = raw ? JSON.parse(raw) : []
    events.push(event)
    // Keep last 500 events to limit storage
    if (events.length > 500) events.splice(0, events.length - 500)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events))
  } catch { /* storage full or unavailable — silently drop */ }
}

export function getStoredEvents(): AnalyticsEvent[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch { return [] }
}

export function clearStoredEvents(): void {
  try { localStorage.removeItem(STORAGE_KEY) } catch { /* ignore */ }
}

// ---------- Funnel helpers ----------

export function getFunnelSummary(events: AnalyticsEvent[]): {
  appOpened: number
  recordingStarted: number
  recordingCompleted: number
  transcriptionSucceeded: number
  accuracyChecked: number
  lessonCompleted: number
} {
  const e = events
  return {
    appOpened: e.filter(x => x.name === 'app_opened').length,
    recordingStarted: e.filter(x => x.name === 'recording_started').length,
    recordingCompleted: e.filter(x => x.name === 'recording_completed').length,
    transcriptionSucceeded: e.filter(x => x.name === 'transcription_succeeded').length,
    accuracyChecked: e.filter(x => x.name === 'accuracy_checked').length,
    lessonCompleted: e.filter(x => x.name === 'lesson_completed').length,
  }
}
