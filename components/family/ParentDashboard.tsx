'use client'

import { useState, useEffect } from 'react'
import { getFamily, createFamily, getChildren, addChild, removeChild, updateChild, canAddChild, getAssignments, createAssignment, completeRepetition, upgradeToFamily } from '@/lib/family/store'
import { generateWeeklyReport } from '@/lib/family/report'
import type { Family, FamilyMember, Assignment, ChildType } from '@/lib/family/types'
import { getAyahProgress } from '@/lib/store'
import { getAllReviewItems } from '@/lib/review/store'
import { getStreak } from '@/lib/store'
import Link from 'next/link'
import { localDateString } from '@/lib/date'

export default function ParentDashboard() {
  const [family, setFamily] = useState<Family | null>(null)
  const [children, setChildren] = useState<FamilyMember[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [tab, setTab] = useState<'overview' | 'children' | 'assignments' | 'reports'>('overview')
  const [newChildName, setNewChildName] = useState('')
  const [newChildType, setNewChildType] = useState<ChildType>('managed')
  const [showSetup, setShowSetup] = useState(false)
  const [familyName, setFamilyName] = useState('')

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const f = getFamily()
      if (f) {
        setFamily(f)
        setChildren(getChildren())
        setAssignments(getAssignments())
      } else {
        setShowSetup(true)
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  function handleCreateFamily() {
    if (!familyName) return
    const f = createFamily('default-user', familyName)
    setFamily(f)
    setShowSetup(false)
  }

  function handleAddChild() {
    if (!newChildName || !canAddChild()) return
    const child = addChild(newChildName, newChildType)
    if (child) {
      setChildren(getChildren())
      setNewChildName('')
    }
  }

  function handleRemoveChild(id: string) {
    removeChild(id)
    setChildren(getChildren())
  }

  function handleUpgrade() {
    const f = upgradeToFamily(6)
    if (f) setFamily(f)
  }

  // Setup screen
  if (showSetup) {
    return (
      <div style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>👨‍👩‍👧‍👦</div>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Family learning</h1>
        <p style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 24 }}>
          Create a family to manage multiple children&apos;s Hifdh journeys. Each child&apos;s progress stays separate and private.
        </p>
        <input
          type="text" value={familyName} onChange={e => setFamilyName(e.target.value)}
          placeholder="Family name (e.g. Aalam Family)"
          style={{
            width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)',
            fontSize: 14, marginBottom: 12, background: 'var(--background)', color: 'var(--foreground)',
          }}
        />
        <button onClick={handleCreateFamily} disabled={!familyName} style={{
          width: '100%', padding: '12px', background: 'var(--primary)', color: 'white',
          border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
        }}>
          Create Family
        </button>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, display: 'block', marginBottom: 16 }}>← Dashboard</Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 30, fontWeight: 700 }}>{family?.familyName}</h1>
          <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>
            {family?.planType === 'free' ? 'Free plan · 1 child max' : 'Family plan'} · {children.length} child(ren)
          </p>
        </div>
        {family?.planType === 'free' && (
          <button onClick={handleUpgrade} style={{
            padding: '6px 16px', background: 'var(--primary)', color: 'white',
            border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}>
            Upgrade to Family
          </button>
        )}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
        {([{ key: 'overview', label: 'Overview' }, { key: 'children', label: 'Children' }, { key: 'assignments', label: 'Assignments' }, { key: 'reports', label: 'Reports' }] as const).map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: '6px 16px', borderRadius: 6, border: 'none',
            background: tab === t.key ? 'var(--primary)' : 'transparent',
            color: tab === t.key ? 'white' : 'var(--foreground)',
            fontWeight: tab === t.key ? 600 : 400, cursor: 'pointer', fontSize: 13,
          }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div>
          {children.length === 0 ? (
            <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)', textAlign: 'center' }}>
              <p style={{ color: 'var(--text-dim)', marginBottom: 16 }}>No children added yet. Add a child to start tracking their Hifdh journey.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 16 }}>
              {children.map(child => (
                <ChildOverviewCard key={child.id} child={child} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Children management */}
      {tab === 'children' && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Manage Children</h2>

          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input type="text" value={newChildName} onChange={e => setNewChildName(e.target.value)}
              placeholder="Child's name"
              style={{
                flex: 1, padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)',
                fontSize: 13, background: 'var(--background)', color: 'var(--foreground)',
              }}
            />
            <select value={newChildType} onChange={e => setNewChildType(e.target.value as ChildType)}
              style={{
                padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)',
                fontSize: 13, background: 'var(--background)', color: 'var(--foreground)',
              }}
            >
              <option value="managed">Managed (no email)</option>
              <option value="invited">Invited (separate account)</option>
            </select>
            <button onClick={handleAddChild} disabled={!canAddChild() || !newChildName} style={{
              padding: '8px 16px', background: 'var(--primary)', color: 'white',
              border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            }}>
              Add Child
            </button>
          </div>

          {!canAddChild() && family?.planType === 'free' && (
            <p style={{ fontSize: 12, color: 'var(--warning)', marginBottom: 12 }}>
              Free plan allows 1 child. Upgrade to Family plan for up to 6 children.
            </p>
          )}

          {children.map(child => (
            <div key={child.id} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '10px 12px', borderRadius: 8, background: 'var(--hover)', marginBottom: 8,
            }}>
              <div>
                <strong style={{ fontSize: 14 }}>{child.displayName}</strong>
                <span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 8 }}>
                  {child.childType === 'managed' ? 'Managed profile' : 'Has own account'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => updateChild(child.id, { dateOfBirth: prompt('Date of birth (YYYY-MM-DD):') || child.dateOfBirth })}
                  style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid var(--border)', background: 'var(--card-bg)', cursor: 'pointer', fontSize: 11 }}>
                  Edit
                </button>
                <button onClick={() => handleRemoveChild(child.id)}
                  style={{ padding: '4px 10px', borderRadius: 4, border: '1px solid var(--danger)', background: '#fef2f2', color: '#dc2626', cursor: 'pointer', fontSize: 11 }}>
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assignments */}
      {tab === 'assignments' && children.length > 0 && (
        <AssignmentPanel
          familyChildren={children}
          assignments={assignments}
          onNewAssignment={() => {
            setAssignments(getAssignments())
          }}
        />
      )}
      {tab === 'assignments' && children.length === 0 && (
        <p style={{ color: 'var(--text-dim)', fontSize: 14 }}>Add a child first to create assignments.</p>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <div>
          {children.map(child => (
            <div key={child.id} style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>📊 {child.displayName}&apos;s Weekly Report</h3>
              <ChildReport childName={child.displayName} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ChildOverviewCard({ child }: { child: FamilyMember }) {
  const progress = getAyahProgress()
  const streak = getStreak()
  const reviewItems = getAllReviewItems()
  const dueToday = reviewItems.filter(i => i.review.nextReviewAt && i.review.nextReviewAt <= localDateString()).length
  const weakAyat = progress.filter(p => (p.accuracy ?? 0) < 70).length

  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700 }}>{child.displayName}</h3>
        <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
          {child.childType === 'managed' ? '📋 Managed' : '📧 Has account'}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <MiniStat label="Streak" value={`${streak}d`} />
        <MiniStat label="Memorised" value={String(progress.filter(p => p.status === 'memorised').length)} />
        <MiniStat label="Due Review" value={String(dueToday)} color={dueToday > 0 ? 'var(--warning)' : undefined} />
        <MiniStat label="Weak Ayat" value={String(weakAyat)} color={weakAyat > 0 ? 'var(--danger)' : undefined} />
      </div>
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: 20, fontWeight: 800, color: color || 'var(--foreground)' }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{label}</div>
    </div>
  )
}

function AssignmentPanel({
  familyChildren,
  assignments,
  onNewAssignment,
}: {
  familyChildren: FamilyMember[]
  assignments: Assignment[]
  onNewAssignment: () => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ childId: '', surahStart: 78, ayahStart: 1, targetDate: '', repetitions: 3 })

  function handleCreate() {
    if (!form.childId) return
    createAssignment({
      id: `assign-${Date.now()}`,
      familyId: 'family',
      assignedBy: 'parent',
      assignedTo: form.childId,
      type: 'specific-ayat',
      surahStart: form.surahStart,
      ayahStart: form.ayahStart,
      surahEnd: null,
      ayahEnd: null,
      targetDate: form.targetDate || null,
      expectedRepetitions: form.repetitions,
      completedRepetitions: 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
    })
    setShowForm(false)
    onNewAssignment()
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Assignments</h2>
        <button onClick={() => setShowForm(!showForm)} style={{
          padding: '6px 16px', background: 'var(--primary)', color: 'white',
          border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
        }}>
          + New Assignment
        </button>
      </div>

      {showForm && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>New Assignment</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
            <label style={{ fontSize: 13 }}>
              Child
              <select value={form.childId} onChange={e => setForm({ ...form, childId: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)', marginTop: 4 }}>
                <option value="">Select...</option>
                {familyChildren.map(c => <option key={c.id} value={c.id}>{c.displayName}</option>)}
              </select>
            </label>
            <label style={{ fontSize: 13 }}>
              Target date
              <input type="date" value={form.targetDate} onChange={e => setForm({ ...form, targetDate: e.target.value })}
                style={{ width: '100%', padding: '8px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: 13 }}>
              Surah
              <input type="number" value={form.surahStart} onChange={e => setForm({ ...form, surahStart: parseInt(e.target.value) || 1 })}
                style={{ width: '100%', padding: '8px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)', marginTop: 4 }} />
            </label>
            <label style={{ fontSize: 13 }}>
              Expected repetitions
              <input type="number" value={form.repetitions} onChange={e => setForm({ ...form, repetitions: parseInt(e.target.value) || 1 })}
                style={{ width: '100%', padding: '8px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)', marginTop: 4 }} />
            </label>
          </div>
          <button onClick={handleCreate} style={{
            padding: '8px 20px', background: 'var(--primary)', color: 'white',
            border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer',
          }}>
            Create Assignment
          </button>
        </div>
      )}

      {assignments.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--text-dim)' }}>No assignments yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {assignments.map(a => {
            const child = familyChildren.find(c => c.id === a.assignedTo)
            return (
              <div key={a.id} style={{
                padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)',
                background: 'var(--card-bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                    Surah {a.surahStart}, Ayah {a.ayahStart} — {child?.displayName || 'Unknown'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                    {a.completedRepetitions}/{a.expectedRepetitions} repetitions · {a.status}
                    {a.targetDate && ` · Due: ${a.targetDate}`}
                  </div>
                </div>
                <button onClick={() => completeRepetition(a.id)} style={{
                  padding: '4px 12px', borderRadius: 4, border: '1px solid var(--border)',
                  background: 'var(--card-bg)', cursor: 'pointer', fontSize: 12,
                }}>
                  +1
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ChildReport({ childName }: { childName: string }) {
  const report = generateWeeklyReport(childName)
  return (
    <div style={{ fontSize: 13 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        <MiniStat label="Lessons" value={String(report.lessonsCompleted)} />
        <MiniStat label="Ayat Learned" value={String(report.ayatLearned)} />
        <MiniStat label="Revision" value={`${report.revisionCompletion}%`} />
      </div>
      <div style={{ marginBottom: 8 }}>
        <strong>Accuracy trend:</strong> {report.accuracyTrend}%
      </div>
      <div style={{ marginBottom: 8 }}>
        <strong>Strongest area:</strong> {report.strongestArea}
      </div>
      {report.areaNeedingAttention && (
        <div style={{ marginBottom: 8, color: 'var(--danger)' }}>
          <strong>Needs attention:</strong> {report.areaNeedingAttention}
        </div>
      )}
      {report.suggestedParentSupport && (
        <div style={{ padding: 10, borderRadius: 6, background: 'var(--primary-light)', marginTop: 8 }}>
          💡 {report.suggestedParentSupport}
        </div>
      )}
    </div>
  )
}

// Re-export for the AssignmentPanel
