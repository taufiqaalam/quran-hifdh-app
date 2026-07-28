export const MIN_RECORDING_BYTES = 512

const RECORDING_FORMATS = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
] as const

export function getRecordingOptions(): MediaRecorderOptions | undefined {
  const supportedType = RECORDING_FORMATS.find(type => MediaRecorder.isTypeSupported(type))
  return supportedType ? { mimeType: supportedType } : undefined
}

export function getRecordingFileName(mimeType: string): string {
  if (mimeType.includes('mp4')) return 'recording.m4a'
  if (mimeType.includes('ogg')) return 'recording.ogg'
  return 'recording.webm'
}
