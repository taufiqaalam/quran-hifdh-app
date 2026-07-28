'use client'

import { useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function AuthCallbackPage() {
  const router = useRouter()
  useEffect(() => {
    if (!supabase) {
      router.push('/auth')
      return
    }
    supabase.auth.getSession().then(result => {
      const session = result?.data?.session
      if (session) {
        // Check for anonymous data to migrate
        router.push('/auth/migrate')
      } else {
        router.push('/auth')
      }
    })
  }, [router])

  return (
    <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-dim)' }}>
      <p>Completing sign in...</p>
    </div>
  )
}
