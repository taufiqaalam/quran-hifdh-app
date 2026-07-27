'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import type { TeacherState, TeacherContext, TeacherPreference } from '@/lib/teacher/types'
import { getTeacherMessage } from '@/lib/teacher/messages'
import { getTeacherPreferences, saveTeacherPreferences } from '@/lib/teacher/preferences'
import { getStats, getStreak } from '@/lib/store'

// ---------- props ----------

interface VirtualTeacherProps {
  /** Which state the teacher should display */
  state: TeacherState
  /** Extra context derived from the current page / session */
  contextOverride?: Partial<TeacherContext>
  /** Override for teacher preferences (e.g. from settings UI) */
  prefsOverride?: TeacherPreference
  /** If true the teacher will not animate (e.g. during recording) */
  noAnimation?: boolean
  /** Whether the teacher has a 'begin lesson' action */
  showAction?: boolean
  /** Label for the action button */
  actionLabel?: string
  /** Callback when action button is clicked */
  onAction?: () => void
  /** Additional CSS class */
  className?: string
}

// ---------- helpers ----------

function buildContext(override?: Partial<TeacherContext>): TeacherContext {
  const s = getStats()
  const streak = getStreak()
  const today = new Date().toISOString().split('T')[0]

  // Calculate ayat reviewed today from localStorage
  let ayatToday = 0
  try {
    const raw = localStorage.getItem('quran-sessions')
    if (raw) {
      const sessions = JSON.parse(raw)
      ayatToday = sessions
        .filter((ses: any) => ses.date?.startsWith(today))
        .reduce((sum: number, ses: any) => sum + (ses.ayatReviewed || 0), 0)
    }
  } catch { /* ignore */ }

  // Calculate days since last activity
  let daysSince = 999
  try {
    const raw = localStorage.getItem('quran-sessions')
    if (raw) {
      const sessions = JSON.parse(raw)
      if (sessions.length > 0) {
        const lastDate = new Date(sessions[sessions.length - 1].date)
        daysSince = Math.floor((Date.now() - lastDate.getTime()) / 86400000)
      }
    }
  } catch { /* ignore */ }

  const base: TeacherContext = {
    userName: null,
    streak,
    lastSurahId: null,
    lastAyahNumber: null,
    lastAccuracy: null,
    ayatCompletedToday: ayatToday,
    weakAyahCount: s.needReview,
    daysSinceLastActivity: daysSince,
    totalMemorised: s.memorised,
    averageAccuracy: s.averageAccuracy,
    totalSessions: 0,
  }

  return { ...base, ...override }
}

// ---------- avatar state indicator ----------

function avatarEmoji(state: TeacherState): string {
  switch (state) {
    case 'welcome':
    case 'ready_to_begin':
    case 'returning_after_absence':
      return '🍃'
    case 'listening':
      return '👂'
    case 'processing':
      return '🤔'
    case 'correct':
    case 'daily_goal_complete':
      return '🌟'
    case 'minor_mistakes':
      return '📖'
    case 'needs_practice':
      return '💪'
    case 'session_complete':
      return '🎉'
  }
}

function avatarGlowClass(state: TeacherState): string {
  if (state === 'correct' || state === 'daily_goal_complete' || state === 'session_complete') return 'teacher-glow-success'
  if (state === 'needs_practice' || state === 'minor_mistakes') return 'teacher-glow-attention'
  if (state === 'welcome' || state === 'ready_to_begin') return 'teacher-glow-welcome'
  return ''
}

// ---------- component ----------

