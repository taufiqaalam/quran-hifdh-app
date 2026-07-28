import { NextRequest, NextResponse } from 'next/server'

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

function isSegment(value: unknown): value is [number, number, number] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(item => typeof item === 'number' && Number.isFinite(item))
  )
}

export async function GET(request: NextRequest) {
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
    const response = await fetch(
      `https://api.quran.com/api/v4/chapter_recitations/${reciterId}/${surah}?segments=true`,
      {
        headers: { Accept: 'application/json' },
        next: { revalidate: 60 * 60 * 24 },
      },
    )

    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: `Timing source returned ${response.status}.` },
        { status: 502 },
      )
    }

    const payload = await response.json()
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
    })
  } catch {
    return NextResponse.json(
      { success: false, error: 'Could not load reciter timing.' },
      { status: 502 },
    )
  }
}
