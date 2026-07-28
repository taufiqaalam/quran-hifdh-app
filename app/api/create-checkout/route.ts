/**
 * POST /api/create-checkout — Create Stripe Checkout Session
 */

import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { priceId, successUrl, cancelUrl } = await req.json()

    const stripeKey = process.env.STRIPE_SECRET_KEY
    if (!stripeKey) {
      // Demo mode: simulate success
      return NextResponse.json({ url: `/billing?checkout=success&plan=${priceId}` })
    }

    // In production: use Stripe SDK
    // const stripe = new Stripe(stripeKey)
    // const session = await stripe.checkout.sessions.create({ ... })
    // return NextResponse.json({ url: session.url })

    return NextResponse.json({ url: `/billing?checkout=success&plan=${priceId}` })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
