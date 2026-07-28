/**
 * POST /api/transcribe
 * 
 * Takes audio blob, returns transcribed Arabic text via OpenAI transcription.
 * Uses your existing OPENAI_API_KEY.
 */

import { NextRequest, NextResponse } from 'next/server'

const MAX_AUDIO_BYTES = 25 * 1024 * 1024
const DEFAULT_MODEL = 'gpt-4o-transcribe'
const FALLBACK_MODEL = 'whisper-1'
const QURAN_ARABIC_PROMPT =
  'تلاوة قرآنية باللغة العربية الفصحى. اكتب الكلمات العربية المنطوقة فقط دون شرح أو ترجمة.'

async function requestTranscription(
  apiKey: string,
  audioFile: Blob,
  fileName: string,
  model: string,
) {
  const openaiFormData = new FormData()
  openaiFormData.append('file', audioFile, fileName)
  openaiFormData.append('model', model)
  openaiFormData.append('language', 'ar')
  openaiFormData.append('response_format', 'json')
  openaiFormData.append('prompt', QURAN_ARABIC_PROMPT)
  openaiFormData.append('temperature', '0')

  return fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: openaiFormData,
  })
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'OPENAI_API_KEY not configured' },
      { status: 500 }
    )
  }

  try {
    const formData = await req.formData()
    const audioFile = formData.get('audio') as Blob | null

    if (!audioFile) {
      return NextResponse.json(
        { success: false, error: 'No audio file provided' },
        { status: 400 }
      )
    }
    if (audioFile.size === 0) {
      return NextResponse.json(
        { success: false, error: 'The recording was empty. Please record the selected passage again.' },
        { status: 400 },
      )
    }
    if (audioFile.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { success: false, error: 'The recording is too large. Select a smaller ayah range.' },
        { status: 413 },
      )
    }

    const suppliedName = 'name' in audioFile && typeof audioFile.name === 'string'
      ? audioFile.name
      : 'recording.webm'
    const primaryModel = process.env.OPENAI_TRANSCRIPTION_MODEL || DEFAULT_MODEL
    let response = await requestTranscription(apiKey, audioFile, suppliedName, primaryModel)

    if (!response.ok) {
      const errorText = await response.text()
      const modelUnavailable =
        primaryModel !== FALLBACK_MODEL
        && [400, 403, 404].includes(response.status)
        && /model|access|not found|does not exist|unsupported/i.test(errorText)

      if (modelUnavailable) {
        response = await requestTranscription(
          apiKey,
          audioFile,
          suppliedName,
          FALLBACK_MODEL,
        )
      }
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: response.status === 401 || response.status === 403
            ? 'The transcription service is not configured correctly.'
            : 'The recording could not be transcribed. Try again with a shorter, clearer recording.',
        },
        { status: response.status },
      )
    }

    const data = await response.json() as { text?: string }
    const text = (data.text || '').trim()
    if (!text) {
      return NextResponse.json(
        {
          success: false,
          error: 'No Arabic words were detected. Move closer to the microphone and try again.',
        },
        { status: 422 },
      )
    }

    return NextResponse.json({
      success: true,
      text,
    })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Transcription failed' },
      { status: 500 }
    )
  }
}
