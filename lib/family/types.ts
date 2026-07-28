/**
 * types.ts — Family Plan and Parent Dashboard types
 */

export type FamilyRole = 'owner' | 'parent' | 'child'
export type InvitationStatus = 'pending' | 'accepted' | 'declined'
export type PlanType = 'free' | 'family'
export type ChildType = 'managed' | 'invited'

export interface Family {
  id: string
  ownerUserId: string
  familyName: string
  planType: PlanType
  maxChildren: number
  createdAt: string
}

export interface FamilyMember {
  id: string
  familyId: string
  userId: string | null
  role: FamilyRole
  displayName: string
  dateOfBirth: string | null
  invitationStatus: InvitationStatus
  childType: ChildType | null
  permissions: {
    canAccessSettings: boolean
    canCreateAssignments: boolean
    canViewReports: boolean
    recordingControl: 'parent-only' | 'child-allowed'
  }
  createdAt: string
}

export interface Assignment {
  id: string
  familyId: string
  assignedBy: string
  assignedTo: string
  type: 'specific-ayat' | 'surah-range' | 'revision-only' | 'teacher-test'
  surahStart: number
  ayahStart: number
  surahEnd: number | null
  ayahEnd: number | null
  targetDate: string | null
  expectedRepetitions: number
  completedRepetitions: number
  status: 'pending' | 'in-progress' | 'completed' | 'overdue'
  createdAt: string
}

export interface WeeklyReport {
  weekStart: string
  weekEnd: string
  childName: string
  lessonsCompleted: number
  ayatLearned: number
  revisionCompletion: number
  accuracyTrend: number
  strongestArea: string
  areaNeedingAttention: string | null
  suggestedParentSupport: string | null
}

export function createDefaultFamily(ownerId: string, name: string): Family {
  return {
    id: `family-${Date.now()}`,
    ownerUserId: ownerId,
    familyName: name,
    planType: 'free',
    maxChildren: 1,
    createdAt: new Date().toISOString(),
  }
}

export function createChildMember(
  familyId: string,
  displayName: string,
  childType: ChildType
): FamilyMember {
  return {
    id: `child-${Date.now()}`,
    familyId,
    userId: null,
    role: 'child',
    displayName,
    dateOfBirth: null,
    invitationStatus: 'accepted',
    childType,
    permissions: {
      canAccessSettings: false,
      canCreateAssignments: false,
      canViewReports: false,
      recordingControl: 'parent-only',
    },
    createdAt: new Date().toISOString(),
  }
}
