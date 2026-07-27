/**
 * whisper.ts — Speech-to-text via OpenAI Whisper API
 * 
 * Uses your existing OPENAI_API_KEY from .env.local.
 * More reliable than Hugging Face Inference API.
 * 
 * ✅ Ready to use. No additional setup needed.
 * 
 * 📦 To use: import { transcribeAudio } from '@/lib/whisper'
 */

export interface TranscriptionResult {
  success: boolean
  text: string
  error?: string
}

export async function transcribeAudio(audioBlob: Blob): Promise<TranscriptionResult> {
  const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY

  if (!apiKey) {
    return {
      success: false,
      text: '',
      error: 'OPENAI_API_KEY not found. Set it in .env.local',
    }
  }

  try {
    const formData = new FormData()
    formData.append('file', audioBlob, 'recording.webm')
    formData.append('model', 'whisper-1')
    formData.append('language', 'ar')
    formData.append('response_format', 'json')

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    })

    if (!response.ok) {
      const errorText = await response.text()
      return {
        success: false,
        text: '',
        error: `OpenAI Whisper error ${response.status}: ${errorText}`,
      }
    }

    const data = await response.json()
    
    return {
      success: true,
      text: (data.text || '').trim(),
    }
  } catch (error) {
    return {
      success: false,
      text: '',
      error: error instanceof Error ? error.message : 'Transcription failed',
    }
  }
}
