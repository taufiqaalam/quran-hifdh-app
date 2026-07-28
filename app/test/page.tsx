'use client'

import { Suspense } from 'react'
import TestSession from '@/components/test/TestSession'
import AdvancedFeatureNotice from '@/components/features/AdvancedFeatureNotice'
import { PRODUCT_FEATURES } from '@/lib/product-features'

export default function TestPage() {
  return PRODUCT_FEATURES.teacherTests
    ? <TestFeaturePreview />
    : <AdvancedFeatureNotice name="Teacher-style tests" />
}

function TestFeaturePreview() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading test...</div>}>
      <TestSession />
    </Suspense>
  )
}
