import { NextRequest, NextResponse } from 'next/server'
import { quranRepository } from '@/lib/quran/repository'
import { enforceQuranRateLimit } from '@/lib/quran/route'

const RECITER_IDS: Record<string, number> = {
  alafasy: 7,
  'abdul-basit': 1,
  husary: 6,
}

interface RawTimestamp {
  verse_key?: unknown
  timestamp_from?: unknown
  timestamp_to?: unknown
  segments?: unknown
}

interface ChapterRecitationPayload {
  audio_file?: {
    audio_url?: unknown
    timestamps?: unknown
  }
}

function isSegment(value: unknown): value is [number, number, number] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(item => typeof item === 'number' && Number.isFinite(item))
  )
}

export async function GET(request: NextRequest) {
  const limited = enforceQuranRateLimit(request, 'quran-audio', 60)
  if (limited) return limited
  const reciter = request.nextUrl.searchParams.get('reciter') ?? ''
  const surah = Number(request.nextUrl.searchParams.get('surah'))
  const reciterId = RECITER_IDS[reciter]

  if (!reciterId || !Number.isInteger(surah) || surah < 1 || surah > 114) {
    return NextResponse.json(
      { success: false, error: 'Invalid reciter or surah.' },
      { status: 400 },
    )
  }

  try {
    const result = await quranRepository.getChapterRecitation(reciterId, surah)
    const payload = result.data as ChapterRecitationPayload
    const audioFile = payload?.audio_file
    const timestamps = Array.isArray(audioFile?.timestamps)
      ? (audioFile.timestamps as RawTimestamp[])
          .filter(
            item =>
              typeof item.verse_key === 'string' &&
              typeof item.timestamp_from === 'number' &&
              typeof item.timestamp_to === 'number',
          )
          .map(item => ({
            verseKey: item.verse_key as string,
            fromMs: item.timestamp_from as number,
            toMs: item.timestamp_to as number,
            segments: Array.isArray(item.segments)
              ? item.segments.filter(isSegment)
              : [],
          }))
      : []

    if (typeof audioFile?.audio_url !== 'string' || timestamps.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Word timing is unavailable for this recitation.' },
        { status: 404 },
      )
    }

    return NextResponse.json({
      success: true,
      audioUrl: audioFile.audio_url,
      timestamps,
      source: result.source,
      warnings: result.warnings,
    })
  } catch {
    return NextResponse.json(
      { success: false, error: 'Could not load reciter timing.' },
      { status: 502 },
    )
  }
}
