/**
 * types.ts — Madrasah Portal types (multi-tenant)
 */

export type OrgRole = 'owner' | 'admin' | 'teacher' | 'assistant' | 'student' | 'parent'
export type SubscriptionStatus = 'trial' | 'active' | 'suspended' | 'cancelled'
export type ClassStatus = 'active' | 'archived'
export type SubmissionStatus = 'pending-review' | 'approved' | 'retry' | 'auto-approved'
export type AuditAction = 'role-change' | 'student-removed' | 'assignment-change' | 'feedback-edit' | 'settings-change'

export interface Organisation {
  id: string
  name: string
  slug: string
  ownerId: string
  subscriptionStatus: SubscriptionStatus
  settings: {
    maxStudents: number
    maxClasses: number
    allowSelfAssessment: boolean
    requireTeacherApproval: boolean
  }
  createdAt: string
}

export interface OrgMember {
  id: string
  organisationId: string
  userId: string | null
  displayName: string
  email: string
  role: OrgRole
  joinedAt: string
}

export interface Class {
  id: string
  organisationId: string
  name: string
  teacherId: string
  academicPeriod: string
  status: ClassStatus
  createdAt: string
}

export interface ClassStudent {
  classId: string
  studentId: string
  joinedAt: string
  active: boolean
}

export interface MadrasahAssignment {
  id: string
  organisationId: string
  classId: string
  teacherId: string
  title: string
  type: 'new-memorisation' | 'revision' | 'recording' | 'teacher-test' | 'similar-ayah'
  surahStart: number
  ayahStart: number
  surahEnd: number | null
  ayahEnd: number | null
  dueDate: string | null
  minAttempts: number
  minAccuracy: number
  createdAt: string
}

export interface StudentSubmission {
  id: string
  assignmentId: string
  studentId: string
  transcript: string
  accuracy: number | null
  autoResult: 'automated-assistance' | null
  teacherReview: {
    reviewedAt: string | null
    reviewedBy: string | null
    approved: boolean | null
    comment: string
    accuracyOverride: number | null
  }
  status: SubmissionStatus
  createdAt: string
}

export interface AuditLog {
  id: string
  organisationId: string
  action: AuditAction
  performedBy: string
  targetUserId: string | null
  details: string
  createdAt: string
}

export function createOrganisation(name: string, ownerId: string, slug: string): Organisation {
  return {
    id: `org-${Date.now()}`,
    name,
    slug,
    ownerId,
    subscriptionStatus: 'trial',
    settings: { maxStudents: 30, maxClasses: 5, allowSelfAssessment: true, requireTeacherApproval: true },
    createdAt: new Date().toISOString(),
  }
}
