'use client'

import { useState } from 'react'
import { trackEvent } from '@/lib/analytics/events'

interface FeedbackFormProps {
  /** Optional context — where was this feedback triggered from */
  context?: string
  /** Optional error code to include */
  errorCode?: string
  /** Compact mode for inline use */
  compact?: boolean
}

type FeedbackCategory = 'bug' | 'incorrect-transcription' | 'incorrect-accuracy' | 'suggestion' | 'general'

const CATEGORIES: { key: FeedbackCategory; label: string }[] = [
  { key: 'bug', label: 'Report a bug' },
  { key: 'incorrect-transcription', label: 'Transcription was incorrect' },
  { key: 'incorrect-accuracy', label: 'Accuracy result was incorrect' },
  { key: 'suggestion', label: 'Feature suggestion' },
  { key: 'general', label: 'General feedback' },
]

export default function FeedbackForm({ context, errorCode, compact }: FeedbackFormProps) {
  const [open, setOpen] = useState(false)
  const [category, setCategory] = useState<FeedbackCategory>('general')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [includeTechnical, setIncludeTechnical] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!message.trim()) return

    trackEvent('feedback_submitted', {
      feedbackCategory: category,
      errorCode,
      route: context || window.location.pathname,
    })

    // Store feedback locally
    try {
      const existing = JSON.parse(localStorage.getItem('quran-feedback') || '[]')
      existing.push({
        category,
        message: message.trim(),
        context,
        errorCode,
        technical: includeTechnical ? { browser: navigator.userAgent.slice(0, 100), route: window.location.pathname, appVersion: '0.1.0' } : null,
        timestamp: new Date().toISOString(),
      })
      localStorage.setItem('quran-feedback', JSON.stringify(existing))
    } catch { /* ignore */ }

    setSubmitted(true)
    setMessage('')
  }

  if (submitted) {
    return (
      <div style={{
        padding: compact ? 12 : 20, borderRadius: 10,
        background: 'var(--success-bg)', border: '1px solid var(--success)',
        textAlign: 'center',
      }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--success)', margin: 0 }}>
          ✅ Thank you. Your feedback helps improve the app.
        </p>
        {compact && (
          <button onClick={() => setSubmitted(false)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: 12, marginTop: 6 }}>
            Send another
          </button>
        )}
      </div>
    )
  }

  if (compact && !open) {
    return (
      <button onClick={() => setOpen(true)} style={{
        padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)',
        background: 'var(--card-bg)', cursor: 'pointer', fontSize: 12, color: 'var(--text-dim)',
      }}>
        💬 Feedback
      </button>
    )
  }

  return (
    <div style={{
      padding: compact ? 12 : 20, borderRadius: 10,
      background: 'var(--card-bg)', border: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <h3 style={{ fontSize: compact ? 14 : 16, fontWeight: 700, margin: 0 }}>💬 Send Feedback</h3>
        {compact && (
          <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', fontSize: 16, cursor: 'pointer', color: 'var(--text-dim)' }}>✕</button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {CATEGORIES.map(c => (
            <button key={c.key} type="button" onClick={() => setCategory(c.key)} style={{
              padding: '4px 10px', borderRadius: 14, border: 'none',
              background: category === c.key ? 'var(--primary)' : 'var(--hover)',
              color: category === c.key ? 'white' : 'var(--foreground)',
              fontSize: 11, fontWeight: 600, cursor: 'pointer',
            }}>
              {c.label}
            </button>
          ))}
        </div>

        <textarea
          value={message} onChange={e => setMessage(e.target.value)}
          placeholder={category === 'incorrect-transcription' ? 'What did you expect the transcription to show?' : 'Describe your feedback...'}
          rows={compact ? 2 : 3}
          style={{
            width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)',
            fontSize: 13, resize: 'vertical', marginBottom: 8,
            background: 'var(--background)', color: 'var(--foreground)',
          }}
        />

        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-dim)', marginBottom: 12 }}>
          <input type="checkbox" checked={includeTechnical} onChange={e => setIncludeTechnical(e.target.checked)} />
          Include technical info (browser, route) — helps debug issues
        </label>

        <button type="submit" disabled={!message.trim()} style={{
          padding: '8px 20px', background: 'var(--primary)', color: 'white',
          border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
        }}>
          Send Feedback
        </button>
      </form>
    </div>
  )
}
