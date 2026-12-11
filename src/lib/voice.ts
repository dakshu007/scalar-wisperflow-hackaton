/** Read a message aloud: ElevenLabs when connected, otherwise the device's own voice. */
import type { Lang } from './types'
import { elevenAudio, elevenDataUrl, hasVoice } from './brain'
import { speak, stopSpeaking } from './speech'
import { getState, setState } from './store'

const KEEP_VOICES = 12

/**
 * Right after sending, fetch each note's natural voice once and keep it with the note.
 * Every screen that shows the note (this phone, the helper's screen, the stage, WhatsApp)
 * then plays the same clip at once, even if the network drops a moment later.
 */
export async function recordVoices(messageIds: string[]) {
  if (!hasVoice()) return
  await Promise.all(messageIds.map(async (id) => {
    const m = getState().messages.find((x) => x.id === id)
    if (!m || m.audio || !m.native.trim()) return
    const audio = await elevenDataUrl(m.native, m.nativeLang, true)
    if (!audio) return
    setState((s) => ({ ...s, messages: s.messages.map((x) => (x.id === id ? { ...x, audio } : x)) }))
  }))
  // Clips are big: keep them for the newest notes only.
  const withVoice = getState().messages.filter((x) => x.from === 'employer' && x.audio).sort((a, b) => b.createdAt - a.createdAt)
  const old = new Set(withVoice.slice(KEEP_VOICES).map((x) => x.id))
  if (old.size) setState((s) => ({ ...s, messages: s.messages.map((x) => (old.has(x.id) ? { ...x, audio: undefined } : x)) }))
}

let current: HTMLAudioElement | null = null
let finish: (() => void) | null = null
/** Goes up every time playback is stopped or started, so a clip that was still loading knows it is no longer wanted. */
let turn = 0

export function stopPlayback() {
  turn++
  current?.pause()
  current = null
  // Whoever was waiting for that clip to end (the read-back, a "heard" tick) is told it ended.
  finish?.()
  finish = null
  stopSpeaking()
}

/** Plays text (or a recorded clip) and resolves when finished. Returns whether a fallback voice was used. */
export async function play(text: string, lang: Lang, opts: { audio?: string; rate?: number; device?: boolean } = {}): Promise<{ fallback: boolean }> {
  stopPlayback()
  const mine = turn
  const src = opts.audio ?? (hasVoice() && !opts.device ? await elevenAudio(text, lang) : null)
  // Stopped, or something else started, while the voice was loading: stay silent (it must not play into an open microphone).
  if (mine !== turn) return { fallback: false }
  if (src) {
    return new Promise((resolve) => {
      const a = new Audio(src)
      current = a
      const done = () => {
        if (finish === done) finish = null
        resolve({ fallback: false })
      }
      finish = done
      a.onended = done
      a.onerror = done
      a.play().catch(done)
    })
  }
  return new Promise((resolve) => {
    const { fallback } = speak(text, lang, { rate: opts.rate, onEnd: () => resolve({ fallback }) })
  })
}
