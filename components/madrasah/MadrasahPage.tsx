'use client'

import { useState, useEffect } from 'react'
import {
  getOrganisation, saveOrganisation, getMembers, addMember,
  getClasses, addClass,
  getAssignments, addAssignment, getSubmissions, updateSubmission,
  importStudentsCSV,
} from '@/lib/madrasah/store'
import { createOrganisation } from '@/lib/madrasah/types'
import type {
  Organisation,
  OrgMember,
  Class,
  ClassStudent,
  MadrasahAssignment,
  StudentSubmission,
} from '@/lib/madrasah/types'
import Link from 'next/link'

export default function MadrasahPage() {
  const [org, setOrg] = useState<Organisation | null>(null)
  const [members, setMembers] = useState<OrgMember[]>([])
  const [classes, setClasses] = useState<Class[]>([])
  const [tab, setTab] = useState<'setup' | 'dashboard' | 'classes' | 'assignments' | 'review' | 'reports'>('setup')
  const [orgName, setOrgName] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const o = getOrganisation()
      if (o) {
        setOrg(o)
        setMembers(getMembers())
        setClasses(getClasses())
        setTab('dashboard')
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  function handleCreate() {
    if (!orgName) return
    const o = createOrganisation(orgName, 'default-user', orgName.toLowerCase().replace(/\s+/g, '-'))
    saveOrganisation(o)
    const owner: OrgMember = { id: 'owner-1', organisationId: o.id, userId: 'default-user', displayName: orgName, email: '', role: 'owner', joinedAt: new Date().toISOString() }
    addMember(owner)
    setOrg(o)
    setMembers([owner])
    setClasses([])
    setTab('dashboard')
  }

  if (!org) {
    return (
      <div style={{ maxWidth: 500, margin: '40px auto', padding: 24, background: 'var(--card-bg)', borderRadius: 12, border: '1px solid var(--border)' }}>
        <h1 style={{ fontSize: 30, fontWeight: 700, marginBottom: 8 }}>Madrasah portal</h1>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 20 }}>Create an organisation to manage classes, teachers, and students.</p>
        <input value={orgName} onChange={e => setOrgName(e.target.value)} placeholder="Organisation name (e.g. Noor Academy)"
          style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)', fontSize: 14, marginBottom: 12, background: 'var(--background)', color: 'var(--foreground)' }} />
        <button onClick={handleCreate} disabled={!orgName}
          style={{ width: '100%', padding: 12, background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          Create Organisation
        </button>
      </div>
    )
  }

  const students = members.filter(m => m.role === 'student')
  const submissions = getSubmissions()
  const pendingReview = submissions.filter(s => s.status === 'pending-review' || s.status === 'auto-approved')

  const tabs = [
    { key: 'dashboard' as const, label: 'Dashboard' },
    { key: 'classes' as const, label: 'Classes' },
    { key: 'assignments' as const, label: 'Assignments' },
    { key: 'review' as const, label: `Review (${pendingReview.length})` },
    { key: 'reports' as const, label: 'Reports' },
  ]

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <Link href="/" style={{ color: 'var(--primary)', textDecoration: 'none', fontSize: 14, marginBottom: 16, display: 'block' }}>← Dashboard</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h1 style={{ fontSize: 30, fontWeight: 700 }}>{org.name}</h1>
        <span style={{ fontSize: 12, padding: '2px 10px', borderRadius: 10, background: 'var(--primary-light)', color: 'var(--primary)' }}>
          {org.subscriptionStatus} · {students.length} students
        </span>
      </div>

      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 8, flexWrap: 'wrap' }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            style={{ padding: '6px 16px', borderRadius: 6, border: 'none', background: tab === t.key ? 'var(--primary)' : 'transparent', color: tab === t.key ? 'white' : 'var(--foreground)', fontWeight: tab === t.key ? 600 : 400, cursor: 'pointer', fontSize: 13 }}>
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && <p style={{ color: 'var(--success)', fontSize: 13, marginBottom: 12 }}>{statusMsg}</p>}

      {tab === 'dashboard' && (
        <DashboardTab org={org} classes={classes} members={members} submissions={submissions} />
      )}
      {tab === 'classes' && (
        <ClassesTab org={org} classes={classes} members={members} setClasses={setClasses} setStatusMsg={setStatusMsg} />
      )}
      {tab === 'assignments' && (
        <AssignmentsTab org={org} members={members} classes={classes} assignments={getAssignments()} setStatusMsg={setStatusMsg} />
      )}
      {tab === 'review' && (
        <ReviewTab submissions={submissions} members={members} assignments={getAssignments()} />
      )}
      {tab === 'reports' && (
        <ReportsTab org={org} members={members} classes={classes} assignments={getAssignments()} submissions={submissions} />
      )}
    </div>
  )
}

