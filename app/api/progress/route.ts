/**
 * GET/POST /api/progress — Manage progress, sessions, streak, export
 */

import { NextRequest, NextResponse } from 'next/server'
import { requestUser } from '@/lib/supabase/request-user'
import { ownerAllowed, validProgress } from '@/lib/security/api-policy'

interface AyahProgress {
  userId: string
  surahId: number
  ayahNumber: number
  status: 'learning' | 'reviewing' | 'memorised'
  accuracy: number
  timesReviewed: number
  lastReviewedAt: string
  createdAt: string
}

interface Session {
  id: number
  userId: string
  date: string
  durationMinutes: number
  ayatReviewed: number
  avgAccuracy: number
}

const progressStore: Map<string, AyahProgress> = new Map()
const sessionStore: Session[] = []
let nextSessionId = 1

function key(userId: string, surahId: number, ayahNumber: number): string {
  return `${userId}:${surahId}:${ayahNumber}`
}

function getStreak(userId: string): number {
  const userSessions = sessionStore
    .filter(s => s.userId === userId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  if (userSessions.length === 0) return 0

  const uniqueDays = new Set(userSessions.map(s => s.date.split('T')[0]))
  const sortedDays = [...uniqueDays].sort().reverse()

  let streak = 0
  const today = new Date()
  const todayStr = today.toISOString().split('T')[0]
  const yesterdayStr = new Date(today.getTime() - 86400000).toISOString().split('T')[0]

  if (sortedDays[0] !== todayStr && sortedDays[0] !== yesterdayStr) return 0

  let checkDate = sortedDays[0]
  for (const day of sortedDays) {
    if (day === checkDate) {
      streak++
      const prev = new Date(checkDate)
      prev.setDate(prev.getDate() - 1)
      checkDate = prev.toISOString().split('T')[0]
    } else break
  }

  return streak
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const userId = await requestUser(req)
  if (!userId) return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  const requestedUser = searchParams.get('userId')
  if (!ownerAllowed(userId, requestedUser ?? undefined)) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
  const surahId = searchParams.get('surahId')
  const action = searchParams.get('action')

  // Export
  if (action === 'export') {
    const lines = ['Surah,Ayah,Status,Accuracy,Reviews,Last Reviewed']
    for (const [, value] of progressStore) {
      if (value.userId !== userId) continue
      lines.push(`${value.surahId},${value.ayahNumber},${value.status},${value.accuracy},${value.timesReviewed},${value.lastReviewedAt}`)
    }
    lines.push('')
    lines.push('Sessions:')
    lines.push('Date,Duration (min),Ayat Reviewed,Avg Accuracy')
    for (const s of sessionStore) {
      if (s.userId !== userId) continue
      lines.push(`${s.date},${s.durationMinutes},${s.ayatReviewed},${s.avgAccuracy}`)
    }
    return new NextResponse(lines.join('\n'), {
      headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename=quran-progress.csv' }
    })
  }

  const results: AyahProgress[] = []
  for (const [, value] of progressStore) {
    if (value.userId !== userId) continue
    if (surahId && value.surahId !== parseInt(surahId)) continue
    results.push(value)
  }

  const needReview = results.filter(r => r.accuracy < 80).length

  return NextResponse.json({
    success: true,
    progress: results,
    needReview,
    streak: getStreak(userId),
    totalSessions: sessionStore.filter(s => s.userId === userId).length,
    stats: {
      total: results.length,
      learning: results.filter(r => r.status === 'learning').length,
      reviewing: results.filter(r => r.status === 'reviewing').length,
      memorised: results.filter(r => r.status === 'memorised').length,
      averageAccuracy: results.length > 0
        ? Math.round(results.reduce((s, r) => s + r.accuracy, 0) / results.length)
        : 0,
    }
  })
}

export async function POST(req: NextRequest) {
  const userId = await requestUser(req)
  if (!userId) return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 })
  try {
    const body = await req.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 })
    if (!ownerAllowed(userId, body.userId)) return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    if (!validProgress(body)) return NextResponse.json({ success: false, error: 'Invalid progress fields' }, { status: 400 })
    const { surahId, ayahNumber, status, accuracy, timesReviewed, session } = body

    if (session) {
      // Create a session entry
      const s: Session = {
        id: nextSessionId++,
        userId: userId,
        date: new Date().toISOString(),
        durationMinutes: session.durationMinutes || 0,
        ayatReviewed: session.ayatReviewed || 0,
        avgAccuracy: session.avgAccuracy || 0,
      }
      sessionStore.push(s)
      return NextResponse.json({ success: true, session: s, streak: getStreak(userId) })
    }

    if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114 || !Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > 286) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }

    const k = key(userId, surahId, ayahNumber)
    const existing = progressStore.get(k)

    const progress: AyahProgress = {
      userId,
      surahId,
      ayahNumber,
      status: status || existing?.status || 'learning',
      accuracy: accuracy ?? existing?.accuracy ?? 0,
      timesReviewed: timesReviewed ?? (existing?.timesReviewed ?? 0) + 1,
      lastReviewedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString(),
    }

    progressStore.set(k, progress)
    return NextResponse.json({ success: true, progress, streak: getStreak(userId) })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Progress request failed' },
      { status: 500 }
    )
  }
}
