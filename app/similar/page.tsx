'use client'

import { Suspense } from 'react'
import SimilarAyahTrainer from '@/components/similar/SimilarAyahTrainer'
import AdvancedFeatureNotice from '@/components/features/AdvancedFeatureNotice'
import { PRODUCT_FEATURES } from '@/lib/product-features'

export default function SimilarPage() {
  return PRODUCT_FEATURES.similarAyat
    ? <SimilarFeaturePreview />
    : <AdvancedFeatureNotice name="Similar āyāt" />
}

function SimilarFeaturePreview() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading...</div>}>
      <SimilarAyahTrainer />
    </Suspense>
  )
}
