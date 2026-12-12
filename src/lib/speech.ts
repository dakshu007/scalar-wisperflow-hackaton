import { useCallback, useEffect, useRef, useState } from 'react'
import type { Lang } from './types'
import { LANGS } from './i18n'
import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { getPrefs } from './prefs'
import { toDevanagari } from './translit'
import { forSpeech } from './sayNumbers'
import { listenStrong, strongEars } from './ears'

const android = Capacitor.getPlatform() === 'android'

// If live words never arrive on this phone, the rest of the session uses the classic one-shot recogniser.
// One silent try is not proof (you may just not have spoken), two in a row is.
let liveWordsBroken = false
let silentTries = 0

/** How a listen ends. `hold`: the finger is still on the button, so pauses never end it (hold to talk). */
export interface ListenControl {
  finish?: () => void
  /** Hold to talk: while true, silence never ends the listen; letting go calls finish. */
  hold?: boolean
  /** Silence after words that ends a hands-free listen (ms). */
  gap?: number
  /** Called when hold ends but listening should go on hands-free (the finger was dropped on a choice). */
  unhold?: () => void
}

/**
 * Android, live: words appear while you speak, and short pauses between sentences don't end it.
 * The recogniser runs in dictation mode and reports through events, so the ending is decided here:
 *   - a pause after you have said something (2.5 s for a note, 4 s while naming people), or the recogniser's own "stopped"
 *   - 8 s with nothing heard at all
 *   - 90 s in total (a list of four people with their pay takes well over 30 s)
 * While the button is held, none of these end it: the phone's own recogniser is started again after each of its pauses,
 * and letting go ends it.
 * Throws only if listening could not start, so the caller can fall back to the classic way.
 */
export async function nativeListenLive(lang: string, signal: AbortSignal, onReady: (() => void) | undefined, onPartial: (text: string) => void, control?: ListenControl): Promise<ListenResult> {
  const started = Date.now()
  let done1 = '' // phrases already finished, when the phone starts its text again after a pause
  let latest = ''
  let gotEvent = false
  let stopping = false
  let timer = 0
  let watch = 0
  let restarting = false
  let settle: () => void = () => {}
  const done = new Promise<void>((resolve) => (settle = resolve))
  const after = (ms: number, fn: () => void) => { clearTimeout(timer); timer = window.setTimeout(fn, ms) }
  const gap = () => control?.gap ?? 2500
  const heard = () => Boolean(`${done1} ${latest}`.trim())
  const stop = () => {
    if (stopping) return
    stopping = true
    clearInterval(watch)
    void SpeechRecognition.stop().catch(() => {})
    after(1500, settle) // the final words normally arrive well inside this
  }
  const options = { language: lang, maxResults: 1, popup: false, partialResults: true }
  // Held: the phone's recogniser stopped by itself at a pause (or with an error, which sends no event). Start it again.
  const restart = () => {
    if (stopping || restarting || !control?.hold) return
    restarting = true
    window.setTimeout(() => {
      if (stopping || !control?.hold) { restarting = false; return }
      SpeechRecognition.start(options).then(() => { restarting = false }, () => { restarting = false; stop() })
    }, 350)
  }
  const words = await SpeechRecognition.addListener('partialResults', (d: { matches?: string[] }) => {
    gotEvent = true
    const t = (d.matches?.[0] ?? '').trim()
    if (t) {
      const was = latest.toLowerCase()
      const now = t.toLowerCase()
      if (was.length > now.length && was.endsWith(now)) {
        // the closing result repeats the tail of what we already have: nothing new
      } else {
        // Much shorter and starting differently: the phone began a new phrase. Keep the one before it.
        const restarted = was && t.length < latest.length * 0.6 && was.split(' ').slice(0, 2).join(' ') !== now.split(' ').slice(0, 2).join(' ')
        if (restarted) done1 = `${done1} ${latest}`.trim()
        latest = t
      }
      onPartial(`${done1} ${latest}`.trim())
    }
    if (stopping) after(500, settle)
    else if (control?.hold) clearTimeout(timer)
    else after(gap(), stop)
  })
  const state = await SpeechRecognition.addListener('listeningState', (d: { status?: string }) => {
    gotEvent = true
    if (d.status === 'stopped' && !stopping) {
      if (control?.hold) return restart()
      stopping = true
      after(1500, settle)
    }
  })
  const cap = window.setTimeout(stop, 90_000)
  const abort = () => {
    stopping = true
    void SpeechRecognition.stop().catch(() => {})
    settle()
  }
  signal.addEventListener('abort', abort, { once: true })
  try {
    await SpeechRecognition.start(options)
    if (control) {
      control.finish = stop // "Finish speaking" or letting go: stop now and keep what was heard
      control.unhold = () => { if (!stopping) after(heard() ? gap() : 8000, stop) }
    }
    onReady?.()
    after(8000, () => {
      if (control?.hold) return
      if (!gotEvent && ++silentTries >= 2) liveWordsBroken = true
      stop()
    })
    // An error ends the phone's recogniser without any event: while held, look every second and start it again.
    watch = window.setInterval(() => {
      if (!control?.hold || stopping || restarting) return
      SpeechRecognition.isListening().then((r) => { if (!r.listening) restart() }, () => {})
    }, 1200)
    await done
    if (gotEvent) silentTries = 0
    return { transcript: `${done1} ${latest}`.trim(), durationMs: Date.now() - started }
  } finally {
    clearTimeout(timer)
    clearTimeout(cap)
    clearInterval(watch)
    signal.removeEventListener('abort', abort)
    if (control) { control.finish = undefined; control.unhold = undefined }
    void words.remove()
    void state.remove()
    if (!stopping) void SpeechRecognition.stop().catch(() => {})
  }
}

