'use client'

import { Suspense } from 'react'
import TestSession from '@/components/test/TestSession'

export default function TestPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading test...</div>}>
      <TestSession />
    </Suspense>
  )
}
