/**
 * store.ts — Madrasah Portal persistence (localStorage, designed for Supabase migration)
 */

import type {
  Organisation, OrgMember, Class, ClassStudent, MadrasahAssignment,
  StudentSubmission, AuditLog, AuditAction
} from './types'

const ORG_KEY = 'quran-madrasah-org'
const MEMBERS_KEY = 'quran-madrasah-members'
const CLASSES_KEY = 'quran-madrasah-classes'
const ENROLMENTS_KEY = 'quran-madrasah-enrolments'
const ASSIGNMENTS_KEY = 'quran-madrasah-assignments'
const SUBMISSIONS_KEY = 'quran-madrasah-submissions'
const AUDIT_KEY = 'quran-madrasah-audit'

// Generic helpers
function getStore<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)) } catch { return fallback }
}
function setStore<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data))
}

// ----- Org -----
export function getOrganisation(): Organisation | null { return getStore<Organisation | null>(ORG_KEY, null) }
export function saveOrganisation(org: Organisation): void { setStore(ORG_KEY, org) }

// ----- Members -----
export function getMembers(): OrgMember[] { return getStore<OrgMember[]>(MEMBERS_KEY, []) }
export function saveMembers(m: OrgMember[]): void { setStore(MEMBERS_KEY, m) }
export function addMember(m: OrgMember): void { const all = getMembers(); all.push(m); saveMembers(all) }
export function removeMember(id: string): void { saveMembers(getMembers().filter(m => m.id !== id)) }

// ----- Classes -----
export function getClasses(): Class[] { return getStore<Class[]>(CLASSES_KEY, []) }
export function saveClasses(c: Class[]): void { setStore(CLASSES_KEY, c) }
export function addClass(c: Class): void { const all = getClasses(); all.push(c); saveClasses(all) }

// ----- Enrolments -----
export function getEnrolments(): ClassStudent[] { return getStore<ClassStudent[]>(ENROLMENTS_KEY, []) }
export function saveEnrolments(e: ClassStudent[]): void { setStore(ENROLMENTS_KEY, e) }
export function addEnrolment(e: ClassStudent): void { const all = getEnrolments(); all.push(e); saveEnrolments(all) }
export function removeStudentFromClass(classId: string, studentId: string): void {
  saveEnrolments(getEnrolments().filter(e => !(e.classId === classId && e.studentId === studentId)))
}

// ----- Assignments -----
export function getAssignments(): MadrasahAssignment[] { return getStore<MadrasahAssignment[]>(ASSIGNMENTS_KEY, []) }
export function saveAssignments(a: MadrasahAssignment[]): void { setStore(ASSIGNMENTS_KEY, a) }
export function addAssignment(a: MadrasahAssignment): void { const all = getAssignments(); all.push(a); saveAssignments(all) }

// ----- Submissions -----
export function getSubmissions(): StudentSubmission[] { return getStore<StudentSubmission[]>(SUBMISSIONS_KEY, []) }
export function saveSubmissions(s: StudentSubmission[]): void { setStore(SUBMISSIONS_KEY, s) }
export function addSubmission(s: StudentSubmission): void { const all = getSubmissions(); all.push(s); saveSubmissions(all) }
export function updateSubmission(id: string, updates: Partial<StudentSubmission>): void {
  const all = getSubmissions()
  const idx = all.findIndex(s => s.id === id)
  if (idx >= 0) { all[idx] = { ...all[idx], ...updates }; saveSubmissions(all) }
}

// ----- Audit -----
export function getAuditLogs(orgId: string): AuditLog[] {
  return getStore<AuditLog[]>(AUDIT_KEY, []).filter(l => l.organisationId === orgId)
}
export function addAuditLog(action: AuditAction, performedBy: string, orgId: string, targetUserId: string | null, details: string): void {
  const all = getStore<AuditLog[]>(AUDIT_KEY, [])
  all.push({ id: `audit-${Date.now()}`, organisationId: orgId, action, performedBy, targetUserId, details, createdAt: new Date().toISOString() })
  setStore(AUDIT_KEY, all)
}

// ----- Permissions -----
export function canViewClass(member: OrgMember | null, classTeacherId: string): boolean {
  if (!member) return false
  if (member.role === 'owner' || member.role === 'admin') return true
  if (member.role === 'teacher' || member.role === 'assistant') {
    return member.id === classTeacherId || member.userId === classTeacherId
  }
  if (member.role === 'student') return false
  return false
}

export function canCreateAssignments(member: OrgMember | null): boolean {
  return !!member && (member.role === 'owner' || member.role === 'admin' || member.role === 'teacher')
}

export function canReview(member: OrgMember | null): boolean {
  return !!member && (member.role === 'owner' || member.role === 'admin' || member.role === 'teacher' || member.role === 'assistant')
}

// ----- Bulk -----
export function importStudentsCSV(csvText: string, classId: string, orgId: string): number {
  const lines = csvText.trim().split('\n')
  let count = 0
  for (const line of lines) {
    const parts = line.split(',').map(s => s.trim())
    const name = parts[0]
    if (!name) continue
    const member: OrgMember = {
      id: `student-${Date.now()}-${count}`,
      organisationId: orgId,
      userId: null,
      displayName: name,
      email: parts[1] || '',
      role: 'student',
      joinedAt: new Date().toISOString(),
    }
    addMember(member)
    addEnrolment({ classId, studentId: member.id, joinedAt: new Date().toISOString(), active: true })
    count++
  }
  return count
}