async function nativeListen(lang: string, signal: AbortSignal, onReady?: () => void, onPartial?: (text: string) => void, control?: ListenControl): Promise<ListenResult> {
  const unavailable = { transcript: '', durationMs: 0, error: 'no-recognition' }
  if (!(await SpeechRecognition.available()).available || signal.aborted) return unavailable
  const permission = await SpeechRecognition.checkPermissions()
  const { speechRecognition } = permission.speechRecognition === 'granted' ? permission : await SpeechRecognition.requestPermissions()
  if (signal.aborted) return unavailable
  if (speechRecognition !== 'granted') return { ...unavailable, error: 'mic-denied' }
  if (onPartial && getPrefs().liveWords && !liveWordsBroken) {
    try {
      return await nativeListenLive(lang, signal, onReady, onPartial, control)
    } catch {
      liveWordsBroken = true // could not start that way: carry on with the classic recogniser below
      if (signal.aborted) return unavailable
    }
  }
  const started = Date.now()
  const result = SpeechRecognition.start({ language: lang, maxResults: 1, popup: false, partialResults: false })
  onReady?.()
  const stop = () => void SpeechRecognition.stop().catch(() => {})
  const finish = window.setTimeout(stop, 25_000)
  signal.addEventListener('abort', stop, { once: true })
  try {
    const { matches } = await result
    return { transcript: matches?.[0] ?? '', durationMs: Date.now() - started }
  } finally {
    clearTimeout(finish)
    signal.removeEventListener('abort', stop)
  }
}

/* ---------------- Speech recognition ---------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any

export const recognitionSupported = () =>
  android || (typeof window !== 'undefined' && !!((window as unknown as { SpeechRecognition?: SR }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: SR }).webkitSpeechRecognition))

function makeRecognizer(lang: string): SR | null {
  const W = window as unknown as { SpeechRecognition?: SR; webkitSpeechRecognition?: SR }
  const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition
  if (!Ctor) return null
  const r = new Ctor()
  r.lang = lang
  r.interimResults = true
  r.continuous = true
  r.maxAlternatives = 1
  return r
}

export interface ListenResult {
  transcript: string
  audio?: string
  durationMs: number
  error?: string
}

/**
 * Mic + live transcript + audio level + optional recording, as one hook.
 * Works with press-and-hold and with tap-to-toggle.
 */
