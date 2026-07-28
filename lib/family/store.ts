/**
 * store.ts — Family data persistence in localStorage
 */

import type { Family, FamilyMember, Assignment, ChildType } from './types'
import { createDefaultFamily, createChildMember } from './types'

const FAMILY_KEY = 'quran-family'
const MEMBERS_KEY = 'quran-family-members'
const ASSIGNMENTS_KEY = 'quran-family-assignments'

// ----- Family -----

export function getFamily(): Family | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(FAMILY_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

export function createFamily(ownerId: string, name: string): Family {
  const family = createDefaultFamily(ownerId, name)
  localStorage.setItem(FAMILY_KEY, JSON.stringify(family))
  // Create owner as first member
  const members = getMembers()
  members.push({
    id: `owner-${Date.now()}`,
    familyId: family.id,
    userId: ownerId,
    role: 'owner',
    displayName: name,
    dateOfBirth: null,
    invitationStatus: 'accepted',
    childType: null,
    permissions: {
      canAccessSettings: true,
      canCreateAssignments: true,
      canViewReports: true,
      recordingControl: 'parent-only',
    },
    createdAt: new Date().toISOString(),
  })
  saveMembers(members)
  return family
}

export function updateFamily(updates: Partial<Family>): Family | null {
  const family = getFamily()
  if (!family) return null
  const updated = { ...family, ...updates }
  localStorage.setItem(FAMILY_KEY, JSON.stringify(updated))
  return updated
}

// ----- Members -----

function getMembers(): FamilyMember[] {
  try { return JSON.parse(localStorage.getItem(MEMBERS_KEY) || '[]') } catch { return [] }
}

function saveMembers(members: FamilyMember[]): void {
  localStorage.setItem(MEMBERS_KEY, JSON.stringify(members))
}

export function getFamilyMembers(): FamilyMember[] {
  return getMembers()
}

export function addChild(displayName: string, childType: ChildType): FamilyMember | null {
  const family = getFamily()
  if (!family) return null
  const members = getMembers()
  const childCount = members.filter(m => m.role === 'child').length
  if (childCount >= family.maxChildren) return null
  const child = createChildMember(family.id, displayName, childType)
  members.push(child)
  saveMembers(members)
  return child
}

export function removeChild(childId: string): void {
  const members = getMembers().filter(m => m.id !== childId)
  saveMembers(members)
}

export function updateChild(childId: string, updates: Partial<FamilyMember>): void {
  const members = getMembers()
  const idx = members.findIndex(m => m.id === childId)
  if (idx >= 0) {
    members[idx] = { ...members[idx], ...updates }
    saveMembers(members)
  }
}

export function getChildren(): FamilyMember[] {
  return getMembers().filter(m => m.role === 'child')
}

// ----- Assignments -----

export function getAssignments(childId?: string): Assignment[] {
  try {
    const all: Assignment[] = JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY) || '[]')
    return childId ? all.filter(a => a.assignedTo === childId) : all
  } catch { return [] }
}

export function createAssignment(assignment: Assignment): void {
  const all = getAssignments()
  all.push(assignment)
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(all))
}

export function updateAssignment(id: string, updates: Partial<Assignment>): void {
  const all = getAssignments()
  const idx = all.findIndex(a => a.id === id)
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...updates }
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(all))
  }
}

export function completeRepetition(assignmentId: string): void {
  const all = getAssignments()
  const idx = all.findIndex(a => a.id === assignmentId)
  if (idx >= 0) {
    all[idx].completedRepetitions++
    if (all[idx].completedRepetitions >= all[idx].expectedRepetitions) {
      all[idx].status = 'completed'
    }
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(all))
  }
}

// ----- Upgrade / Limits -----

export function upgradeToFamily(maxChildren: number = 6): Family | null {
  return updateFamily({ planType: 'family', maxChildren })
}

export function canAddChild(): boolean {
  const family = getFamily()
  if (!family) return false
  return getChildren().length < family.maxChildren
}
