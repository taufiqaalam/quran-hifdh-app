import { z } from 'zod'

const ayahKey = z.string().regex(/^(?:[1-9]|[1-9]\d|1[01]\d|114):[1-9]\d{0,2}$/)
const arabicTerm = z.string().trim().min(1).max(80)
const wordPosition = z.number().int().min(1).max(200)

const wordSelector = {
  ayah_key: ayahKey.optional(),
  word_position: wordPosition.optional(),
  word_text: arabicTerm.optional(),
}

const morphologyArguments = z
  .object({
    ...wordSelector,
    word: arabicTerm.optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (Boolean(value.ayah_key) === Boolean(value.word)) {
      context.addIssue({
        code: 'custom',
        message: 'Provide either ayah_key or word.',
      })
    }
    if (!value.ayah_key && (value.word_position || value.word_text)) {
      context.addIssue({
        code: 'custom',
        message: 'word_position and word_text require ayah_key.',
      })
    }
    if (value.word_position && value.word_text) {
      context.addIssue({
        code: 'custom',
        message: 'Use word_position or word_text, not both.',
      })
    }
  })

const paradigmArguments = z
  .object({
    ...wordSelector,
    lemma: arabicTerm.optional(),
    root: arabicTerm.optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const entryPoints = [value.ayah_key, value.lemma, value.root].filter(Boolean)
    if (entryPoints.length !== 1) {
      context.addIssue({
        code: 'custom',
        message: 'Provide exactly one of ayah_key, lemma, or root.',
      })
    }
    if (!value.ayah_key && (value.word_position || value.word_text)) {
      context.addIssue({
        code: 'custom',
        message: 'word_position and word_text require ayah_key.',
      })
    }
    if (value.word_position && value.word_text) {
      context.addIssue({
        code: 'custom',
        message: 'Use word_position or word_text, not both.',
      })
    }
  })

const concordanceArguments = z
  .object({
    ...wordSelector,
    word: arabicTerm.optional(),
    root: arabicTerm.optional(),
    lemma: arabicTerm.optional(),
    stem: arabicTerm.optional(),
    match_by: z.enum(['all', 'root', 'lemma', 'stem']).default('all'),
    group_by: z.enum(['verse', 'word']).default('verse'),
    rerank_from: z.union([ayahKey, z.literal('false')]).optional(),
    page: z.number().int().min(1).max(10_000).default(1),
    page_size: z.number().int().min(1).max(100).default(20),
  })
  .strict()
  .superRefine((value, context) => {
    const entryPoints = [
      value.ayah_key,
      value.word,
      value.root,
      value.lemma,
      value.stem,
    ].filter(Boolean)
    if (entryPoints.length !== 1) {
      context.addIssue({
        code: 'custom',
        message: 'Provide exactly one concordance entry point.',
      })
    }
    if (!value.ayah_key && (value.word_position || value.word_text)) {
      context.addIssue({
        code: 'custom',
        message: 'word_position and word_text require ayah_key.',
      })
    }
    if (value.word_position && value.word_text) {
      context.addIssue({
        code: 'custom',
        message: 'Use word_position or word_text, not both.',
      })
    }
  })

const metadataArguments = z
  .object({
    surah: z.number().int().min(1).max(114).optional(),
    ayah: z.number().int().min(1).max(300).optional(),
    juz: z.number().int().min(1).max(30).optional(),
    page: z.number().int().min(1).max(604).optional(),
    hizb: z.number().int().min(1).max(60).optional(),
    ruku: z.number().int().min(1).max(558).optional(),
    manzil: z.number().int().min(1).max(7).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    const entryPoints = [
      value.surah,
      value.juz,
      value.page,
      value.hizb,
      value.ruku,
      value.manzil,
    ].filter(value => value != null)
    if (entryPoints.length > 1) {
      context.addIssue({
        code: 'custom',
        message: 'Provide only one structural entry point.',
      })
    }
    if (value.ayah && !value.surah) {
      context.addIssue({
        code: 'custom',
        message: 'ayah requires surah.',
      })
    }
  })

export const quranStudyRequest = z.discriminatedUnion('tool', [
  z.object({ tool: z.literal('morphology'), arguments: morphologyArguments }),
  z.object({ tool: z.literal('paradigm'), arguments: paradigmArguments }),
  z.object({ tool: z.literal('concordance'), arguments: concordanceArguments }),
  z.object({ tool: z.literal('metadata'), arguments: metadataArguments }),
])

export type QuranStudyRequest = z.infer<typeof quranStudyRequest>

export const QURAN_STUDY_TOOLS = {
  morphology: 'fetch_word_morphology',
  paradigm: 'fetch_word_paradigm',
  concordance: 'fetch_word_concordance',
  metadata: 'fetch_quran_metadata',
} as const