export function useVoice(opts: { lang: string; record?: boolean }) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [level, setLevel] = useState(0)
  const [levels, setLevels] = useState<number[]>(() => Array(24).fill(0.05))
  const rec = useRef<SR | null>(null)
  const finalText = useRef('')
  const stream = useRef<MediaStream | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const raf = useRef(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const started = useRef(0)
  const resolver = useRef<((r: ListenResult) => void) | null>(null)
  const errorRef = useRef<string | undefined>()
  const interimRef = useRef('')
  const native = useRef<AbortController>()
  const nativeReady = useRef(false)
  const nativeControl = useRef<ListenControl>({})
  // Hold to talk (web): while held, pauses never end the listen; after it, a pause after words does.
  const holdRef = useRef(false)
  const gapRef = useRef(2500)
  const quiet = useRef(0)
  const said0 = useRef('') // words from before the browser's recogniser was started again (held)
  const strong = useRef<AbortController>()
  const strongControl = useRef<{ finish?: () => void }>({})

  const cleanupAudio = () => {
    cancelAnimationFrame(raf.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
    ctx.current?.close().catch(() => {})
    ctx.current = null
    setLevel(0)
    setLevels(Array(24).fill(0.05))
  }

  const finish = useCallback(async () => {
    const durationMs = Date.now() - started.current
    let audio: string | undefined
    if (recorder.current && recorder.current.state !== 'inactive') {
      audio = await new Promise<string | undefined>((resolve) => {
        const r = recorder.current!
        r.onstop = () => {
          const blob = new Blob(chunks.current, { type: r.mimeType || 'audio/webm' })
          if (blob.size < 800) return resolve(undefined)
          const fr = new FileReader()
          fr.onload = () => resolve(fr.result as string)
          fr.readAsDataURL(blob)
        }
        r.stop()
      })
    }
    cleanupAudio()
    setListening(false)
    const transcript = finalText.current.trim()
    resolver.current?.({ transcript: transcript || interimRef.current.trim(), audio, durationMs, error: errorRef.current })
    resolver.current = null
  }, [])

  /** Hands-free from now on: a pause after words ends the listen (a few seconds' grace if nothing was said yet). */
  const armQuiet = useCallback((ms?: number) => {
    clearTimeout(quiet.current)
    if (holdRef.current || !resolver.current) return
    quiet.current = window.setTimeout(() => { if (resolver.current && !holdRef.current) rec.current?.stop() }, ms ?? (interimRef.current.trim() ? gapRef.current : 8000))
  }, [])

  const start = useCallback(async (how?: { hold?: boolean; gap?: number }): Promise<ListenResult> => {
    holdRef.current = Boolean(how?.hold)
    gapRef.current = how?.gap ?? 2500
    nativeControl.current.hold = holdRef.current
    nativeControl.current.gap = gapRef.current
    // The stronger listener (Settings), or the only listener on a browser with no speech recognition: record, then read.
    if (!opts.record && strongEars(recognitionSupported())) {
      const empty = { transcript: '', durationMs: 0 }
      if (strong.current || native.current || resolver.current) return empty
      const controller = new AbortController()
      strong.current = controller
      setInterim('')
      setListening(true)
      const hist: number[] = Array(24).fill(0.05)
      try {
        const r = await listenStrong({
          signal: controller.signal,
          control: strongControl.current,
          onLevel: (rms) => { hist.push(Math.max(0.06, rms)); hist.shift(); setLevel(rms); setLevels([...hist]) },
          onReading: () => { setLevel(0); setLevels(Array(24).fill(0.08)); setInterim('Reading what you said...') },
        })
        return controller.signal.aborted ? empty : r
      } finally {
        if (strong.current === controller) {
          strong.current = undefined
          setListening(false)
          setInterim('')
          setLevel(0)
          setLevels(Array(24).fill(0.05))
        }
      }
    }
    if (android) {
      const empty = { transcript: '', durationMs: 0 }
      if (native.current) return empty
      const controller = new AbortController()
      native.current = controller
      setInterim('')
      setListening(true)
      // The phone gives no sound level, so the orb moves each time new words arrive.
      let calm = 0
      const onWords = (t: string) => {
        setInterim(t)
        setLevels(Array.from({ length: 24 }, () => 0.3 + Math.random() * 0.6))
        clearTimeout(calm)
        calm = window.setTimeout(() => setLevels(Array(24).fill(0.08)), 420)
      }
      try {
        const result = await nativeListen(opts.lang, controller.signal, () => { nativeReady.current = true }, onWords, nativeControl.current)
        return controller.signal.aborted ? empty : result
      } catch {
        return empty
      } finally {
        clearTimeout(calm)
        setLevels(Array(24).fill(0.05))
        if (native.current === controller) {
          native.current = undefined
          nativeReady.current = false
          setListening(false)
        }
      }
    }
    if (resolver.current) return { transcript: '', durationMs: 0 }
    finalText.current = ''
    interimRef.current = ''
    said0.current = ''
    errorRef.current = undefined
    setInterim('')
    started.current = Date.now()
    setListening(true)

    const done = new Promise<ListenResult>((resolve) => (resolver.current = resolve))

    // Audio level meter (+ recording for helper replies)
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      if (!resolver.current) {
        s.getTracks().forEach(track => track.stop())
        return done
      }
      stream.current = s
      const ac = new AudioContext()
      ctx.current = ac
      const src = ac.createMediaStreamSource(s)
      const an = ac.createAnalyser()
      an.fftSize = 512
      src.connect(an)
      const buf = new Uint8Array(an.fftSize)
      const hist: number[] = Array(24).fill(0.05)
      const tick = () => {
        an.getByteTimeDomainData(buf)
        let sum = 0
        for (const v of buf) sum += ((v - 128) / 128) ** 2
        const rms = Math.min(1, Math.sqrt(sum / buf.length) * 4)
        hist.push(Math.max(0.06, rms))
        hist.shift()
        setLevel(rms)
        setLevels([...hist])
        raf.current = requestAnimationFrame(tick)
      }
      tick()
      if (opts.record && typeof MediaRecorder !== 'undefined') {
        chunks.current = []
        const mr = new MediaRecorder(s, { audioBitsPerSecond: 24000 })
        mr.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
        mr.start()
        recorder.current = mr
      }
    } catch {
      errorRef.current = 'mic-denied'
    }

    const r = makeRecognizer(opts.lang)
    rec.current = r
    if (r) {
      r.onresult = (e: SR) => {
        let fin = ''
        let int = ''
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i]
          if (res.isFinal) fin += res[0].transcript + ' '
          else int += res[0].transcript
        }
        const before = said0.current ? `${said0.current} ` : ''
        finalText.current = before + fin
        interimRef.current = before + fin + int
        setInterim((before + fin + int).trim())
        if (!opts.record) armQuiet()
      }
      r.onerror = (e: SR) => {
        if (e.error !== 'no-speech' && e.error !== 'aborted') errorRef.current = e.error
      }
      r.onend = () => {
        // Held: the browser stopped at a pause. Keep what was said and listen again.
        if (resolver.current && holdRef.current) {
          said0.current = interimRef.current.trim()
          try { r.start(); return } catch { /* could not start again: finish below */ }
        }
        clearTimeout(quiet.current)
        if (resolver.current) finish()
      }
      try {
        r.start()
      } catch {
        /* already started */
      }
      if (!opts.record) armQuiet(8000)
    } else {
      errorRef.current = errorRef.current || 'no-recognition'
      if (!opts.record || !recorder.current) void finish()
    }
    return done
  }, [opts.lang, opts.record, finish, armQuiet])

  /** Hold to talk: off = the finger left the button. finishNow: it was let go, so end now; otherwise go on hands-free. */
  const release = useCallback((finishNow: boolean, gap?: number) => {
    holdRef.current = false
    nativeControl.current.hold = false
    if (gap) { gapRef.current = gap; nativeControl.current.gap = gap }
    if (finishNow) return stopRef.current()
    if (android) nativeControl.current.unhold?.()
    else armQuiet()
  }, [armQuiet])

  const stopRef = useRef<() => void>(() => {})
  const stop = useCallback(() => {
    holdRef.current = false
    nativeControl.current.hold = false
    clearTimeout(quiet.current)
    if (strong.current) { strongControl.current.finish?.(); return }
    if (android) {
      if (nativeControl.current.finish) nativeControl.current.finish()
      else if (nativeReady.current) void SpeechRecognition.stop().catch(() => {})
      return
    }
    if (!resolver.current) return
    if (rec.current) {
      try {
        rec.current.stop()
      } catch {
        finish()
      }
      // Some browsers never fire onend after stop(); guarantee completion.
      setTimeout(() => resolver.current && finish(), 1200)
    } else finish()
  }, [finish])

  const cancel = useCallback(() => {
    holdRef.current = false
    nativeControl.current.hold = false
    clearTimeout(quiet.current)
    strong.current?.abort()
    strong.current = undefined
    native.current?.abort()
    native.current = undefined
    nativeReady.current = false
    resolver.current?.({ transcript: '', durationMs: 0 })
    resolver.current = null
    try { rec.current?.abort() } catch { /* noop */ }
    try { recorder.current?.state !== 'inactive' && recorder.current?.stop() } catch { /* noop */ }
    cleanupAudio()
    setListening(false)
    setInterim('')
  }, [])

  stopRef.current = stop
  useEffect(() => () => cancel(), [cancel])

  return { listening, interim, level, levels, start, stop, cancel, release }
}

