/** Read a message aloud: ElevenLabs when connected, otherwise the device's own voice. */
import type { Lang } from './types'
import { elevenAudio, hasVoice } from './brain'
import { speak, stopSpeaking } from './speech'

let current: HTMLAudioElement | null = null

export function stopPlayback() {
  current?.pause()
  current = null
  stopSpeaking()
}

/** Plays text (or a recorded clip) and resolves when finished. Returns whether a fallback voice was used. */
export async function play(text: string, lang: Lang, opts: { audio?: string; rate?: number; device?: boolean } = {}): Promise<{ fallback: boolean }> {
  stopPlayback()
  const src = opts.audio ?? (hasVoice() && !opts.device ? await elevenAudio(text, lang) : null)
  if (src) {
    return new Promise((resolve) => {
      const a = new Audio(src)
      current = a
      a.onended = () => resolve({ fallback: false })
      a.onerror = () => resolve({ fallback: false })
      a.play().catch(() => resolve({ fallback: false }))
    })
  }
  return new Promise((resolve) => {
    const { fallback } = speak(text, lang, { rate: opts.rate, onEnd: () => resolve({ fallback }) })
  })
}
