/**
 * A stronger listener, for noisy rooms and mixed languages.
 *
 * The phone's own speech recognition is the weak link in a loud hall: it mishears, or stops early.
 * With the voice key, Unisay can record what is said and let ElevenLabs turn it into words instead.
 * That reader is built for Indian languages and for people who mix two of them in one sentence.
 * It is also told this home's own words (the people's names, the jobs made here), the way a dictation
 * app keeps a personal dictionary, so an unusual name comes back spelled the way the home spells it.
 *
 * It is a switch in Settings, off by default, because it changes how talking feels: the words appear
 * after you stop, not while you speak, and the recording leaves the phone. It needs the AI key too,
 * because the words may come back in Tamil or Hindi script, which Claude reads and the offline reader
 * reads less well. One failure turns it off until the app is opened again, so the phone's own
 * recogniser takes over by itself.
 *
 * The same recorder is used with no switch when a browser has no speech recognition at all:
 * there, it is this or typing.
 */
import { getPrefs } from './prefs'
import { hasBrain, hasVoice, hearWords } from './brain'
import { getState } from './store'
import type { State } from './types'

let broken = false

const canRecord = () => typeof MediaRecorder !== 'undefined' && typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia)

/** Whether the next "Talk" should use the stronger listener. `deviceListens`: the phone or browser has its own recogniser. */
export function strongEars(deviceListens: boolean): boolean {
  if (broken || !hasVoice() || !canRecord()) return false
  return deviceListens ? getPrefs().strongEars && hasBrain() : true
}

/** For Settings: the switch is offered only when it can work. */
export const strongEarsPossible = () => hasVoice() && hasBrain() && canRecord()

export type End = 'done' | 'nothing' | 'cap' | 'tap' | 'cancel'

/**
 * Decides when the speaker has finished, from the loudness alone. Pure, so it can be tested.
 * A loud room is still a steady room: "loud" means clearly above the level the room sits at,
 * and that level is learned from the quietest stretches heard so far.
 */
export class Loudness {
  private room = -1
  private lastLoud = -1
  spoke = false
  /** `rms` 0..1, `ms` since listening began. Returns why to stop, or null to keep listening. */
  add(rms: number, ms: number): End | null {
    if (this.room < 0) this.room = rms
    // The room level follows quiet moments quickly and loud ones very slowly.
    this.room = rms < this.room ? this.room * 0.7 + rms * 0.3 : this.room * 0.995 + rms * 0.005
    const loud = rms > Math.max(0.07, this.room * 1.8 + 0.03)
    // The first 300 ms are for learning the room, not for hearing words.
    if (loud && ms >= 300) { this.spoke = true; this.lastLoud = ms }
    if (ms >= 30_000) return 'cap'
    if (!this.spoke) return ms >= 8000 ? 'nothing' : null
    return ms - this.lastLoud >= 2200 ? 'done' : null
  }
}

/**
 * This home's own words, for the reader to lean towards: the people's names and the jobs made here.
 * A dictation app asks you to type such a list; here the records already hold it. Pure, so it can be tested.
 * The reader's limits: no brackets or backslashes, at most 5 words and 50 letters each; we send at most 60.
 */
export function listenTerms(s: Pick<State, 'helpers' | 'settings'>): string[] {
  const raw = [...s.helpers.map((h) => h.name), ...s.helpers.map((h) => h.job?.label ?? ''), ...(s.settings.jobs ?? []).map((j) => j.label)]
  const seen = new Set<string>()
  const out: string[] = []
  for (const r of raw) {
    const w = r.replace(/[<>{}[\]\\]/g, ' ').replace(/\s+/g, ' ').trim()
    const key = w.toLowerCase()
    if (w.length < 2 || w.length > 50 || w.split(' ').length > 5 || seen.has(key)) continue
    seen.add(key)
    out.push(w)
  }
  return out.slice(0, 60)
}

export interface Heard { transcript: string; durationMs: number; error?: string }

/**
 * Records until the speaker stops (or "Finish speaking" is tapped), then asks ElevenLabs for the words.
 * Never throws: a refused microphone is `mic-denied`, a reader that did not answer is `strong-failed`.
 */
export async function listenStrong(o: { signal: AbortSignal; control: { finish?: () => void }; onLevel: (rms: number) => void; onReading: () => void }): Promise<Heard> {
  const started = Date.now()
  const empty: Heard = { transcript: '', durationMs: 0 }
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
  } catch {
    return { ...empty, error: 'mic-denied' }
  }
  const release = () => stream.getTracks().forEach((t) => t.stop())
  if (o.signal.aborted) { release(); return empty }

  let ac: AudioContext | null = null
  let timer = 0
  let settle: (why: End) => void = () => {}
  const end = new Promise<End>((resolve) => (settle = resolve))
  const onAbort = () => settle('cancel')
  const chunks: Blob[] = []
  let mr: MediaRecorder
  try {
    mr = new MediaRecorder(stream, { audioBitsPerSecond: 32_000 })
    mr.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    ac = new AudioContext()
    const an = ac.createAnalyser()
    an.fftSize = 512
    ac.createMediaStreamSource(stream).connect(an)
    const buf = new Uint8Array(an.fftSize)
    const meter = new Loudness()
    timer = window.setInterval(() => {
      an.getByteTimeDomainData(buf)
      let sum = 0
      for (const v of buf) sum += ((v - 128) / 128) ** 2
      const rms = Math.min(1, Math.sqrt(sum / buf.length) * 4)
      o.onLevel(rms)
      const why = meter.add(rms, Date.now() - started)
      if (why) settle(why)
    }, 50)
    o.control.finish = () => settle('tap')
    o.signal.addEventListener('abort', onAbort, { once: true })
    mr.start()
  } catch {
    clearInterval(timer)
    release()
    void ac?.close().catch(() => {})
    broken = true
    return { ...empty, error: 'strong-failed' }
  }

  const why = await end
  clearInterval(timer)
  o.control.finish = undefined
  o.signal.removeEventListener('abort', onAbort)
  const blob = await new Promise<Blob>((resolve) => {
    const done = () => resolve(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }))
    mr.onstop = done
    try { mr.stop() } catch { done() }
    // A recorder that never reports back must not hold the microphone screen open.
    setTimeout(done, 1500)
  })
  release()
  void ac.close().catch(() => {})
  const durationMs = Date.now() - started
  if (why === 'cancel') return empty
  if (why === 'nothing' || blob.size < 1500) return { transcript: '', durationMs }
  o.onReading()
  try {
    return { transcript: await hearWords(blob, 12_000, listenTerms(getState())), durationMs }
  } catch (e) {
    console.warn(e)
    broken = true
    return { transcript: '', durationMs, error: 'strong-failed' }
  }
}