/**
 * A spoken answer to "Say yes to send". Only a short, clear answer counts: a presenter saying
 * "okay, so here are four cards" next to the mic must never send anything.
 */
export function yesNo(heard: string): 'yes' | 'no' | null {
  const words = heard.toLowerCase().replace(/[^a-z\s]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (!words.length || words.length > 3) return null
  const filler = new Set(['please', 'it', 'them', 'now', 'pannu', 'pannunga', 'karo', 'do', 'kar'])
  const core = words.filter((w) => !filler.has(w))
  if (!core.length) return null
  if (core.every((w) => /^(yes|yeah|yep|yup|send|seri|sari|haan|haanji|anuppu|bhej|bhejo|confirm|houdu|kalisi)$/.test(w))) return 'yes'
  if (core.every((w) => /^(no|nope|venaam|vendam|venam|nahi|nahin|cancel|beda)$/.test(w))) return 'no'
  return null
}

/** Listen briefly for a yes / no style answer ("seri", "haan", "send", "venaam"). */
export function listenForYesNo(timeoutMs = 6000): { promise: Promise<'yes' | 'no' | null>; cancel: () => void } {
  if (android) {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), timeoutMs)
    const promise = nativeListen('en-IN', controller.signal).then(({ transcript }) => {
      if (controller.signal.aborted) return null
      return yesNo(transcript)
    }).catch(() => null).finally(() => clearTimeout(timer))
    return { promise, cancel: () => controller.abort() }
  }
  const r = makeRecognizer('en-IN')
  if (!r) return { promise: Promise.resolve(null), cancel: () => {} }
  r.continuous = false
  let settled = false
  let timer = 0
  const promise = new Promise<'yes' | 'no' | null>((resolve) => {
    const done = (v: 'yes' | 'no' | null) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try { r.abort() } catch { /* noop */ }
      resolve(v)
    }
    r.onresult = (e: SR) => {
      const v = yesNo(Array.from(e.results as ArrayLike<SR>).map((x: SR) => x[0].transcript).join(' '))
      if (v) done(v)
    }
    r.onend = () => done(null)
    r.onerror = () => done(null)
    timer = window.setTimeout(() => done(null), timeoutMs)
    try { r.start() } catch { done(null) }
  })
  return { promise, cancel: () => { settled = true; clearTimeout(timer); try { r.abort() } catch { /* noop */ } } }
}

