/**
 * entitlements.ts — Central feature entitlement system
 *
 * All feature flags are defined here — not scattered across components.
 * Plans are configurable. No hard-coded entitlements in UI code.
 */

import { getSubscription, getUsage } from './store'

// ---------- Feature keys — single source of truth ----------

export type FeatureKey =
  | 'canUseDailyTeacher'
  | 'canUseSmartRevision'
  | 'canCreateChildProfiles'
  | 'canCreateClasses'
  | 'canViewAdvancedAnalytics'
  | 'canUseSimilarAyahTrainer'
  | 'canExportReports'
  | 'canUseMadrasahPortal'
  | 'canUseCustomReviewModes'
  | 'canStoreRecordings'
  | 'maxChildProfiles'
  | 'maxStudents'
  | 'maxClasses'
  | 'recordingRetentionDays'
  | 'monthlyTranscriptionMinutes'

export type PlanId = 'free' | 'premium' | 'family' | 'teacher' | 'institution'

export interface PlanDefinition {
  id: PlanId
  name: string
  priceMonthly: number
  priceYearly: number
  currency: string
  features: Record<FeatureKey, number | boolean>
  stripePriceIdMonthly: string
  stripePriceIdYearly: string
}

// ---------- Plan definitions ----------

const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    priceYearly: 0,
    currency: 'USD',
    stripePriceIdMonthly: '',
    stripePriceIdYearly: '',
    features: {
      canUseDailyTeacher: true,
      canUseSmartRevision: true,
      canCreateChildProfiles: false,
      canCreateClasses: false,
      canViewAdvancedAnalytics: false,
      canUseSimilarAyahTrainer: true,
      canExportReports: false,
      canUseMadrasahPortal: false,
      canUseCustomReviewModes: false,
      canStoreRecordings: false,
      maxChildProfiles: 0,
      maxStudents: 0,
      maxClasses: 0,
      recordingRetentionDays: 0,
      monthlyTranscriptionMinutes: 30,
    },
  },
  premium: {
    id: 'premium',
    name: 'Individual Premium',
    priceMonthly: 999,
    priceYearly: 9990,
    currency: 'USD',
    stripePriceIdMonthly: 'price_premium_monthly',
    stripePriceIdYearly: 'price_premium_yearly',
    features: {
      canUseDailyTeacher: true,
      canUseSmartRevision: true,
      canCreateChildProfiles: false,
      canCreateClasses: false,
      canViewAdvancedAnalytics: true,
      canUseSimilarAyahTrainer: true,
      canExportReports: true,
      canUseMadrasahPortal: false,
      canUseCustomReviewModes: true,
      canStoreRecordings: true,
      maxChildProfiles: 0,
      maxStudents: 0,
      maxClasses: 0,
      recordingRetentionDays: 90,
      monthlyTranscriptionMinutes: 300,
    },
  },
  family: {
    id: 'family',
    name: 'Family',
    priceMonthly: 1499,
    priceYearly: 14990,
    currency: 'USD',
    stripePriceIdMonthly: 'price_family_monthly',
    stripePriceIdYearly: 'price_family_yearly',
    features: {
      canUseDailyTeacher: true,
      canUseSmartRevision: true,
      canCreateChildProfiles: true,
      canCreateClasses: false,
      canViewAdvancedAnalytics: true,
      canUseSimilarAyahTrainer: true,
      canExportReports: true,
      canUseMadrasahPortal: false,
      canUseCustomReviewModes: true,
      canStoreRecordings: true,
      maxChildProfiles: 6,
      maxStudents: 0,
      maxClasses: 0,
      recordingRetentionDays: 180,
      monthlyTranscriptionMinutes: 600,
    },
  },
  teacher: {
    id: 'teacher',
    name: 'Teacher',
    priceMonthly: 1999,
    priceYearly: 19990,
    currency: 'USD',
    stripePriceIdMonthly: 'price_teacher_monthly',
    stripePriceIdYearly: 'price_teacher_yearly',
    features: {
      canUseDailyTeacher: true,
      canUseSmartRevision: true,
      canCreateChildProfiles: false,
      canCreateClasses: true,
      canViewAdvancedAnalytics: true,
      canUseSimilarAyahTrainer: true,
      canExportReports: true,
      canUseMadrasahPortal: true,
      canUseCustomReviewModes: true,
      canStoreRecordings: true,
      maxChildProfiles: 0,
      maxStudents: 30,
      maxClasses: 5,
      recordingRetentionDays: 365,
      monthlyTranscriptionMinutes: 1200,
    },
  },
  institution: {
    id: 'institution',
    name: 'Institution',
    priceMonthly: 4999,
    priceYearly: 49990,
    currency: 'USD',
    stripePriceIdMonthly: 'price_inst_monthly',
    stripePriceIdYearly: 'price_inst_yearly',
    features: {
      canUseDailyTeacher: true,
      canUseSmartRevision: true,
      canCreateChildProfiles: false,
      canCreateClasses: true,
      canViewAdvancedAnalytics: true,
      canUseSimilarAyahTrainer: true,
      canExportReports: true,
      canUseMadrasahPortal: true,
      canUseCustomReviewModes: true,
      canStoreRecordings: true,
      maxChildProfiles: 0,
      maxStudents: 500,
      maxClasses: 50,
      recordingRetentionDays: 365,
      monthlyTranscriptionMinutes: 5000,
    },
  },
}

// ---------- Entitlement checks ----------

export function getCurrentPlan(): PlanDefinition {
  const sub = getSubscription()
  const planId: PlanId = sub?.plan || 'free'
  return PLANS[planId] || PLANS.free
}

export function can(feature: FeatureKey): boolean | number {
  const plan = getCurrentPlan()
  const value = plan.features[feature]
  return value
}

export function hasFeature(feature: FeatureKey): boolean {
  return !!can(feature)
}

export function getNumericLimit(feature: FeatureKey): number {
  const val = can(feature)
  return typeof val === 'number' ? val : val ? 9999 : 0
}

export function usageRemaining(): { used: number; limit: number; percent: number } {
  const usage = getUsage()
  const limit = getNumericLimit('monthlyTranscriptionMinutes')
  const used = usage?.transcriptionMinutesUsed ?? 0
  return {
    used,
    limit,
    percent: limit > 0 ? Math.round((used / limit) * 100) : 100,
  }
}

export function getAllPlans(): PlanDefinition[] {
  return Object.values(PLANS)
}

export function getPlan(id: PlanId): PlanDefinition {
  return PLANS[id]
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}
