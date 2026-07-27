/**
 * POST /api/verify
 * 
 * Takes recited text + ayah reference, returns accuracy analysis.
 * Uses GPT-4o-mini to provide Tajweed feedback.
 * 
 * 📝 HANDOFF for Codex UI:
 *   const res = await fetch('/api/verify', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify({ recitedText, correctText, ayahRef })
 *   })
 *   const { accuracy, correctWords, wrongWords, suggestions } = await res.json()
 */

import { NextRequest, NextResponse } from 'next/server'

const SYSTEM_PROMPT = `You are a Quran Tajweed teacher. Analyse the student's recitation 
against the correct ayah text. Be precise and encouraging. Focus on:
1. Which words were correct and which were wrong
2. Common Tajweed mistakes (madd, ghunnah, qalqalah, etc.)
3. Specific advice for improvement

Respond ONLY in JSON format with this exact structure:
{
  "accuracy": number,
  "correctWords": string[],
  "wrongWords": string[],
  "skippedWords": string[],
  "suggestions": string[],
  "overallTip": string
}`

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: 'OPENAI_API_KEY not configured' },
      { status: 500 }
    )
  }

  try {
    const { recitedText, correctText, ayahRef } = await req.json()

    if (!recitedText || !correctText) {
      return NextResponse.json(
        { success: false, error: 'Missing recitedText or correctText' },
        { status: 400 }
      )
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `Ayah: ${ayahRef || 'Unknown'}
Correct: ${correctText}
Recited: ${recitedText}`,
          },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      }),
    })

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || '{}'
    const feedback = JSON.parse(content)

    return NextResponse.json({ success: true, ...feedback })
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Verification failed' },
      { status: 500 }
    )
  }
}
