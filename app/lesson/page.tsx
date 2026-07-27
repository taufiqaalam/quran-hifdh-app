'use client'

import { Suspense } from 'react'
import GuidedSession from '@/components/lesson/GuidedSession'

export default function LessonPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>Loading lesson...</div>}>
      <GuidedSession />
    </Suspense>
  )
}
