/**
 * Language from her voice. Many employers do not know which language a new helper speaks at home
 * ("she is from the north" could be Hindi, Bengali or Odia). She says a few words into the phone
 * and Unisay sets the language. Needs the voice key and the internet (ElevenLabs speech-to-text).
 */
import type { Lang } from './types'
import { transcribeWithLanguage } from './brain'

const CODES: Record<string, Lang> = {
  en: 'en', eng: 'en', hi: 'hi', hin: 'hi', bn: 'bn', ben: 'bn', or: 'or', ori: 'or', ory: 'or',
  ta: 'ta', tam: 'ta', te: 'te', tel: 'te', kn: 'kn', kan: 'kn',
}

/** "ben", "bn", "bn-IN" -> 'bn'. Null for a language Unisay does not write notes in. */
export function langFromCode(code?: string): Lang | null {
  if (!code) return null
  return CODES[code.trim().toLowerCase().split(/[-_]/)[0]] ?? null
}

/** The script the words were written in is a second opinion when the service gives no usable code. */
export function langFromScript(text: string): Lang | null {
  const n = (re: RegExp) => (text.match(re) ?? []).length
  const counts: [Lang, number][] = [['hi', n(/[ऀ-ॿ]/g)], ['bn', n(/[ঀ-৿]/g)], ['or', n(/[଀-୿]/g)], ['ta', n(/[஀-௿]/g)], ['te', n(/[ఀ-౿]/g)], ['kn', n(/[ಀ-೿]/g)]]
  const top = counts.sort((a, b) => b[1] - a[1])[0]
  return top[1] >= 3 ? top[0] : null
}

/** Record the microphone for a few seconds. Rejects with a sentence the user can read. */
export async function recordClip(ms: number): Promise<Blob> {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') throw new Error('This phone cannot record here. Pick the language from the list.')
  let stream: MediaStream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { throw new Error('Unisay needs the microphone. Allow it, or pick the language from the list.') }
  try {
    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    const done = new Promise<void>((resolve) => { rec.onstop = () => resolve() })
    rec.start()
    await new Promise((r) => setTimeout(r, ms))
    rec.stop()
    await done
    const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
    if (blob.size < 800) throw new Error('Nothing was recorded. Try once more.')
    return blob
  } finally {
    stream.getTracks().forEach((t) => t.stop())
  }
}

/** Listen for a few seconds and say which language it was. `lang` is null when it could not be told. */
export async function hearLanguage(ms = 6000): Promise<{ lang: Lang | null; text: string }> {
  const clip = await recordClip(ms)
  const { text, code } = await transcribeWithLanguage(clip)
  return { lang: langFromScript(text) ?? langFromCode(code), text }
}
