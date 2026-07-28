'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/supabase/auth-context'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AccountPage() {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const [displayName, setDisplayName] = useState('')
  const [timezone, setTimezone] = useState('UTC')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!loading && !user) router.push('/auth')
  }, [user, loading, router])

  useEffect(() => {
    if (!user || !supabase) return
    supabase.from('profiles').select('*').eq('id', user.id).single()
      .then(result => {
        const data = result?.data
        if (data) {
          setDisplayName(data.display_name || '')
          setTimezone(data.timezone || 'UTC')
        }
      })
  }, [user])

  async function handleSave() {
    if (!user || !supabase) return
    setSaving(true)
    setSaved(false)
    setError('')

    const { error: err } = await supabase.from('profiles').upsert({
      id: user.id,
      display_name: displayName,
      timezone,
      updated_at: new Date().toISOString(),
    })

    if (err) setError(err.message)
    else setSaved(true)
    setSaving(false)
  }

  async function handleExport() {
    if (!user || !supabase) return
    const { data: progress } = await supabase.from('ayah_progress').select('*').eq('user_id', user.id)
    const { data: sessions } = await supabase.from('study_sessions').select('*').eq('user_id', user.id)
    const { data: lessons } = await supabase.from('daily_lessons').select('*').eq('user_id', user.id)

    const exportData = {
      exportedAt: new Date().toISOString(),
      user: { id: user.id, email: user.email },
      progress: progress || [],
      sessions: sessions || [],
      lessons: lessons || [],
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `quran-hifdh-export-${new Date().toISOString().split('T')[0]}.json`; a.click()
    URL.revokeObjectURL(url)
  }

  async function handleDeleteProgress() {
    if (!user || !supabase) return
    if (!confirm('Delete all your memorisation progress? This cannot be undone.')) return
    await supabase.from('ayah_progress').delete().eq('user_id', user.id)
    await supabase.from('study_sessions').delete().eq('user_id', user.id)
    await supabase.from('daily_lessons').delete().eq('user_id', user.id)
    router.refresh()
  }

  async function handleDeleteAccount() {
    if (!user || !supabase) return
    setDeleting(true)
    try {
      // Delete all user data via admin API
      await supabase.rpc('delete_user_account', { user_id: user.id })
      await signOut()
      router.push('/')
    } catch {
      setError('Account deletion failed. Contact support.')
    }
    setDeleting(false)
  }

  if (loading) return <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-dim)' }}>Loading...</div>
  if (!user) return null

  return (
    <div style={{ maxWidth: 560, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Back to Dashboard</Link>
      <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 24 }}>Account settings</h1>

      {/* Profile */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Profile</h2>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 12 }}>Signed in as <strong>{user.email}</strong></p>

        <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Display Name</label>
        <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)}
          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14, background: 'var(--background)', color: 'var(--foreground)', marginBottom: 12 }}
        />

        <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 4 }}>Timezone</label>
        <select value={timezone} onChange={e => setTimezone(e.target.value)}
          style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14, background: 'var(--background)', color: 'var(--foreground)', marginBottom: 12 }}>
          {['UTC', 'Australia/Sydney', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Kuala_Lumpur', 'America/New_York', 'Europe/London'].map(tz => (
            <option key={tz} value={tz}>{tz}</option>
          ))}
        </select>

        {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginBottom: 8 }}>{error}</p>}
        {saved && <p style={{ color: 'var(--success)', fontSize: 13, marginBottom: 8 }}>✅ Settings saved.</p>}

        <button onClick={handleSave} disabled={saving} style={{
          background: 'var(--primary)', color: 'white', padding: '8px 20px', border: 'none',
          borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer',
        }}>
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      {/* Data */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', marginBottom: 20 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Your data</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={handleExport} style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 13, color: 'var(--foreground)',
          }}>
            ⬇ Export My Data
          </button>
          <button onClick={handleDeleteProgress} style={{
            background: '#fef2f2', border: '1px solid #fecaca',
            padding: '8px 16px', borderRadius: 6, cursor: 'pointer', fontSize: 13, color: '#dc2626',
          }}>
            🗑 Delete All Progress
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div style={{ background: '#fef2f2', borderRadius: 12, padding: 24, border: '1px solid #fecaca', marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#dc2626', marginBottom: 12 }}>⚠ Danger Zone</h2>

        {!showDeleteConfirm ? (
          <button onClick={() => setShowDeleteConfirm(true)} style={{
            background: '#dc2626', color: 'white', padding: '8px 20px', border: 'none',
            borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer',
          }}>
            Delete Account
          </button>
        ) : (
          <div>
            <p style={{ fontSize: 14, marginBottom: 12 }}>
              This will permanently delete all your data and account. This cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={handleDeleteAccount} disabled={deleting} style={{
                background: '#dc2626', color: 'white', padding: '8px 20px', border: 'none',
                borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: 'pointer',
              }}>
                {deleting ? 'Deleting...' : 'Yes, Delete Everything'}
              </button>
              <button onClick={() => setShowDeleteConfirm(false)} style={{
                background: 'var(--card-bg)', border: '1px solid var(--border)',
                padding: '8px 20px', borderRadius: 6, cursor: 'pointer', fontSize: 14,
              }}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <button onClick={signOut} style={{
        background: 'var(--card-bg)', border: '1px solid var(--border)',
        padding: '8px 20px', borderRadius: 6, cursor: 'pointer', fontSize: 13, color: 'var(--foreground)',
      }}>
        Sign Out
      </button>
    </div>
  )
}