/* ---------------- Text to speech ---------------- */

let voicesCache: SpeechSynthesisVoice[] = []
const loadVoices = () => {
  if (typeof speechSynthesis === 'undefined') return []
  voicesCache = speechSynthesis.getVoices()
  return voicesCache
}
if (typeof speechSynthesis !== 'undefined') {
  loadVoices()
  speechSynthesis.onvoiceschanged = loadVoices
}

export function voiceFor(lang: Lang): { voice?: SpeechSynthesisVoice; bcp: string; fallback: boolean } {
  const voices = voicesCache.length ? voicesCache : loadVoices()
  const bcp = LANGS[lang].bcp
  const prefix = bcp.split('-')[0]
  const exact = voices.find((v) => v.lang.replace('_', '-').toLowerCase() === bcp.toLowerCase()) || voices.find((v) => v.lang.toLowerCase().startsWith(prefix))
  if (exact) return { voice: exact, bcp, fallback: false }
  if (lang === 'en') return { voice: voices.find((v) => /en[-_]IN/i.test(v.lang)) || voices.find((v) => v.lang.startsWith('en')), bcp, fallback: false }
  const hi = voices.find((v) => v.lang.toLowerCase().startsWith('hi'))
  return { voice: hi, bcp: hi ? 'hi-IN' : bcp, fallback: true }
}

