'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/lib/supabase/auth-context'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AuthPage() {
  const { user, loading, signIn, signInWithGoogle } = useAuth()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!loading && user) router.push('/')
  }, [user, loading, router])

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-dim)' }}>Loading...</div>
  if (user) return null

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!email) { setError('Enter your email address'); return }
    const result = await signIn(email)
    if (result.error) setError(result.error)
    else setSent(true)
  }

  return (
    <div style={{ maxWidth: 400, margin: '40px auto', padding: '0 16px' }}>
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 32, border: '1px solid var(--border)' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4 }}>Sign In</h1>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 24 }}>
          Your progress will sync across devices.
        </p>

        {sent ? (
          <div style={{ textAlign: 'center', padding: 20 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📧</div>
            <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>Check your email</p>
            <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>
              A magic link has been sent to <strong>{email}</strong>.
            </p>
          </div>
        ) : (
          <>
            <form onSubmit={handleMagicLink} style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8,
                  border: '1px solid var(--border)', fontSize: 14,
                  background: 'var(--background)', color: 'var(--foreground)',
                  marginBottom: 12,
                }}
              />
              {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 8 }}>{error}</p>}
              <button type="submit" style={{
                width: '100%', padding: '10px', background: 'var(--primary)', color: 'white',
                border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
              }}>
                Send Magic Link
              </button>
            </form>

            <div style={{ position: 'relative', textAlign: 'center', marginBottom: 20 }}>
              <span style={{ background: 'var(--card-bg)', padding: '0 12px', fontSize: 12, color: 'var(--text-dim)', position: 'relative', zIndex: 1 }}>or</span>
              <hr style={{ border: 'none', borderTop: '1px solid var(--border)', marginTop: -9 }} />
            </div>

            <button onClick={signInWithGoogle} style={{
              width: '100%', padding: '10px', background: 'var(--card-bg)',
              border: '1px solid var(--border)', borderRadius: 8, fontSize: 14,
              cursor: 'pointer', color: 'var(--foreground)', display: 'flex',
              alignItems: 'center', justifyContent: 'center', gap: 8,
            }}>
              <span style={{ fontSize: 18 }}>G</span> Continue with Google
            </button>
          </>
        )}
      </div>

      <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-dim)', marginTop: 16 }}>
        Your data stays private. <Link href="/" style={{ color: 'var(--primary)' }}>Continue without signing in</Link>
      </p>
    </div>
  )
}
