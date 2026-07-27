/**
 * db.ts — Local SQLite database for progress tracking
 * 
 * Uses better-sqlite3 (Node) or sql.js (browser-compatible).
 * Stores user progress, sessions, and mistake history.
 * 
 * ✅ For Next.js API routes (server-side only).
 * 
 * 📦 To use: import { getProgress, markAyah } from '@/lib/db'
 */

export interface AyahProgress {
  id?: number
  userId: string
  surahId: number
  ayahNumber: number
  status: 'learning' | 'reviewing' | 'memorised'
  accuracy: number
  timesReviewed: number
  lastReviewedAt: string
}

export interface Session {
  id?: number
  userId: string
  date: string
  durationMinutes: number
  ayatReviewed: number
}

// ============================================================
// SQLite schema (run once to create tables)
// ============================================================

export const CREATE_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  surah_id INTEGER NOT NULL,
  ayah_number INTEGER NOT NULL,
  status TEXT CHECK(status IN ('learning','reviewing','memorised')) DEFAULT 'learning',
  accuracy REAL DEFAULT 0,
  times_reviewed INTEGER DEFAULT 0,
  last_reviewed_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, surah_id, ayah_number)
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  duration_minutes INTEGER,
  ayat_reviewed INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS mistakes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  surah_id INTEGER NOT NULL,
  ayah_number INTEGER NOT NULL,
  mistake_type TEXT,
  suggestion TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`

// ============================================================
// In-memory fallback (when SQLite isn't available)
// ============================================================

let memoryStore: AyahProgress[] = []

/**
 * Stores progress in memory. Replace with real SQLite in production.
 */
export function saveProgress(p: AyahProgress): void {
  const existing = memoryStore.findIndex(
    item => item.userId === p.userId && 
            item.surahId === p.surahId && 
            item.ayahNumber === p.ayahNumber
  )
  
  if (existing >= 0) {
    memoryStore[existing] = { ...memoryStore[existing], ...p, lastReviewedAt: new Date().toISOString() }
  } else {
    memoryStore.push({ ...p, lastReviewedAt: new Date().toISOString() })
  }
}

export function getProgress(userId: string, surahId?: number): AyahProgress[] {
  let results = memoryStore.filter(p => p.userId === userId)
  if (surahId) {
    results = results.filter(p => p.surahId === surahId)
  }
  return results
}

export function getStats(userId: string) {
  const all = memoryStore.filter(p => p.userId === userId)
  return {
    total: all.length,
    learning: all.filter(p => p.status === 'learning').length,
    reviewing: all.filter(p => p.status === 'reviewing').length,
    memorised: all.filter(p => p.status === 'memorised').length,
    averageAccuracy: all.length > 0 
      ? Math.round(all.reduce((sum, p) => sum + p.accuracy, 0) / all.length) 
      : 0,
  }
}

export function resetStore(): void {
  memoryStore = []
}

/**
 * 📝 HANDOFF NOTE for Codex UI:
 *
 * This uses in-memory storage. For persistence across sessions:
 *
 * Option A: SQLite file (recommended for MVP)
 *   npm install better-sqlite3
 *   import Database from 'better-sqlite3'
 *   const db = new Database('quran.db')
 *   db.exec(CREATE_TABLES_SQL)
 *
 * Option B: Supabase (for Vercel deployment)
 *   npm install @supabase/supabase-js
 *   Use the schema above to create tables
 *
 * The API routes (/api/progress) already use this module.
 */
