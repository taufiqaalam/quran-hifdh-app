/**
 * POST /api/transcribe
 * 
 * Takes audio blob, returns transcribed Arabic text via OpenAI Whisper API.
 * Uses your existing OPENAI_API_KEY.
 */

import { NextRequest, NextResponse } from 'next/server'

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

    // Forward to OpenAI Whisper API
    const openaiFormData = new FormData()
    openaiFormData.append('file', audioFile, 'recording.webm')
    openaiFormData.append('model', 'whisper-1')
    openaiFormData.append('language', 'ar')
    openaiFormData.append('response_format', 'json')

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: openaiFormData,
    })

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json(
        { success: false, error: `OpenAI Whisper error ${response.status}: ${errorText}` },
        { status: response.status }
      )
    }

    const data = await response.json()
    return NextResponse.json({
      success: true,
      text: (data.text || '').trim(),
    })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Transcription failed' },
      { status: 500 }
    )
  }
}
