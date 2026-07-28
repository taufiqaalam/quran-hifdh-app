/**
 * store.ts — Client-side progress storage using localStorage
 * 
 * Replaces the in-memory API for Vercel deployment.
 * Data persists in the user's browser across sessions.
 */

export interface AyahProgress {
  surahId: number
  ayahNumber: number
  status: 'learning' | 'reviewing' | 'memorised'
  accuracy: number
  timesReviewed?: number
  lastReviewedAt?: string
}

export interface Session {
  date: string
  durationMinutes: number
  ayatReviewed: number
  avgAccuracy: number
}

const PROGRESS_KEY = 'quran-progress'
const SESSIONS_KEY = 'quran-sessions'

function notifyProgressUpdate(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event('quran-progress-updated'))
}

function getProgress(): AyahProgress[] {
  if (typeof window === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]')
  } catch { return [] }
}

function saveProgress(data: AyahProgress[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(data))
  notifyProgressUpdate()
}

export function saveAyahProgress(p: AyahProgress): AyahProgress[] {
  const all = getProgress()
  const idx = all.findIndex(a => a.surahId === p.surahId && a.ayahNumber === p.ayahNumber)
  if (idx >= 0) {
    all[idx] = { ...all[idx]!, ...p, lastReviewedAt: new Date().toISOString(), timesReviewed: (all[idx]!.timesReviewed || 0) + 1 }
  } else {
    all.push({ ...p, lastReviewedAt: new Date().toISOString(), timesReviewed: 1 })
  }
  saveProgress(all)
  return all
}

export function getAyahProgress(surahId?: number): AyahProgress[] {
  const all = getProgress()
  return surahId ? all.filter(a => a.surahId === surahId) : all
}

export function getStats() {
  const all = getProgress()
  const weakAyat = all.filter(a => a.accuracy < 70 || a.accuracy === 0)
  return {
    total: all.length,
    learning: all.filter(a => a.status === 'learning').length,
    reviewing: all.filter(a => a.status === 'reviewing').length,
    memorised: all.filter(a => a.status === 'memorised').length,
    averageAccuracy: all.length > 0 ? Math.round(all.reduce((s, a) => s + a.accuracy, 0) / all.length) : 0,
    needReview: weakAyat.length,
    weakAyat,
  }
}

export function getStreak(): number {
  const sessions = getSessions()
  if (sessions.length === 0) return 0
  const uniqueDays = [...new Set(sessions.map(s => s.date.split('T')[0]))].sort().reverse()
  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) return 0
  let streak = 0
  let checkDate = uniqueDays[0]
  for (const day of uniqueDays) {
    if (day === checkDate) { streak++; const d = new Date(checkDate); d.setDate(d.getDate() - 1); checkDate = d.toISOString().split('T')[0] }
    else break
  }
  return streak
}

export function getTotalSessions(): number {
  return getSessions().length
}

function getSessions(): Session[] {
  if (typeof window === 'undefined') return []
  try { return JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]') } catch { return [] }
}

export function addSession(s: Session): void {
  const all = getSessions()
  all.push(s)
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(all))
  notifyProgressUpdate()
}

export function exportCSV(): string {
  const all = getProgress()
  const sessions = getSessions()
  let csv = 'Surah,Ayah,Status,Accuracy,Reviews,Last Reviewed\n'
  for (const a of all) csv += `${a.surahId},${a.ayahNumber},${a.status},${a.accuracy},${a.timesReviewed},${a.lastReviewedAt}\n`
  csv += '\nSessions:\nDate,Duration (min),Ayat Reviewed,Avg Accuracy\n'
  for (const s of sessions) csv += `${s.date},${s.durationMinutes},${s.ayatReviewed},${s.avgAccuracy}\n`
  return csv
}
