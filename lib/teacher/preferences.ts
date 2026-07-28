/**
 * preferences.ts — Teacher preferences persisted in localStorage
 *
 * Uses the same localStorage pattern as lib/store.ts.
 */

import type { TeacherPreference, GuidanceLevel } from './types'
import { DEFAULT_TEACHER_PREFERENCES } from './types'

const PREF_KEY = 'quran-teacher-prefs'

export function getTeacherPreferences(): TeacherPreference {
  if (typeof window === 'undefined') return DEFAULT_TEACHER_PREFERENCES
  try {
    const raw = localStorage.getItem(PREF_KEY)
    if (!raw) return DEFAULT_TEACHER_PREFERENCES
    return { ...DEFAULT_TEACHER_PREFERENCES, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_TEACHER_PREFERENCES
  }
}

export function saveTeacherPreferences(prefs: TeacherPreference): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(PREF_KEY, JSON.stringify(prefs))
  window.dispatchEvent(new Event('quran-teacher-updated'))
}

export function setTeacherEnabled(enabled: boolean): void {
  const prefs = getTeacherPreferences()
  prefs.enabled = enabled
  saveTeacherPreferences(prefs)
}

export function setTeacherName(name: string): void {
  const prefs = getTeacherPreferences()
  prefs.teacherName = name
  saveTeacherPreferences(prefs)
}

export function setGuidanceLevel(level: GuidanceLevel): void {
  const prefs = getTeacherPreferences()
  prefs.guidanceLevel = level
  saveTeacherPreferences(prefs)
}

export function setAnimationsEnabled(enabled: boolean): void {
  const prefs = getTeacherPreferences()
  prefs.animationsEnabled = enabled
  saveTeacherPreferences(prefs)
}

export function setSoundEnabled(enabled: boolean): void {
  const prefs = getTeacherPreferences()
  prefs.soundEnabled = enabled
  saveTeacherPreferences(prefs)
}