// ---------- Dashboard ----------
function DashboardTab({ classes, members, submissions }: { org: Organisation; classes: Class[]; members: OrgMember[]; submissions: StudentSubmission[] }) {
  const students = members.filter(m => m.role === 'student')
  const teachers = members.filter(m => m.role === 'teacher')
  const pending = submissions.filter(s => s.status === 'pending-review')
  const approved = submissions.filter(s => s.status === 'approved')
  const activeClasses = classes.filter(c => c.status === 'active')
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
        <MiniStat label="Active Classes" value={String(activeClasses.length)} />
        <MiniStat label="Students" value={String(students.length)} />
        <MiniStat label="Teachers" value={String(teachers.length)} />
        <MiniStat label="Pending Review" value={String(pending.length)} color={pending.length > 0 ? 'var(--warning)' : undefined} />
        <MiniStat label="Approved" value={String(approved.length)} color="var(--success)" />
      </div>
      {students.length === 0 && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', textAlign: 'center', color: 'var(--text-dim)' }}>
          <p style={{ marginBottom: 8 }}>No students yet. Go to Classes to create a class and import students.</p>
        </div>
      )}
      {teachers.length === 0 && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', textAlign: 'center', color: 'var(--text-dim)' }}>
          <p style={{ marginBottom: 8 }}>Add teachers in the Classes tab.</p>
        </div>
      )}
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ background: 'var(--card-bg)', borderRadius: 10, padding: 16, border: '1px solid var(--border)', textAlign: 'center' }}>
      <div style={{ fontSize: 22, fontWeight: 800, color: color || 'var(--foreground)' }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{label}</div>
    </div>
  )
}

