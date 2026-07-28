/**
 * ai.ts — AI Tutor for Quran memorisation feedback
 * 
 * Uses your OpenAI API key to compare a speech transcript with canonical
 * Quran text. It does not analyse audio or Tajweed.
 * 
 * ✅ Ready to use. Requires OPENAI_API_KEY in .env.local
 * 
 * 📦 To use: import { analyzeRecitation } from '@/lib/ai'
 */

export interface RecitationFeedback {
  accuracy: number            // 0-100
  correctWords: string[]      // Words the user got right
  wrongWords: string[]        // Words the user got wrong
  skippedWords: string[]      // Words the user missed
  suggestions: string[]       // AI feedback points
  overallTip: string          // One key advice
}

const SYSTEM_PROMPT = `Compare an Arabic speech transcript with the supplied canonical Quran text.
Be precise and encouraging. Focus only on textual correspondence:
1. Which words were correct and which were wrong
2. Which words appear omitted, inserted, or substituted
3. Specific advice about the textual differences

Do not claim to assess Tajweed, madd, ghunnah, qalqalah, makharij, timing,
pronunciation, or audio quality. You receive text only and cannot evaluate those.

Respond ONLY in JSON format with this exact structure:
{
  "accuracy": number,
  "correctWords": string[],
  "wrongWords": string[],
  "skippedWords": string[],
  "suggestions": string[],
  "overallTip": string
}`

export async function analyzeRecitation(
  recitedText: string,
  correctText: string,
  ayahReference: string
): Promise<RecitationFeedback> {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return {
      accuracy: 0,
      correctWords: [],
      wrongWords: [],
      skippedWords: [],
      suggestions: ['Set OPENAI_API_KEY in .env.local'],
      overallTip: 'API key not configured',
    }
  }

  try {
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
            content: `Ayah reference: ${ayahReference}
Correct text: ${correctText}
Student recited: ${recitedText}

Compare the transcript and canonical text and provide textual feedback.`,
          },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      }),
    })

    const data = await response.json()
    const content = data.choices?.[0]?.message?.content || '{}'
    return JSON.parse(content)
  } catch (error) {
    return {
      accuracy: 0,
      correctWords: [],
      wrongWords: [],
      skippedWords: [],
      suggestions: [error instanceof Error ? error.message : 'Analysis failed'],
      overallTip: 'Could not analyse recitation. Please try again.',
    }
  }
}
