/**
 * store.ts — Subscription state + usage tracking (localStorage)
 */

import type { PlanId } from './entitlements'

const SUB_KEY = 'quran-subscription'
const USAGE_KEY = 'quran-usage'

export interface SubscriptionState {
  plan: PlanId
  status: 'active' | 'trialing' | 'past_due' | 'canceled' | 'incomplete' | 'incomplete_expired'
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  renewalDate: string | null
  trialEnd: string | null
  canceledAt: string | null
  updatedAt: string
}

export interface UsageRecord {
  transcriptionMinutesUsed: number
  transcriptionMinutesResetAt: string
  llmRequestsUsed: number
  llmRequestsResetAt: string
}

// ---------- Subscription ----------

export function getSubscription(): SubscriptionState | null {
  if (typeof window === 'undefined') return null
  try { return JSON.parse(localStorage.getItem(SUB_KEY) || 'null') } catch { return null }
}

export function saveSubscription(sub: SubscriptionState): void {
  localStorage.setItem(SUB_KEY, JSON.stringify({ ...sub, updatedAt: new Date().toISOString() }))
}

export function updatePlan(plan: PlanId): void {
  const current = getSubscription()
  saveSubscription({ ...(current || createFreeSubscription()), plan })
}

export function createFreeSubscription(): SubscriptionState {
  return {
    plan: 'free',
    status: 'active',
    stripeCustomerId: null,
    stripeSubscriptionId: null,
    renewalDate: null,
    trialEnd: null,
    canceledAt: null,
    updatedAt: new Date().toISOString(),
  }
}

// ---------- Usage ----------

export function getUsage(): UsageRecord {
  if (typeof window === 'undefined') return { transcriptionMinutesUsed: 0, transcriptionMinutesResetAt: '', llmRequestsUsed: 0, llmRequestsResetAt: '' }
  try { return JSON.parse(localStorage.getItem(USAGE_KEY) || 'null') || resetUsage() } catch { return resetUsage() }
}

function resetUsage(): UsageRecord {
  const r: UsageRecord = { transcriptionMinutesUsed: 0, transcriptionMinutesResetAt: new Date().toISOString(), llmRequestsUsed: 0, llmRequestsResetAt: new Date().toISOString() }
  localStorage.setItem(USAGE_KEY, JSON.stringify(r))
  return r
}

export function trackTranscription(minutes: number): UsageRecord {
  const usage = getUsage()
  // Check if monthly reset is needed
  const lastReset = new Date(usage.transcriptionMinutesResetAt)
  const now = new Date()
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    usage.transcriptionMinutesUsed = 0
    usage.transcriptionMinutesResetAt = now.toISOString()
  }
  usage.transcriptionMinutesUsed += minutes
  localStorage.setItem(USAGE_KEY, JSON.stringify(usage))
  return usage
}

export function trackLLMRequest(): UsageRecord {
  const usage = getUsage()
  const lastReset = new Date(usage.llmRequestsResetAt)
  const now = new Date()
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    usage.llmRequestsUsed = 0
    usage.llmRequestsResetAt = now.toISOString()
  }
  usage.llmRequestsUsed++
  localStorage.setItem(USAGE_KEY, JSON.stringify(usage))
  return usage
}

// ---------- Webhook processing (idempotent) ----------

const WEBHOOK_EVENTS_KEY = 'quran-webhook-events'

export function hasProcessedWebhook(eventId: string): boolean {
  try {
    const processed: string[] = JSON.parse(localStorage.getItem(WEBHOOK_EVENTS_KEY) || '[]')
    return processed.includes(eventId)
  } catch { return false }
}

export function markWebhookProcessed(eventId: string): void {
  try {
    const processed: string[] = JSON.parse(localStorage.getItem(WEBHOOK_EVENTS_KEY) || '[]')
    processed.push(eventId)
    localStorage.setItem(WEBHOOK_EVENTS_KEY, JSON.stringify(processed))
  } catch { /* ignore */ }
}
