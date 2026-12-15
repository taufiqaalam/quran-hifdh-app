/**
 * POST /api/transcribe
 * 
 * Takes audio blob, returns transcribed Arabic text via OpenAI transcription.
 * Uses your existing OPENAI_API_KEY.
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { requestUser } from '@/lib/supabase/request-user'
import { quotaStatus as evaluateQuota } from '@/lib/security/api-policy'
import {
  buildTranscriptionPrompt,
  readRecitationReference,
  shouldTryFallbackModel,
  type RecitationReference,
} from '@/lib/recitation/transcription'

const MAX_AUDIO_BYTES = 25 * 1024 * 1024
const DEFAULT_MODEL = 'gpt-4o-transcribe'
const FALLBACK_MODEL = 'whisper-1'

async function requestTranscription(
  apiKey: string,
  audioFile: Blob,
  fileName: string,
  model: string,
  reference: RecitationReference,
) {
  const openaiFormData = new FormData()
  openaiFormData.append('file', audioFile, fileName)
  openaiFormData.append('model', model)
  openaiFormData.append('language', 'ar')
  openaiFormData.append('response_format', 'json')
  openaiFormData.append('prompt', buildTranscriptionPrompt(reference))
  openaiFormData.append('temperature', '0')

  return fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: openaiFormData,
    signal: AbortSignal.timeout(45_000),
  })
}

export async function POST(req: NextRequest) {
  const userId = await requestUser(req)
  if (!userId) return NextResponse.json({ success: false, error: 'Sign in to use automatic transcription.' }, { status: 401 })
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'Transcription service unavailable' },
      { status: 500 }
    )
  }

  try {
    const formData = await req.formData()
    const audioFile = formData.get('audio')

    if (!(audioFile instanceof Blob)) {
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

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !serviceKey) return NextResponse.json({ success: false, error: 'Transcription service unavailable' }, { status: 503 })
    const quotaClient = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    async function reserveQuota() {
      const { data, error } = await quotaClient.rpc('reserve_transcription_quota', { p_user: userId })
      return evaluateQuota(data, error)
    }
    const quotaStatus = await reserveQuota()
    if (quotaStatus !== 200) return NextResponse.json({ success: false, error: quotaStatus === 429 ? 'Transcription limit reached. Try again later.' : 'Transcription service unavailable' }, { status: quotaStatus })

    const suppliedName = 'name' in audioFile && typeof audioFile.name === 'string'
      ? audioFile.name
      : 'recording.webm'
    const reference = readRecitationReference(formData)
    const primaryModel = process.env.OPENAI_TRANSCRIPTION_MODEL || DEFAULT_MODEL
    let response = await requestTranscription(
      apiKey,
      audioFile,
      suppliedName,
      primaryModel,
      reference,
    )

    if (!response.ok) {
      const errorText = await response.text()
      if (shouldTryFallbackModel(
        primaryModel,
        FALLBACK_MODEL,
        response.status,
        errorText,
      )) {
        const fallbackQuota = await reserveQuota()
        if (fallbackQuota !== 200) return NextResponse.json({ success: false, error: 'Transcription temporarily unavailable.' }, { status: fallbackQuota })
        response = await requestTranscription(
          apiKey,
          audioFile,
          suppliedName,
          FALLBACK_MODEL,
          reference,
        )
      }
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          error: response.status === 401 || response.status === 403
            ? 'The transcription service is not configured correctly.'
            : response.status === 429
              ? 'The transcription service is busy. Wait a moment, then try the automatic check again.'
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
      { success: false, error: 'Transcription failed' },
      { status: 500 }
    )
  }
}
