/**
 * POST /api/webhook/stripe — Stripe webhook handler (idempotent)
 */

import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature') || ''

  // Verify webhook signature
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (!webhookSecret) {
    return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 })
  }

  try {
    // In production, verify with stripe.webhooks.constructEvent(body, sig, webhookSecret)
    // For now, parse the event directly (Stripe SDK not installed by default)
    const event = JSON.parse(body)

    // Idempotency check
    const { hasProcessedWebhook } = require('@/lib/billing/store')
    if (hasProcessedWebhook(event.id)) {
      return NextResponse.json({ received: true, duplicate: true })
    }

    const { saveSubscription, markWebhookProcessed } = require('@/lib/billing/store')

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        saveSubscription({
          plan: session.metadata?.plan || 'free',
          status: 'active',
          stripeCustomerId: session.customer,
          stripeSubscriptionId: session.subscription,
          renewalDate: null,
          trialEnd: null,
          canceledAt: null,
          updatedAt: new Date().toISOString(),
        })
        break
      }

      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const sub = event.data.object
        const planMap: Record<string, string> = {
          'price_premium_monthly': 'premium',
          'price_premium_yearly': 'premium',
          'price_family_monthly': 'family',
          'price_family_yearly': 'family',
          'price_teacher_monthly': 'teacher',
          'price_teacher_yearly': 'teacher',
          'price_inst_monthly': 'institution',
          'price_inst_yearly': 'institution',
        }
        saveSubscription({
          plan: (planMap[sub.items?.data?.[0]?.price?.id] as any) || 'free',
          status: sub.status,
          stripeCustomerId: sub.customer,
          stripeSubscriptionId: sub.id,
          renewalDate: new Date(sub.current_period_end * 1000).toISOString(),
          trialEnd: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
          canceledAt: sub.canceled_at ? new Date(sub.canceled_at * 1000).toISOString() : null,
          updatedAt: new Date().toISOString(),
        })
        break
      }

      case 'customer.subscription.deleted': {
        const deletedSub = event.data.object
        const { createFreeSubscription } = require('@/lib/billing/store')
        const free = createFreeSubscription()
        saveSubscription({ ...free, stripeCustomerId: deletedSub.customer, canceledAt: new Date().toISOString() })
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object
        const { getSubscription } = require('@/lib/billing/store')
        const current = getSubscription()
        if (current) saveSubscription({ ...current, status: 'past_due' })
        break
      }
    }

    markWebhookProcessed(event.id)
    return NextResponse.json({ received: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 })
  }
}
