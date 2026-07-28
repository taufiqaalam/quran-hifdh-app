'use client'

import { Suspense } from 'react'
import GuidedSession from '@/components/lesson/GuidedSession'
import AdvancedFeatureNotice from '@/components/features/AdvancedFeatureNotice'
import { PRODUCT_FEATURES } from '@/lib/product-features'

export default function LessonPage() {
  return PRODUCT_FEATURES.guidedLessons
    ? <LessonFeaturePreview />
    : <AdvancedFeatureNotice name="Guided lessons" />
}

function LessonFeaturePreview() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading lesson...</div>}>
      <GuidedSession />
    </Suspense>
  )
}
