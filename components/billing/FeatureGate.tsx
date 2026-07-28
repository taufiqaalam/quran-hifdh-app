'use client'

import type { FeatureKey } from '@/lib/billing/entitlements'
import { hasFeature, getCurrentPlan, formatPrice } from '@/lib/billing/entitlements'
import Link from 'next/link'

interface FeatureGateProps {
  feature: FeatureKey
  /** What to show if the feature is available */
  children: React.ReactNode
  /** Optional fallback UI if not available */
  fallback?: React.ReactNode
}

export default function FeatureGate({ feature, children, fallback }: FeatureGateProps) {
  const enabled = hasFeature(feature)

  if (enabled) return <>{children}</>

  if (fallback) return <>{fallback}</>

  const plan = getCurrentPlan()
  const plans = [
    { id: 'premium' as const, name: 'Premium' },
    { id: 'family' as const, name: 'Family' },
    { id: 'teacher' as const, name: 'Teacher' },
  ]

  return (
    <div style={{
      background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)',
      textAlign: 'center', marginBottom: 16,
    }}>
      <div style={{ fontSize: 40, marginBottom: 12 }}>🔒</div>
      <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>
        Upgrade to access this feature
      </h3>
      <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 16 }}>
        {feature.replace(/([A-Z])/g, ' $1').trim()} is available on Premium, Family or Teacher plans.
      </p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {plans.map(p => (
          <Link key={p.id} href={`/billing`} style={{
            padding: '8px 20px', background: 'var(--primary)', color: 'white',
            borderRadius: 6, textDecoration: 'none', fontSize: 13, fontWeight: 600,
          }}>
            {p.name} — {formatPrice(getPlanPrice(p.id))}/mo
          </Link>
        ))}
      </div>
      <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 12 }}>
        Your current data and recitations are preserved. No interruption to existing features.
      </p>
    </div>
  )
}

function getPlanPrice(id: string): number {
  const prices: Record<string, number> = { premium: 999, family: 1499, teacher: 1999 }
  return prices[id] || 0
}
