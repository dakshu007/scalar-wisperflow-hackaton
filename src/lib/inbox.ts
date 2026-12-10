/**
 * Something shared into Unisay from another app: on Android, a helper's WhatsApp reply
 * (her words, or her voice note) sent with WhatsApp's own "Share" button. It waits here
 * until the employer says who it is from; then it becomes a reply like any other.
 */
import { useSyncExternalStore } from 'react'
import { onShare } from './native'
import { asAudio } from './reply'

export interface Incoming { text?: string; audio?: Blob }

// Shares wait in a line: one that arrives while another is being read is shown after it.
let queue: Incoming[] = []
let current: Incoming | null = null
const subs = new Set<() => void>()
const tell = () => { current = queue[0] ?? null; subs.forEach((f) => f()) }

export function offerIncoming(x: Incoming) {
  const text = x.text?.trim().slice(0, 2000)
  if (!text && !x.audio) return
  queue = [...queue, { text: text || undefined, audio: x.audio }].slice(-5)
  tell()
}
/** Done with (or dismissed) the share on screen; `item` makes sure it is still the one meant. */
export function clearIncoming(item?: Incoming | null) {
  if (item && queue[0] !== item) return
  queue = queue.slice(1)
  tell()
}
export const useIncoming = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => current)

function blobFrom(base64: string, mime: string, name: string): Blob | undefined {
  try {
    const bin = atob(base64)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return asAudio(new Blob([bytes], { type: mime }), name)
  } catch {
    return undefined
  }
}

let started = false
/** Called once when the app shell opens. Safe on the web, where nothing is ever shared in. */
export function watchShares() {
  if (started) return
  started = true
  onShare((s) => offerIncoming({ text: s.text, audio: s.audio ? blobFrom(s.audio, s.mime ?? '', s.name ?? '') : undefined }))
  // The same door for the browser checks (scripts/qa/voice-reply.cjs): only this page's own scripts can knock.
  window.addEventListener('unisay:share', (e) => {
    const d = (e as CustomEvent<Incoming>).detail
    if (d && typeof d === 'object') offerIncoming({ text: typeof d.text === 'string' ? d.text : undefined, audio: d.audio instanceof Blob ? d.audio : undefined })
  })
}
