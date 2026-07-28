'use client'

import { Suspense } from 'react'
import SimilarAyahTrainer from '@/components/similar/SimilarAyahTrainer'

export default function SimilarPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading...</div>}>
      <SimilarAyahTrainer />
    </Suspense>
  )
}
