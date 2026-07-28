import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildTranscriptionPrompt,
  readRecitationReference,
  shouldTryFallbackModel,
} from '../lib/recitation/transcription.ts'

test('builds a bounded Quran reference without sending canonical text', () => {
  const formData = new FormData()
  formData.set('surahNumber', '78')
  formData.set('fromAyah', '1')
  formData.set('toAyah', '3')

  const reference = readRecitationReference(formData)
  const prompt = buildTranscriptionPrompt(reference)

  assert.deepEqual(reference, { surahNumber: 78, fromAyah: 1, toAyah: 3 })
  assert.match(prompt, /سورة رقم 78/)
  assert.match(prompt, /الآيات 1 إلى 3/)
  assert.doesNotMatch(prompt, /عَمَّ/)
})

test('rejects invalid recitation reference fields', () => {
  const formData = new FormData()
  formData.set('surahNumber', '0')
  formData.set('fromAyah', '5')
  formData.set('toAyah', '2')

  assert.deepEqual(
    readRecitationReference(formData),
    { surahNumber: null, fromAyah: null, toAyah: null },
  )
})

test('falls back only for a compatible primary-model error', () => {
  assert.equal(
    shouldTryFallbackModel(
      'gpt-4o-transcribe',
      'whisper-1',
      400,
      'unsupported response_format',
    ),
    true,
  )
  assert.equal(
    shouldTryFallbackModel(
      'gpt-4o-transcribe',
      'whisper-1',
      429,
      'rate limit',
    ),
    false,
  )
  assert.equal(
    shouldTryFallbackModel('whisper-1', 'whisper-1', 400, 'model error'),
    false,
  )
})