/**
 * In a browser: can this phone read the language aloud? 'own' = it has that voice, 'hindi' = a Hindi
 * voice will read it, 'none' = it will stay silent, 'unknown' = the voice list has not arrived yet.
 */
export function voiceState(lang: Lang): 'own' | 'hindi' | 'none' | 'unknown' {
  if (typeof speechSynthesis === 'undefined') return 'none'
  const voices = voicesCache.length ? voicesCache : loadVoices()
  if (!voices.length) return 'unknown'
  const v = voiceFor(lang)
  return !v.fallback ? (v.voice ? 'own' : 'none') : v.voice ? 'hindi' : 'none'
}

/** The phone voice's pace: a little slower than normal, so a note is easy to follow. */
const RATE = 0.9

export function speak(raw: string, lang: Lang, opts: { rate?: number; onEnd?: () => void } = {}): { fallback: boolean } {
  // Money as "500 rupees" in her language, no commas inside numbers (sayNumbers.ts).
  const text = forSpeech(raw, lang)
  if (android && text) {
    const bcp = LANGS[lang].bcp
    // No voice for this language on the phone: the Hindi voice reads the same words, written in Devanagari.
    void TextToSpeech.isLanguageSupported({ lang: bcp })
      .then(({ supported }) => TextToSpeech.speak(supported ? { text, lang: bcp, rate: opts.rate ?? RATE } : { text: toDevanagari(text), lang: 'hi-IN', rate: opts.rate ?? RATE }))
      .catch(() => {})
      .finally(() => opts.onEnd?.())
    return { fallback: false }
  }
  if (typeof speechSynthesis === 'undefined' || !text) {
    opts.onEnd?.()
    return { fallback: true }
  }
  speechSynthesis.cancel()
  const { voice, bcp, fallback } = voiceFor(lang)
  // A Hindi voice standing in for a missing one gets the words in Devanagari, so it can read them.
  const u = new SpeechSynthesisUtterance(fallback && voice ? toDevanagari(text) : text)
  u.lang = bcp
  if (voice) u.voice = voice
  u.rate = opts.rate ?? RATE
  u.onend = () => opts.onEnd?.()
  u.onerror = () => opts.onEnd?.()
  speechSynthesis.speak(u)
  return { fallback }
}

export function stopSpeaking() {
  if (android) void TextToSpeech.stop().catch(() => {})
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
}

/** Short two-note "sent" chime. */
export function chime() {
  try {
    const ac = new AudioContext()
    const now = ac.currentTime
    ;[660, 990].forEach((f, i) => {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.frequency.value = f
      o.type = 'sine'
      g.gain.setValueAtTime(0.0001, now + i * 0.12)
      g.gain.exponentialRampToValueAtTime(0.18, now + i * 0.12 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.25)
      o.connect(g).connect(ac.destination)
      o.start(now + i * 0.12)
      o.stop(now + i * 0.12 + 0.3)
    })
    setTimeout(() => ac.close(), 800)
  } catch {
    /* no audio */
  }
}
