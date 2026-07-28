'use client'

import { useState, useEffect } from 'react'
import { getAllPlans, getCurrentPlan, formatPrice, can, usageRemaining, hasFeature, type PlanId } from '@/lib/billing/entitlements'
import { getSubscription, getUsage, updatePlan, trackTranscription, trackLLMRequest } from '@/lib/billing/store'
import Link from 'next/link'

const CURRENCY_SYMBOL: Record<string, string> = { USD: '$', AUD: 'A$', GBP: '£', EUR: '€' }

export default function BillingPage() {
  const [sub, setSub] = useState(getSubscription())
  const [currentPlan, setCurrentPlan] = useState(getCurrentPlan())
  const [usage, setUsage] = useState(getUsage())
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly')
  const [showCancel, setShowCancel] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  const plans = getAllPlans().filter(p => p.id !== 'free')

  function handleUpgrade(planId: PlanId) {
    updatePlan(planId)
    setSub(getSubscription())
    setCurrentPlan(getCurrentPlan())
    setStatusMsg(`Upgraded to ${planId} plan. (Demo mode — no payment processed.)`)
  }

  function handleCancel() {
    updatePlan('free')
    setSub(getSubscription())
    setCurrentPlan(getCurrentPlan())
    setShowCancel(false)
    setStatusMsg('Subscription cancelled. Your data has been preserved.')
  }

  function handleDemoTrack() {
    trackTranscription(5)
    trackLLMRequest()
    setUsage(getUsage())
  }

  const remaining = usageRemaining()

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>
      <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 4 }}>Plans and billing</h1>
      <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 8 }}>
        Current plan: <strong>{currentPlan.name}</strong> · {sub?.status || 'active'}
      </p>

      {statusMsg && <p style={{ color: 'var(--success)', fontSize: 13, marginBottom: 12 }}>{statusMsg}</p>}

      {/* Current plan details */}
      {currentPlan.id !== 'free' && (
        <div style={{ background: 'var(--primary-light)', borderRadius: 12, padding: 20, border: '1px solid var(--primary)', marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{currentPlan.name}</h2>
              <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>
                {formatPrice(currentPlan.priceMonthly)}/mo · {sub?.renewalDate ? `Renews ${new Date(sub.renewalDate).toLocaleDateString()}` : ''}
              </p>
            </div>
            <button onClick={() => setShowCancel(!showCancel)} style={{ padding: '6px 16px', background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, fontSize: 13, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
          {showCancel && (
            <div style={{ background: 'white', borderRadius: 8, padding: 16, marginTop: 8 }}>
              <p style={{ fontSize: 13, marginBottom: 12 }}>After cancellation, you will retain access until the end of the billing period. Your data will not be deleted.</p>
              <button onClick={handleCancel} style={{ padding: '8px 20px', background: '#dc2626', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                Confirm Cancellation
              </button>
            </div>
          )}
        </div>
      )}

      {/* Usage */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 12 }}>Monthly usage</h2>
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
            <span>Transcription minutes</span>
            <span>{remaining.used} / {remaining.limit === 9999 ? 'Unlimited' : remaining.limit}</span>
          </div>
          <div style={{ height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.min(100, remaining.percent)}%`, background: remaining.percent > 80 ? 'var(--danger)' : remaining.percent > 50 ? 'var(--warning)' : 'var(--success)', borderRadius: 4 }} />
          </div>
        </div>
        <div style={{ fontSize: 13, color: 'var(--text-dim)' }}>
          LLM requests this month: {usage.llmRequestsUsed}
        </div>
        <button onClick={handleDemoTrack} style={{ marginTop: 8, padding: '6px 14px', background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}>
          🎯 Simulate usage (demo)
        </button>
      </div>

      {/* Billing cycle toggle */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        <button onClick={() => setBillingCycle('monthly')} style={{
          padding: '6px 20px', borderRadius: 20, border: 'none',
          background: billingCycle === 'monthly' ? 'var(--primary)' : 'var(--card-bg)',
          color: billingCycle === 'monthly' ? 'white' : 'var(--foreground)',
          fontWeight: 600, fontSize: 13, cursor: 'pointer',
        }}>Monthly</button>
        <button onClick={() => setBillingCycle('yearly')} style={{
          padding: '6px 20px', borderRadius: 20, border: 'none',
          background: billingCycle === 'yearly' ? 'var(--primary)' : 'var(--card-bg)',
          color: billingCycle === 'yearly' ? 'white' : 'var(--foreground)',
          fontWeight: 600, fontSize: 13, cursor: 'pointer',
        }}>Yearly (save ~17%)</button>
      </div>

      {/* Plan cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
        {plans.map(plan => {
          const price = billingCycle === 'monthly' ? plan.priceMonthly : plan.priceYearly
          const isCurrent = currentPlan.id === plan.id
          const features = Object.entries(plan.features).filter(([_, v]) => v === true).map(([k]) => k)
          return (
            <div key={plan.id} style={{
              background: isCurrent ? 'var(--primary-light)' : 'var(--card-bg)',
              borderRadius: 12, padding: 20, border: isCurrent ? '2px solid var(--primary)' : '1px solid var(--border)',
              position: 'relative',
            }}>
              {isCurrent && <span style={{ position: 'absolute', top: 8, right: 8, fontSize: 10, padding: '2px 8px', borderRadius: 10, background: 'var(--primary)', color: 'white' }}>Current</span>}
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{plan.name}</h3>
              <div style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>
                {formatPrice(price)}<span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-dim)' }}>/{billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
              </div>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: 12, marginBottom: 16, lineHeight: 1.8 }}>
                <li>✅ {billingCycle === 'monthly' ? formatPrice(plan.priceMonthly) : formatPrice(plan.priceYearly)}/{billingCycle === 'monthly' ? 'mo' : 'yr'}</li>
                {features.slice(0, 6).map(f => (
                  <li key={f}>✅ {f.replace(/([A-Z])/g, ' $1').trim()}</li>
                ))}
              </ul>
              <button
                onClick={() => handleUpgrade(plan.id)}
                disabled={isCurrent}
                style={{
                  width: '100%', padding: '10px', borderRadius: 8, border: 'none',
                  background: isCurrent ? 'var(--border)' : 'var(--primary)',
                  color: isCurrent ? 'var(--text-dim)' : 'white',
                  fontSize: 14, fontWeight: 600, cursor: isCurrent ? 'default' : 'pointer',
                }}
              >
                {isCurrent ? 'Current Plan' : 'Upgrade'}
              </button>
            </div>
          )
        })}
      </div>

      {/* Feature comparison */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginTop: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Feature Comparison</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: '8px 12px' }}>Feature</th>
                {getAllPlans().map(p => <th key={p.id} style={{ textAlign: 'center', padding: '8px 12px', fontWeight: p.id === currentPlan.id ? 700 : 400 }}>{p.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {([ 'canUseDailyTeacher', 'canUseSmartRevision', 'canCreateChildProfiles', 'canCreateClasses', 'canViewAdvancedAnalytics', 'canUseSimilarAyahTrainer', 'canExportReports', 'canUseMadrasahPortal', 'canUseCustomReviewModes', 'canStoreRecordings' ] as const).map(key => (
                <tr key={key} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 12px' }}>{key.replace(/([A-Z])/g, ' $1').trim()}</td>
                  {getAllPlans().map(p => (
                    <td key={p.id} style={{ textAlign: 'center', padding: '8px 12px' }}>
                      {(p.features as any)[key] ? '✅' : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
