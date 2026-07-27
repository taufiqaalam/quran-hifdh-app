/**
 * types.ts — Virtual Hifdh Teacher type definitions
 *
 * TeacherState: all possible states the teacher can be in
 * TeacherPreference: user-configurable settings for the teacher
 * TeacherContext: data derived from user progress used to personalise messages
 */

export type TeacherState =
  | 'welcome'
  | 'ready_to_begin'
  | 'listening'
  | 'processing'
  | 'correct'
  | 'minor_mistakes'
  | 'needs_practice'
  | 'session_complete'
  | 'returning_after_absence'
  | 'daily_goal_complete'

export type GuidanceLevel = 'minimal' | 'normal' | 'detailed'

export interface TeacherPreference {
  enabled: boolean
  teacherName: string
  guidanceLevel: GuidanceLevel
  animationsEnabled: boolean
  soundEnabled: boolean
}

export const DEFAULT_TEACHER_PREFERENCES: TeacherPreference = {
  enabled: true,
  teacherName: 'Noor',
  guidanceLevel: 'normal',
  animationsEnabled: true,
  soundEnabled: false,
}

export interface TeacherContext {
  userName: string | null
  streak: number
  lastSurahId: number | null
  lastAyahNumber: number | null
  lastAccuracy: number | null
  ayatCompletedToday: number
  weakAyahCount: number
  daysSinceLastActivity: number
  totalMemorised: number
  averageAccuracy: number
  totalSessions: number
}

export const EMPTY_TEACHER_CONTEXT: TeacherContext = {
  userName: null,
  streak: 0,
  lastSurahId: null,
  lastAyahNumber: null,
  lastAccuracy: null,
  ayatCompletedToday: 0,
  weakAyahCount: 0,
  daysSinceLastActivity: 999,
  totalMemorised: 0,
  averageAccuracy: 0,
  totalSessions: 0,
}
