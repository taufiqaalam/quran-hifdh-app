/**
 * store.ts — Daily lesson plans persisted in localStorage
 */

import type { DailyLesson, LessonItem } from './types'

const LESSONS_KEY = 'quran-lesson-plans'

function getAll(): DailyLesson[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(LESSONS_KEY) || '[]') } catch { return [] }
}

function saveAll(lessons: DailyLesson[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(LESSONS_KEY, JSON.stringify(lessons))
}

export function getLesson(date: string): DailyLesson | null {
  return getAll().find(l => l.date === date) ?? null
}

export function saveLesson(lesson: DailyLesson): void {
  const all = getAll()
  const idx = all.findIndex(l => l.date === lesson.date)
  if (idx >= 0) all[idx] = lesson
  else all.push(lesson)
  saveAll(all)
}

export function updateLesson(
  date: string,
  updates: Partial<DailyLesson>
): DailyLesson | null {
  const all = getAll()
  const idx = all.findIndex(l => l.date === date)
  if (idx < 0) return null
  all[idx] = { ...all[idx], ...updates }
  saveAll(all)
  return all[idx]
}

export function updateLessonItem(
  date: string,
  surahId: number,
  ayahNumber: number,
  itemUpdates: Partial<LessonItem>
): DailyLesson | null {
  const all = getAll()
  const lesson = all.find(l => l.date === date)
  if (!lesson) return null
  const itemIdx = lesson.items.findIndex(
    i => i.surahId === surahId && i.ayahNumber === ayahNumber
  )
  if (itemIdx < 0) return null
  lesson.items[itemIdx] = { ...lesson.items[itemIdx], ...itemUpdates }
  saveAll(all)
  return lesson
}

export function getRecentLessons(count: number = 7): DailyLesson[] {
  return getAll()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, count)
}

export function getTodayLesson(): DailyLesson | null {
  const today = new Date().toISOString().split('T')[0]
  return getLesson(today)
}

export function deleteLesson(date: string): void {
  const all = getAll().filter(l => l.date !== date)
  saveAll(all)
}

/** Build an ISO date string for today in the user's local timezone */
export function todayDateString(): string {
  return new Date().toISOString().split('T')[0]
}
