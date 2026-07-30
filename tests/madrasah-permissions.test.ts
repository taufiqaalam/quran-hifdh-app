import assert from 'node:assert/strict'
import test from 'node:test'
import { canCreateAssignments, canReview, canViewClass } from '../lib/madrasah/store.ts'
import type { OrgMember, OrgRole } from '../lib/madrasah/types.ts'

function member(role: OrgRole, id: string = role): OrgMember {
  return {
    id,
    organisationId: 'org-1',
    userId: `user-${id}`,
    displayName: id,
    email: '',
    role,
    joinedAt: '2026-07-28T00:00:00.000Z',
  }
}

test('organisation administrators can view every class', () => {
  assert.equal(canViewClass(member('owner'), 'teacher-2'), true)
  assert.equal(canViewClass(member('admin'), 'teacher-2'), true)
})

test('teachers and assistants can only view an assigned class', () => {
  assert.equal(canViewClass(member('teacher', 'teacher-1'), 'teacher-1'), true)
  assert.equal(canViewClass(member('teacher', 'teacher-1'), 'teacher-2'), false)
  assert.equal(canViewClass(member('assistant', 'assistant-1'), 'assistant-1'), true)
  assert.equal(canViewClass(member('assistant', 'assistant-1'), 'teacher-2'), false)
})

test('student and staff permissions remain separated', () => {
  assert.equal(canViewClass(member('student'), 'teacher-1'), false)
  assert.equal(canCreateAssignments(member('assistant')), false)
  assert.equal(canCreateAssignments(member('teacher')), true)
  assert.equal(canReview(member('assistant')), true)
})