export default function VirtualTeacher({
  state,
  contextOverride,
  prefsOverride,
  noAnimation = false,
  showAction = false,
  actionLabel,
  onAction,
  className = '',
}: VirtualTeacherProps) {
  const [minimised, setMinimised] = useState(false)
  const [prefs, setPrefs] = useState<TeacherPreference>(prefsOverride || getTeacherPreferences())
  const [showSettings, setShowSettings] = useState(false)
  const bubbleRef = useRef<HTMLDivElement>(null)

  // Derive context once per render
  const ctx = buildContext(contextOverride)
  const message = getTeacherMessage(state, ctx, prefs.teacherName)

  // Idle pulse animation state
  const idleAnim = prefs.animationsEnabled && !noAnimation && state !== 'listening' && state !== 'processing'

  const handleToggle = useCallback(() => {
    setMinimised((m) => !m)
  }, [])

  const handleSettingsToggle = useCallback(() => {
    setShowSettings((s) => !s)
  }, [])

  const handleEnabledToggle = useCallback(() => {
    const next = { ...prefs, enabled: !prefs.enabled }
    setPrefs(next)
    saveTeacherPreferences(next)
  }, [prefs])

  const handleNameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = { ...prefs, teacherName: e.target.value }
      setPrefs(next)
      saveTeacherPreferences(next)
    },
    [prefs]
  )

  const handleGuidanceChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const next = { ...prefs, guidanceLevel: e.target.value as 'minimal' | 'normal' | 'detailed' }
      setPrefs(next)
      saveTeacherPreferences(next)
    },
    [prefs]
  )

  const handleAnimToggle = useCallback(() => {
    const next = { ...prefs, animationsEnabled: !prefs.animationsEnabled }
    setPrefs(next)
    saveTeacherPreferences(next)
  }, [prefs])

  if (!prefs.enabled) {
    return (
      <div className={className} style={{ textAlign: 'right', padding: 4 }}>
        <button
          onClick={handleEnabledToggle}
          aria-label="Enable teacher"
          title="Enable teacher"
          style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '6px 12px', cursor: 'pointer',
            fontSize: 13, color: 'var(--text-dim)',
          }}
        >
          🍃 Enable Teacher
        </button>
      </div>
    )
  }

  if (minimised) {
    return (
      <div className={className} style={{ textAlign: 'right', padding: 4 }}>
        <button
          onClick={handleToggle}
          aria-label="Show teacher"
          title="Show teacher"
          style={{
            width: 50, height: 50, borderRadius: '50%',
            border: '2px solid var(--primary)', background: 'var(--primary-light)',
            cursor: 'pointer', fontSize: 22, lineHeight: 1,
          }}
        >
          {avatarEmoji(state)}
        </button>
        <button
          onClick={handleEnabledToggle}
          aria-label="Disable teacher"
          title="Disable teacher"
          style={{
            display: 'block', margin: '4px auto 0',
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 11, color: 'var(--text-dim)',
          }}
        >
          ✕ Disable
        </button>
      </div>
    )
  }

  return (
    <div
      className={`virtual-teacher ${className}`}
      role="region"
      aria-label="Virtual Hifdh Teacher"
      style={{
        position: 'relative',
        maxWidth: 420,
        marginBottom: 16,
      }}
    >
      {/* Settings panel */}
      {showSettings && (
        <div
          style={{
            background: 'var(--card-bg)', border: '1px solid var(--border)',
            borderRadius: 10, padding: 16, marginBottom: 12,
            fontSize: 13, display: 'flex', flexDirection: 'column', gap: 10,
          }}
          role="dialog"
          aria-label="Teacher settings"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Teacher Settings</strong>
            <button onClick={handleSettingsToggle} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--text-dim)' }}>
              ✕
            </button>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={prefs.enabled} onChange={handleEnabledToggle} />
            Enable teacher
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ minWidth: 60 }}>Name:</span>
            <input
              type="text"
              value={prefs.teacherName}
              onChange={handleNameChange}
              maxLength={20}
              style={{
                flex: 1, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
                background: 'var(--background)', color: 'var(--foreground)', fontSize: 13,
              }}
              aria-label="Teacher name"
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ minWidth: 60 }}>Guidance:</span>
            <select
              value={prefs.guidanceLevel}
              onChange={handleGuidanceChange}
              style={{
                flex: 1, padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)',
                background: 'var(--background)', color: 'var(--foreground)', fontSize: 13,
              }}
              aria-label="Guidance level"
            >
              <option value="minimal">Minimal</option>
              <option value="normal">Normal</option>
              <option value="detailed">Detailed</option>
            </select>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" checked={prefs.animationsEnabled} onChange={handleAnimToggle} />
            Enable animations
          </label>
          <div style={{ fontSize: 11, color: 'var(--text-dim)', fontStyle: 'italic' }}>
            Sound is not yet available.
          </div>
        </div>
      )}

      {/* Main teacher card */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 12,
        }}
      >
        {/* Avatar column */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
          <div
            className={`teacher-avatar ${avatarGlowClass(state)} ${idleAnim ? 'teacher-idle' : ''}`}
            aria-hidden="true"
            style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--primary), var(--secondary))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, lineHeight: 1, userSelect: 'none',
              transition: 'transform 0.3s',
            }}
          >
            {avatarEmoji(state)}
          </div>
          <span
            style={{
              fontSize: 11, fontWeight: 700, marginTop: 4,
              color: 'var(--primary)', whiteSpace: 'nowrap',
            }}
          >
            {prefs.teacherName}
          </span>
        </div>

        {/* Speech bubble */}
        <div
          ref={bubbleRef}
          className="teacher-bubble"
          style={{
            flex: 1,
            background: 'var(--card-bg)',
            border: '1px solid var(--border)',
            borderRadius: '12px 12px 12px 2px',
            padding: '12px 16px',
            fontSize: 14,
            lineHeight: 1.5,
            color: 'var(--foreground)',
            position: 'relative',
          }}
        >
          <p style={{ margin: 0 }}>{message}</p>

          {/* Actions row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 6 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {showAction && onAction && (
                <button
                  onClick={onAction}
                  style={{
                    background: 'var(--primary)', color: 'white', border: 'none',
                    borderRadius: 6, padding: '6px 16px', cursor: 'pointer',
                    fontSize: 13, fontWeight: 600,
                  }}
                >
                  {actionLabel || 'Begin'}
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={handleSettingsToggle}
                aria-label="Teacher settings"
                title="Settings"
                style={{
                  background: 'none', border: '1px solid transparent',
                  borderRadius: 4, padding: '2px 6px', cursor: 'pointer',
                  fontSize: 14, color: 'var(--text-dim)', lineHeight: 1,
                }}
              >
                ⚙
              </button>
              <button
                onClick={handleToggle}
                aria-label="Minimise teacher"
                title="Minimise"
                style={{
                  background: 'none', border: '1px solid transparent',
                  borderRadius: 4, padding: '2px 6px', cursor: 'pointer',
                  fontSize: 14, color: 'var(--text-dim)', lineHeight: 1,
                }}
              >
                —
              </button>
              <button
                onClick={handleEnabledToggle}
                aria-label="Disable teacher"
                title="Disable"
                style={{
                  background: 'none', border: '1px solid transparent',
                  borderRadius: 4, padding: '2px 6px', cursor: 'pointer',
                  fontSize: 14, color: 'var(--text-dim)', lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
