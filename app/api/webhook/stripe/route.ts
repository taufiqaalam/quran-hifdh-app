/**
 * Stripe billing remains a prototype until a persistent subscription store and
 * verified Stripe SDK integration are configured. The previous implementation
 * attempted to write browser localStorage from a server route, so every real
 * webhook failed at runtime. Rejecting events explicitly is safer than silently
 * acknowledging billing updates that were never stored.
 */

import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    {
      received: false,
      error: 'Stripe webhooks are not enabled. Configure persistent billing storage before accepting payments.',
    },
    { status: 501 },
  )
}
