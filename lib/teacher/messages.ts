/**
 * messages.ts — Structured, deterministic teacher messages
 *
 * All messages are written text, selected by TeacherState and TeacherContext.
 * No LLM or generated content — purely hand-written responses.
 */

import type { TeacherState, TeacherContext } from './types'

interface MessageEntry {
  condition: (ctx: TeacherContext) => boolean
  text: string
}

type MessageEntries = MessageEntry[]

const MESSAGES: Record<TeacherState, MessageEntries> = {
  welcome: [
    {
      condition: () => true,
      text: 'Assalamu alaikum! I am {teacherName}. Whenever you are ready, select a surah and begin your recitation.',
    },
  ],

  ready_to_begin: [
    {
      condition: (ctx) => ctx.lastSurahId !== null && ctx.streak > 0,
      text: 'We last practised Surah {lastSurah}. You are on a {streak}-day streak — may Allah continue to bless your consistency.',
    },
    {
      condition: (ctx) => ctx.lastSurahId !== null,
      text: 'We last practised Surah {lastSurah}, ayah {lastAyah}. Let us continue from where you stopped.',
    },
    {
      condition: (ctx) => ctx.streak > 0,
      text: 'You are on a {streak}-day streak! Would you like to begin a new ayah or review one from before?',
    },
    {
      condition: () => true,
      text: 'All 114 surahs are ready. Select one to begin your recitation practice.',
    },
  ],

  listening: [
    {
      condition: (ctx) => ctx.streak > 0,
      text: 'Listening … I can hear you. Take your time — there is no rush.',
    },
    {
      condition: () => true,
      text: 'Listening … recite clearly, one word at a time.',
    },
  ],

  processing: [
    {
      condition: () => true,
      text: 'Checking your recitation … one moment please.',
    },
  ],

  correct: [
    {
      condition: (ctx) => ctx.lastAccuracy !== null && ctx.lastAccuracy >= 90,
      text: 'MashaAllah, that was a strong recitation. Let us repeat it once more to strengthen it before moving on.',
    },
    {
      condition: () => true,
      text: 'That was correct. Well done — try it once more, then we can move to the next ayah.',
    },
  ],

  minor_mistakes: [
    {
      condition: (ctx) => ctx.lastAccuracy !== null && ctx.lastAccuracy >= 70,
      text: 'Nearly there. A small difference in one or two letters. Listen carefully and try that section again.',
    },
    {
      condition: () => true,
      text: 'You missed a word near the end. Listen carefully and try that section again.',
    },
  ],

  needs_practice: [
    {
      condition: () => true,
      text: 'This ayah needs more practice. Let us go through it again — focus on each word one at a time.',
    },
  ],

  session_complete: [
    {
      condition: (ctx) => ctx.averageAccuracy >= 80 && ctx.ayatCompletedToday >= 5,
      text: 'You reviewed {completed} ayat today with an average accuracy of {accuracy}%. A solid session — may Allah accept it.',
    },
    {
      condition: (ctx) => ctx.ayatCompletedToday >= 3,
      text: 'You completed {completed} ayat today. Consistent daily practice brings the best results, by the will of Allah.',
    },
    {
      condition: () => true,
      text: 'Every ayah you practise is a step forward. Try to aim for at least three ayat in your next session, inshaAllah.',
    },
  ],

  returning_after_absence: [
    {
      condition: (ctx) => ctx.daysSinceLastActivity < 7,
      text: 'Welcome back. You have been away for {days} days. We will begin with a short review before learning something new.',
    },
    {
      condition: (ctx) => ctx.daysSinceLastActivity < 30,
      text: 'Assalamu alaikum. It has been {days} days since your last session. Let us review what you have already covered before moving forward.',
    },
    {
      condition: () => true,
      text: 'Assalamu alaikum. It has been some time. Do not worry — begin with a review of your earlier ayat and build from there.',
    },
  ],

  daily_goal_complete: [
    {
      condition: (ctx) => ctx.ayatCompletedToday >= 5,
      text: 'You have completed {completed} ayat today — exceeding your daily goal. MashaAllah, rest now and come back tomorrow.',
    },
    {
      condition: () => true,
      text: 'You have completed {completed} ayat today. That is enough for one session. Rest and come back tomorrow, inshaAllah.',
    },
  ],
}

function getSurahName(id: number): string {
  const names: Record<number, string> = {
    78: "An-Naba'",
    1: 'Al-Fatiha',
    2: 'Al-Baqara',
    36: "Ya Sin",
    55: 'Ar-Rahman',
    67: 'Al-Mulk',
  }
  return names[id] || `Surah ${id}`
}

function fillTemplate(text: string, ctx: TeacherContext, teacherName: string): string {
  return text
    .replace(/{teacherName}/g, teacherName)
    .replace(/{streak}/g, String(ctx.streak))
    .replace(/{lastSurah}/g, ctx.lastSurahId ? getSurahName(ctx.lastSurahId) : 'a previous session')
    .replace(/{lastAyah}/g, String(ctx.lastAyahNumber ?? ''))
    .replace(/{accuracy}/g, String(ctx.averageAccuracy))
    .replace(/{completed}/g, String(ctx.ayatCompletedToday))
    .replace(/{days}/g, String(ctx.daysSinceLastActivity))
    .replace(/{weakCount}/g, String(ctx.weakAyahCount))
    .replace(/{total}/g, String(ctx.totalMemorised))
}

/**
 * Select the most appropriate message for the given state and context.
 * Picks the first entry whose condition matches. Falls back to a default.
 */
export function getTeacherMessage(
  state: TeacherState,
  ctx: TeacherContext,
  teacherName: string
): string {
  const entries = MESSAGES[state]
  if (!entries || entries.length === 0) {
    return 'How may I help you with your recitation today?'
  }

  for (const entry of entries) {
    if (entry.condition(ctx)) {
      return fillTemplate(entry.text, ctx, teacherName)
    }
  }

  return fillTemplate(entries[0].text, ctx, teacherName)
}

/**
 * Get a random-ish but deterministic message variation index for a given state.
 * Used to rotate through variations without randomness.
 */
export function getMessageVariation(state: TeacherState, seed: number): number {
  const entries = MESSAGES[state]
  if (!entries || entries.length === 0) return 0
  return seed % entries.length
}

export { MESSAGES }
