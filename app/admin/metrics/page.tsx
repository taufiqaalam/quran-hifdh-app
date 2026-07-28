'use client'

import { useState, useEffect } from 'react'
import { getStoredEvents, clearStoredEvents, getFunnelSummary } from '@/lib/analytics/events'
import type { AnalyticsEvent } from '@/lib/analytics/events'
import Link from 'next/link'

interface StoredFeedback {
  category?: string
  timestamp?: string
  context?: string
  message?: string
}

function getStoredFeedback(): StoredFeedback[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('quran-feedback') || '[]')
    return Array.isArray(value) ? value as StoredFeedback[] : []
  } catch {
    return []
  }
}

export default function AdminMetricsPage() {
  const [events, setEvents] = useState<AnalyticsEvent[]>([])
  const [filter, setFilter] = useState('')

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEvents(getStoredEvents()))
    return () => cancelAnimationFrame(frame)
  }, [])

  const funnel = getFunnelSummary(events)

  // Group by event name
  const eventCounts = new Map<string, number>()
  for (const e of events) {
    eventCounts.set(e.name, (eventCounts.get(e.name) || 0) + 1)
  }

  // Most common errors
  const errorEvents = events.filter(e => e.properties.errorCode)
  const errorCounts = new Map<string, number>()
  for (const e of errorEvents) {
    const code = e.properties.errorCode || 'unknown'
    errorCounts.set(code, (errorCounts.get(code) || 0) + 1)
  }

  // Return rate (unique days with app_opened)
  const uniqueDays = new Set(events.filter(e => e.name === 'app_opened').map(e => e.timestamp?.split('T')[0]))
  const returnRate = uniqueDays.size > 1 ? `${Math.round(((uniqueDays.size - 1) / Math.max(1, uniqueDays.size)) * 100)}%` : 'N/A'

  // Feedback
  const feedback = getStoredFeedback()

  const filteredEvents = filter
    ? events.filter(e => e.name.includes(filter) || e.properties.route?.includes(filter))
    : events

  const handleClear = () => {
    clearStoredEvents()
    setEvents([])
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, marginBottom: 16, display: 'block' }}>← Dashboard</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>📊 Analytics Dashboard</h1>
        <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{events.length} events recorded</span>
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>
        Privacy-safe metrics. No recordings, transcripts, or personal data.
      </p>

      {/* Funnel */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>🎯 Core Funnel</h2>
        <div style={{ display: 'flex', gap: 12, overflow: 'auto', paddingBottom: 8 }}>
          {[
            { label: 'App Opened', value: funnel.appOpened },
            { label: 'Recording Started', value: funnel.recordingStarted },
            { label: 'Recording Completed', value: funnel.recordingCompleted },
            { label: 'Transcription OK', value: funnel.transcriptionSucceeded },
            { label: 'Accuracy Checked', value: funnel.accuracyChecked },
            { label: 'Lesson Completed', value: funnel.lessonCompleted },
          ].map((step, i) => {
            const pct = funnel.appOpened > 0 ? Math.round((step.value / funnel.appOpened) * 100) : 0
            return (
              <div key={i} style={{ minWidth: 100, textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: pct > 50 ? 'var(--success)' : pct > 20 ? 'var(--warning)' : 'var(--danger)' }}>
                  {step.value}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 4 }}>{step.label}</div>
                <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: pct > 50 ? 'var(--success)' : pct > 20 ? 'var(--warning)' : 'var(--danger)', borderRadius: 2 }} />
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-dim)', marginTop: 2 }}>{pct}%</div>
              </div>
            )
          })}
        </div>
        <div style={{ marginTop: 12, fontSize: 12, color: 'var(--text-dim)' }}>
          Return rate: <strong>{returnRate}</strong> · Unique days active: <strong>{uniqueDays.size}</strong>
        </div>
      </div>

      {/* Overview stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12, marginBottom: 20 }}>
        <Stat label="Active Users" value={String(uniqueDays.size)} />
        <Stat label="Lessons Completed" value={String(funnel.lessonCompleted)} />
        <Stat label="Transcription Success" value={funnel.transcriptionSucceeded > 0 ? `${Math.round((funnel.transcriptionSucceeded / Math.max(1, funnel.transcriptionSucceeded + events.filter(e => e.name === 'transcription_failed').length)) * 100)}%` : 'N/A'} />
        <Stat label="Feedback Received" value={String(feedback.length)} />
      </div>

      {/* Top events */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 20 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Event Counts</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 6 }}>
          {Array.from(eventCounts.entries()).sort((a, b) => b[1] - a[1]).map(([name, count]) => (
            <div key={name} style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', padding: '4px 8px', background: 'var(--hover)', borderRadius: 4 }}>
              <span>{name.replace(/_/g, ' ')}</span>
              <span style={{ fontWeight: 700 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Most common errors */}
      {errorCounts.size > 0 && (
        <div style={{ background: '#fef2f2', borderRadius: 12, padding: 20, border: '1px solid #fecaca', marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12, color: '#dc2626' }}>⚠️ Most Common Errors</h2>
          {Array.from(errorCounts.entries()).sort((a, b) => b[1] - a[1]).map(([code, count]) => (
            <div key={code} style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #fecaca' }}>
              <span>{code}</span>
              <span style={{ fontWeight: 700 }}>{count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Recent feedback */}
      {feedback.length > 0 && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>💬 Recent Feedback</h2>
          {feedback.slice(-10).reverse().map((f, i) => (
            <div key={i} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 2 }}>
                [{f.category}] {f.timestamp ? new Date(f.timestamp).toLocaleDateString() : ''}
                {f.context && ` · ${f.context}`}
              </div>
              <div style={{ fontSize: 13 }}>{f.message}</div>
            </div>
          ))}
        </div>
      )}

      {/* Raw event log */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Event Log</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Filter events..."
              style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 12, background: 'var(--background)', color: 'var(--foreground)', width: 160 }} />
            <button onClick={handleClear} style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid var(--danger)', background: '#fef2f2', color: '#dc2626', fontSize: 12, cursor: 'pointer' }}>
              Clear
            </button>
          </div>
        </div>
        <div style={{ maxHeight: 300, overflow: 'auto', fontSize: 11 }}>
          {filteredEvents.slice(-100).reverse().map((e, i) => (
            <div key={i} style={{ padding: '3px 0', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8 }}>
              <span style={{ color: 'var(--text-dim)', minWidth: 80 }}>{e.timestamp?.split('T')[1]?.slice(0, 8) || ''}</span>
              <span style={{ fontWeight: 600, minWidth: 160 }}>{e.name.replace(/_/g, ' ')}</span>
              <span style={{ color: 'var(--text-dim)' }}>
                {e.properties.route && `[${e.properties.route}] `}
                {e.properties.durationBucket && `${e.properties.durationBucket} `}
                {e.properties.accuracyBucket && `${e.properties.accuracyBucket} `}
                {e.properties.errorCode && `error:${e.properties.errorCode}`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 16, border: '1px solid var(--border)', textAlign: 'center' }}>
      <div style={{ fontSize: 22, fontWeight: 800 }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{label}</div>
    </div>
  )
}
