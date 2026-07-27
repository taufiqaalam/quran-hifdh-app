'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function AuthCallbackPage() {
  const router = useRouter()
  const [status, setStatus] = useState('Completing sign in...')

  useEffect(() => {
    supabase.auth.getSession().then((result: any) => {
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
      <p>{status}</p>
    </div>
  )
}
