export interface RecitationReference {
  surahNumber: number | null
  fromAyah: number | null
  toAyah: number | null
}

function safePositiveInteger(value: FormDataEntryValue | null, maximum: number): number | null {
  if (typeof value !== 'string') return null
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= maximum ? parsed : null
}

export function readRecitationReference(formData: FormData): RecitationReference {
  const surahNumber = safePositiveInteger(formData.get('surahNumber'), 114)
  const fromAyah = safePositiveInteger(formData.get('fromAyah'), 286)
  const toAyah = safePositiveInteger(formData.get('toAyah'), 286)

  if (
    surahNumber === null
    || fromAyah === null
    || toAyah === null
    || toAyah < fromAyah
  ) {
    return { surahNumber: null, fromAyah: null, toAyah: null }
  }

  return { surahNumber, fromAyah, toAyah }
}

export function buildTranscriptionPrompt(reference: RecitationReference): string {
  const base =
    'تلاوة قرآنية باللغة العربية الفصحى. اكتب فقط الكلمات التي سمعتها فعلاً بالعربية، دون شرح أو ترجمة، ولا تضف البسملة إلا إذا نطقها القارئ.'

  if (
    reference.surahNumber === null
    || reference.fromAyah === null
    || reference.toAyah === null
  ) {
    return base
  }

  const ayahReference = reference.fromAyah === reference.toAyah
    ? `الآية ${reference.fromAyah}`
    : `الآيات ${reference.fromAyah} إلى ${reference.toAyah}`

  return `${base} سياق الاستماع: سورة رقم ${reference.surahNumber}، ${ayahReference}.`
}

export function shouldTryFallbackModel(
  primaryModel: string,
  fallbackModel: string,
  status: number,
  errorText: string,
): boolean {
  return (
    primaryModel !== fallbackModel
    && [400, 403, 404, 422].includes(status)
    && /model|access|not found|does not exist|unsupported|response_format|prompt|temperature/i.test(errorText)
  )
}