// ---------- Classes ----------
function ClassesTab({
  org,
  classes,
  members,
  setClasses,
  setStatusMsg,
}: {
  org: Organisation
  classes: Class[]
  members: OrgMember[]
  setClasses: (classes: Class[]) => void
  setStatusMsg: (message: string) => void
}) {
  const [newClassName, setNewClassName] = useState('')
  const [newTeacherId, setNewTeacherId] = useState('')
  const [csvText, setCsvText] = useState('')
  const [selectedClass, setSelectedClass] = useState<string | null>(null)
  const [newStaffName, setNewStaffName] = useState('')
  const [newStaffRole, setNewStaffRole] = useState<'teacher' | 'assistant'>('teacher')

  function handleAddClass() {
    if (!newClassName) return
    const c: Class = { id: `class-${Date.now()}`, organisationId: org.id, name: newClassName, teacherId: newTeacherId || 'none', academicPeriod: new Date().toISOString().split('T')[0], status: 'active', createdAt: new Date().toISOString() }
    addClass(c)
    setClasses(getClasses())
    setNewClassName('')
    setStatusMsg(`Class "${c.name}" created.`)
  }

  function handleImport() {
    if (!csvText || !selectedClass) return
    const count = importStudentsCSV(csvText, selectedClass, org.id)
    setCsvText('')
    setStatusMsg(`${count} students imported.`)
  }

  function handleAddStaff() {
    if (!newStaffName) return
    addMember({
      id: `staff-${Date.now()}`, organisationId: org.id, userId: null, displayName: newStaffName, email: '', role: newStaffRole, joinedAt: new Date().toISOString(),
    })
    setNewStaffName('')
    setStatusMsg(`Added ${newStaffRole}: ${newStaffName}`)
  }

  const teachers = members.filter((m: OrgMember) => m.role === 'teacher' || m.role === 'assistant')
  const students = members.filter((m: OrgMember) => m.role === 'student')
  const enrolments = JSON.parse(localStorage.getItem('quran-madrasah-enrolments') || '[]')

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      {/* Add staff */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>👤 Add Teacher / Assistant</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={newStaffName} onChange={e => setNewStaffName(e.target.value)} placeholder="Name" style={{ flex: 1, padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)' }} />
          <select value={newStaffRole} onChange={e => setNewStaffRole(e.target.value as 'teacher' | 'assistant')} style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)' }}>
            <option value="teacher">Teacher</option>
            <option value="assistant">Assistant</option>
          </select>
          <button onClick={handleAddStaff} style={{ padding: '8px 16px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Add</button>
        </div>
        {teachers.length > 0 && (
          <div style={{ marginTop: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {teachers.map((t: OrgMember) => (
              <span key={t.id} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 10, background: 'var(--hover)' }}>{t.displayName} ({t.role})</span>
            ))}
          </div>
        )}
      </div>

      {/* Create class */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>📚 Create Class</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={newClassName} onChange={e => setNewClassName(e.target.value)} placeholder="Class name (e.g. Hifdh Level 1)" style={{ flex: 1, padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)' }} />
          <select value={newTeacherId} onChange={e => setNewTeacherId(e.target.value)} style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)' }}>
            <option value="">No teacher</option>
            {teachers.map((t: OrgMember) => <option key={t.id} value={t.id}>{t.displayName}</option>)}
          </select>
          <button onClick={handleAddClass} style={{ padding: '8px 16px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Create</button>
        </div>
      </div>

      {/* Import students */}
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>📥 Import Students (CSV)</h3>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <select value={selectedClass || ''} onChange={e => setSelectedClass(e.target.value)} style={{ flex: 1, padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)' }}>
            <option value="">Select class...</option>
            {classes.map((c: Class) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <textarea value={csvText} onChange={e => setCsvText(e.target.value)} placeholder="StudentName,email (optional)&#10;Aisha Alamsyah&#10;Fatima Rahman&#10;Yusuf Khan" rows={4}
          style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', color: 'var(--foreground)', marginBottom: 8 }} />
        <button onClick={handleImport} disabled={!csvText || !selectedClass} style={{ padding: '8px 16px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Import</button>
        <p style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 6 }}>One student per line. Format: Name,email (optional)</p>
      </div>

      {/* Class list */}
      {classes.map((c: Class) => {
        const classStudents = (enrolments as ClassStudent[]).filter(enrolment => enrolment.classId === c.id)
        return (
          <div key={c.id} style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong style={{ fontSize: 15 }}>{c.name}</strong>
              <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{classStudents.length} students · {c.status}</span>
            </div>
            {classStudents.length > 0 ? (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {classStudents.slice(0, 10).map(enrolment => {
                  const student = students.find((member: OrgMember) => member.id === enrolment.studentId)
                  return <span key={enrolment.studentId} style={{ fontSize: 12, padding: '4px 10px', borderRadius: 10, background: 'var(--hover)' }}>{student?.displayName || 'Unknown'}</span>
                })}
                {classStudents.length > 10 && <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>+{classStudents.length - 10} more</span>}
              </div>
            ) : <p style={{ fontSize: 12, color: 'var(--text-dim)' }}>No students enrolled.</p>}
          </div>
        )
      })}
    </div>
  )
}

// ---------- Assignments ----------
function AssignmentsTab({
  org,
  classes,
  assignments,
  setStatusMsg,
}: {
  org: Organisation
  members: OrgMember[]
  classes: Class[]
  assignments: MadrasahAssignment[]
  setStatusMsg: (message: string) => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<{
    classId: string
    title: string
    type: MadrasahAssignment['type']
    surahStart: number
    ayahStart: number
    dueDate: string
    minAttempts: number
    minAccuracy: number
  }>({
    classId: '',
    title: '',
    type: 'new-memorisation',
    surahStart: 78,
    ayahStart: 1,
    dueDate: '',
    minAttempts: 3,
    minAccuracy: 80,
  })

  function handleCreate() {
    addAssignment({ id: `ass-${Date.now()}`, organisationId: org.id, classId: form.classId, teacherId: 'default-user', title: form.title || 'Memorisation', type: form.type, surahStart: form.surahStart, ayahStart: form.ayahStart, surahEnd: null, ayahEnd: null, dueDate: form.dueDate || null, minAttempts: form.minAttempts, minAccuracy: form.minAccuracy, createdAt: new Date().toISOString() })
    setShowForm(false)
    setStatusMsg('Assignment created.')
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Assignments ({assignments.length})</h2>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '6px 16px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>+ New</button>
      </div>
      {showForm && (
        <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)', marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label style={{ fontSize: 13 }}>Class <select value={form.classId} onChange={e => setForm({ ...form, classId: e.target.value })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', marginTop: 4 }}>
              <option value="">Select...</option>
              {classes.map(classItem => <option key={classItem.id} value={classItem.id}>{classItem.name}</option>)}
            </select></label>
            <label style={{ fontSize: 13 }}>Type <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value as MadrasahAssignment['type'] })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', marginTop: 4 }}>
              <option value="new-memorisation">New Memorisation</option>
              <option value="revision">Revision</option>
              <option value="teacher-test">Teacher Test</option>
              <option value="similar-ayah">Similar Ayah Drill</option>
            </select></label>
            <label style={{ fontSize: 13 }}>Surah <input type="number" value={form.surahStart} onChange={e => setForm({ ...form, surahStart: +e.target.value || 78 })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', marginTop: 4 }} /></label>
            <label style={{ fontSize: 13 }}>Ayah <input type="number" value={form.ayahStart} onChange={e => setForm({ ...form, ayahStart: +e.target.value || 1 })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', marginTop: 4 }} /></label>
            <label style={{ fontSize: 13 }}>Due Date <input type="date" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', marginTop: 4 }} /></label>
            <label style={{ fontSize: 13 }}>Min Accuracy % <input type="number" value={form.minAccuracy} onChange={e => setForm({ ...form, minAccuracy: +e.target.value || 80 })} style={{ width: '100%', padding: 6, borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, background: 'var(--background)', marginTop: 4 }} /></label>
          </div>
          <button onClick={handleCreate} style={{ marginTop: 12, padding: '8px 20px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Create Assignment</button>
        </div>
      )}
      {assignments.map((a: MadrasahAssignment) => {
        const cls = classes.find((c: Class) => c.id === a.classId)
        return (
          <div key={a.id} style={{ padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card-bg)', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><strong style={{ fontSize: 14 }}>{a.title}</strong><span style={{ fontSize: 12, color: 'var(--text-dim)', marginLeft: 8 }}>{a.type} · Surah {a.surahStart}:{a.ayahStart}{a.dueDate ? ` · Due ${a.dueDate}` : ''}</span></div>
            <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{cls?.name || 'Unassigned'}</span>
          </div>
        )
      })}
    </div>
  )
}

// ---------- Review ----------
function ReviewTab({
  submissions,
  members,
}: {
  submissions: StudentSubmission[]
  members: OrgMember[]
  assignments: MadrasahAssignment[]
}) {
  const pending = submissions.filter((s: StudentSubmission) => s.status === 'pending-review' || s.status === 'auto-approved')
  const [selected, setSelected] = useState<StudentSubmission | null>(null)
  const [comment, setComment] = useState('')

  function handleApprove(id: string) {
    updateSubmission(id, { status: 'approved', teacherReview: { reviewedAt: new Date().toISOString(), reviewedBy: 'default-teacher', approved: true, comment: comment || 'Approved.', accuracyOverride: null } })
    setSelected(null)
    setComment('')
  }

  function handleRetry(id: string) {
    updateSubmission(id, { status: 'retry', teacherReview: { reviewedAt: new Date().toISOString(), reviewedBy: 'default-teacher', approved: false, comment: comment || 'Please retry.', accuracyOverride: null } })
    setSelected(null)
    setComment('')
  }

  if (selected) {
    const student = members.find((m: OrgMember) => m.id === selected.studentId)
    return (
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 24, border: '1px solid var(--border)' }}>
        <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontSize: 13, marginBottom: 12 }}>← Back to queue</button>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Submission Review</h3>
        <p style={{ fontSize: 13, color: 'var(--text-dim)', marginBottom: 12 }}>Student: {student?.displayName || 'Unknown'} · {new Date(selected.createdAt).toLocaleDateString()}</p>
        <div style={{ background: 'var(--hover)', borderRadius: 8, padding: 16, marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 4 }}>Transcript</div>
          <div className="quran-text" style={{ fontSize: 20, direction: 'rtl' }}>{selected.transcript || '(No transcript)'}</div>
        </div>
        <div style={{ marginBottom: 12 }}>
          <span style={{ fontSize: 12 }}>Automated accuracy: </span>
          <span style={{ fontWeight: 700, color: (selected.accuracy ?? 0) >= 80 ? 'var(--success)' : 'var(--warning)' }}>{selected.accuracy ?? 'N/A'}%</span>
          <span style={{ fontSize: 11, color: 'var(--text-dim)', marginLeft: 8 }}>(automated assistance — not final teacher judgement)</span>
        </div>
        <textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Teacher feedback..."
          rows={3} style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', fontSize: 13, marginBottom: 12, background: 'var(--background)', color: 'var(--foreground)' }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => handleApprove(selected.id)} style={{ padding: '8px 20px', background: 'var(--success)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>✅ Approve</button>
          <button onClick={() => handleRetry(selected.id)} style={{ padding: '8px 20px', background: 'var(--warning)', color: 'white', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>🔄 Retry</button>
        </div>
      </div>
    )
  }

  if (pending.length === 0) return <p style={{ color: 'var(--text-dim)' }}>No submissions awaiting review.</p>

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {pending.map((s: StudentSubmission) => {
        const student = members.find((m: OrgMember) => m.id === s.studentId)
        return (
          <button key={s.id} onClick={() => setSelected(s)} style={{ textAlign: 'left', padding: '12px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--card-bg)', cursor: 'pointer', width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <strong style={{ fontSize: 14 }}>{student?.displayName || 'Unknown'}</strong>
              <span style={{ fontSize: 12, color: 'var(--text-dim)', marginLeft: 8 }}>{new Date(s.createdAt).toLocaleDateString()}</span>
            </div>
            <span style={{ fontSize: 12, padding: '2px 8px', borderRadius: 10, background: 'var(--warning-bg)', color: 'var(--warning)' }}>
              {s.accuracy ?? 'N/A'}% auto · {s.status}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ---------- Reports ----------
function ReportsTab({
  members,
  submissions,
}: {
  org: Organisation
  members: OrgMember[]
  classes: Class[]
  assignments: MadrasahAssignment[]
  submissions: StudentSubmission[]
}) {
  const students = members.filter((m: OrgMember) => m.role === 'student')
  const approved = submissions.filter((s: StudentSubmission) => s.status === 'approved')
  const avgAccuracy = approved.length > 0 ? Math.round(approved.reduce((s: number, sub: StudentSubmission) => s + (sub.accuracy ?? 0), 0) / approved.length) : 0

  function handleExport() {
    const rows = students.map((s: OrgMember) => {
      const sSubs = submissions.filter((sub: StudentSubmission) => sub.studentId === s.id)
      const sApproved = sSubs.filter((sub: StudentSubmission) => sub.status === 'approved').length
      return `${s.displayName},${sSubs.length},${sApproved}`
    })
    const csv = ['Name,Total Submissions,Approved', ...rows, `,Avg Accuracy,${avgAccuracy}%`].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `madrasah-report-${new Date().toISOString().split('T')[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Reports</h2>
        <button onClick={handleExport} style={{ padding: '6px 16px', background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, cursor: 'pointer' }}>
          ⬇ Export CSV
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginBottom: 20 }}>
        <MiniStat label="Total Students" value={String(students.length)} />
        <MiniStat label="Submissions" value={String(submissions.length)} />
        <MiniStat label="Approved" value={String(approved.length)} color="var(--success)" />
        <MiniStat label="Avg Accuracy" value={`${avgAccuracy}%`} />
      </div>
      <div style={{ background: 'var(--card-bg)', borderRadius: 12, padding: 20, border: '1px solid var(--border)' }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Student Progress</h3>
        {students.map((s: OrgMember) => {
          const sSubs = submissions.filter((sub: StudentSubmission) => sub.studentId === s.id)
          const sApproved = sSubs.filter((sub: StudentSubmission) => sub.status === 'approved').length
          const sAvg = sSubs.length > 0 ? Math.round(sSubs.reduce((sum: number, sub: StudentSubmission) => sum + (sub.accuracy ?? 0), 0) / sSubs.length) : 0
          return (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
              <span>{s.displayName}</span>
              <span style={{ color: 'var(--text-dim)' }}>{sSubs.length} submissions · {sApproved} approved · {sAvg}% avg</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
