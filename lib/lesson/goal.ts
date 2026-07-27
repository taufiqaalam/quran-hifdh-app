/**
 * goal.ts — Memorisation goal settings persisted in localStorage
 */

import type { MemorisationGoal, StudyDay } from './types'
import { DEFAULT_GOAL } from './types'

const GOAL_KEY = 'quran-lesson-goal'

export function getGoal(): MemorisationGoal {
  if (typeof window === 'undefined') return DEFAULT_GOAL
  try {
    const raw = localStorage.getItem(GOAL_KEY)
    if (!raw) return DEFAULT_GOAL
    return { ...DEFAULT_GOAL, ...JSON.parse(raw), scope: { ...DEFAULT_GOAL.scope, ...JSON.parse(raw).scope } }
  } catch {
    return DEFAULT_GOAL
  }
}

export function saveGoal(goal: MemorisationGoal): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(GOAL_KEY, JSON.stringify(goal))
}

export function updateGoal(partial: Partial<MemorisationGoal>): MemorisationGoal {
  const current = getGoal()
  const merged: MemorisationGoal = {
    ...current,
    ...partial,
    scope: partial.scope ? { ...current.scope, ...partial.scope } : current.scope,
    studyDays: partial.studyDays ?? current.studyDays,
  }
  saveGoal(merged)
  return merged
}

export function setScope(scope: MemorisationGoal['scope']): void {
  updateGoal({ scope })
}

export function setTargetDate(date: string | null): void {
  updateGoal({ targetDate: date })
}

export function setStudyDays(days: StudyDay[]): void {
  updateGoal({ studyDays: days })
}

export function setStartPosition(surahId: number, ayahNumber: number): void {
  updateGoal({ startSurahId: surahId, startAyahNumber: ayahNumber })
}

export function setMaxNewAyat(n: number): void {
  updateGoal({ maxNewAyatPerDay: Math.max(1, Math.min(10, n)) })
}

export function setRevisionOnly(v: boolean): void {
  updateGoal({ revisionOnly: v })
}

export function setPace(pace: MemorisationGoal['pace']): void {
  updateGoal({ pace })
}
