/**
 * POST /api/create-checkout — Create Stripe Checkout Session
 */

import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { priceId } = await req.json()

    const stripeKey = process.env.STRIPE_SECRET_KEY
    if (!stripeKey) {
      // Demo mode: simulate success
      return NextResponse.json({ url: `/billing?checkout=success&plan=${priceId}` })
    }

    return NextResponse.json(
      {
        error: 'Live checkout is not enabled. Configure the Stripe SDK and persistent billing storage first.',
      },
      { status: 501 },
    )
  } catch (checkoutError) {
    return NextResponse.json(
      { error: checkoutError instanceof Error ? checkoutError.message : 'Checkout failed' },
      { status: 500 },
    )
  }
}
