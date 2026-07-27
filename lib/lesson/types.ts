/**
 * types.ts — Lesson data models for guided Hifdh sessions
 */

export type MemorisationScope =
  | { type: 'surah'; surahId: number }
  | { type: 'juz'; juzNumber: number }
  | { type: 'juz-amma' }
  | { type: 'whole-quran' }
  | { type: 'custom-range'; surahStart: number; ayahStart: number; surahEnd: number; ayahEnd: number }

export type StudyDay = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface MemorisationGoal {
  scope: MemorisationScope
  targetDate: string | null         // ISO date or null for no deadline
  studyDays: StudyDay[]             // e.g. ['mon','wed','fri']
  sessionDurationMin: number        // preferred session length (default 20)
  maxNewAyatPerDay: number          // default 3
  restDay: StudyDay | null          // preferred rest day (null = auto)
  startSurahId: number              // where to begin (default 78 for An-Naba)
  startAyahNumber: number           // default 1
  revisionOnly: boolean             // if true, never assign new ayat
  pace: 'relaxed' | 'normal' | 'intense'
}

export const DEFAULT_GOAL: MemorisationGoal = {
  scope: { type: 'surah', surahId: 78 },
  targetDate: null,
  studyDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
  sessionDurationMin: 20,
  maxNewAyatPerDay: 3,
  restDay: null,
  startSurahId: 78,
  startAyahNumber: 1,
  revisionOnly: false,
  pace: 'normal',
}

export type LessonItemStatus = 'pending' | 'completed' | 'skipped'

export interface LessonItem {
  surahId: number
  ayahNumber: number
  type: 'warmup' | 'review' | 'new' | 'final-test'
  accuracy: number | null
  attempts: number
  status: LessonItemStatus
  completedAt: string | null
}

export interface DailyLesson {
  id: string                     // ISO date string e.g. '2026-07-27'
  date: string                   // ISO date
  status: 'planned' | 'in-progress' | 'completed' | 'missed'
  items: LessonItem[]
  estimatedMinutes: number
  startedAt: string | null
  completedAt: string | null
  averageAccuracy: number | null
  weakWords: string[]
  notes: string
  generatedAt: string
}

export interface LessonStep {
  label: string
  key: 'warmup' | 'review' | 'new' | 'final-test' | 'summary'
  items: LessonItem[]
}

export function getStepLabel(key: LessonStep['key']): string {
  switch (key) {
    case 'warmup': return 'Warm-up'
    case 'review': return 'Review'
    case 'new': return 'New Memorisation'
    case 'final-test': return 'Final Test'
    case 'summary': return 'Summary'
  }
}

export function getScopeLabel(scope: MemorisationScope): string {
  switch (scope.type) {
    case 'surah': return `Surah ${scope.surahId}`
    case 'juz': return `Juz ${scope.juzNumber}`
    case 'juz-amma': return 'Juz Amma'
    case 'whole-quran': return 'Whole Quran'
    case 'custom-range': return `Surah ${scope.surahStart}:${scope.ayahStart} - ${scope.surahEnd}:${scope.ayahEnd}`
  }
}
