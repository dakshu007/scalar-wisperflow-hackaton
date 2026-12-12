/**
 * AI connections, kept on the device.
 *
 * One paste box accepts any supported key; the provider is detected from the
 * key's shape and verified with a tiny request before it is saved:
 *   - "brain" (understanding + translation): Claude, Gemini or OpenAI
 *   - "voice" (natural read-aloud in every language): ElevenLabs
 * Without keys the app still works: the offline parser and verified templates
 * cover everyday sentences, and the device's own voice reads messages aloud.
 */
import { useSyncExternalStore } from 'react'
import type { Lang } from './types'
import { getPrefs } from './prefs'
import { forSpeech } from './sayNumbers'

export type BrainProvider = 'claude' | 'gemini' | 'openai'
export type KeyKind = BrainProvider | 'elevenlabs'

export interface BrainConfig { provider: BrainProvider; key: string; model: string; builtIn?: boolean }
export interface VoiceConfig { key: string; voiceId: string; voiceName: string; builtIn?: boolean }
export interface AIConfig { brain?: BrainConfig; voice?: VoiceConfig; v?: number }

export const PROVIDER_LABEL: Record<KeyKind, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  openai: 'OpenAI',
  elevenlabs: 'ElevenLabs',
}

export const DEFAULT_MODEL: Record<BrainProvider, string> = {
  claude: 'claude-opus-5-5',
  gemini: 'gemini-flash-latest',
  openai: 'gpt-5-mini',
}

/** Claude models offered in Settings. Opus is the default; the others are there if the network is slow. */
export const CLAUDE_MODELS = [
  { id: 'claude-opus-5-5', label: 'Opus 5.5', note: 'Smartest' },
  { id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', note: 'Balanced' },
  { id: 'claude-haiku-5-5', label: 'Haiku 5.5', note: 'Fastest' },
] as const

// Bump when the default model changes, so saved connections move to it once.
const CONFIG_VERSION = 2

// Jessica: a premade ElevenLabs voice every account has - bright, warm and clear.
const FALLBACK_VOICE = { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica' }
// Medium pace, steady and clear for listeners who don't read.
// A calm, clear pace: a little under normal speed (the owner found 0.95 slightly fast on WhatsApp).
const VOICE_SETTINGS = { stability: 0.6, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed: 0.9 }
// 128 kbps: the clip is also the file a helper plays on WhatsApp, so it is kept clean.
const VOICE_FORMAT = 'mp3_44100_128'
/** The newest, most natural voice model (ElevenLabs v4). It is offered through the Text to Dialogue API only. */
export const BEST_VOICE_MODEL = 'eleven_v4'
/** The fastest model, for an answer someone is waiting to hear (English, Hindi and Tamil only). */
const FAST_VOICE_MODEL = 'eleven_flash_v2_5'

const STORE = 'unisay:ai'
let config: AIConfig = read()
const listeners = new Set<() => void>()

function read(): AIConfig {
  try {
    const saved = localStorage.getItem(STORE)
    if (saved !== null) return upgrade(JSON.parse(saved) ?? {})
    // First launch of a build that ships keys (Android build only, from GitHub secrets).
    const built = { ...builtInConfig(), v: CONFIG_VERSION }
    if (built.brain || built.voice) localStorage.setItem(STORE, JSON.stringify(built))
    return built
  } catch {
    return {}
  }
}

/**
 * A connection saved by an older build moves to this build's model once; later choices in Settings stick.
 * Built-in keys always follow the build: a new APK with rotated keys must not keep using the old ones.
 */
function upgrade(cfg: AIConfig): AIConfig {
  const built = builtInConfig()
  const next: AIConfig = { ...cfg, v: CONFIG_VERSION }
  let changed = cfg.v !== CONFIG_VERSION
  if (cfg.brain && cfg.v !== CONFIG_VERSION) {
    const model = cfg.brain.builtIn && built.brain?.provider === cfg.brain.provider ? built.brain.model : DEFAULT_MODEL[cfg.brain.provider]
    next.brain = { ...cfg.brain, model }
  }
  if (next.brain?.builtIn && built.brain && built.brain.key !== next.brain.key) {
    next.brain = { ...built.brain, model: built.brain.provider === next.brain.provider ? next.brain.model : built.brain.model }
    changed = true
  }
  if (next.voice?.builtIn && built.voice && built.voice.key !== next.voice.key) {
    next.voice = built.voice
    changed = true
  }
  if (!changed) return cfg
  try { localStorage.setItem(STORE, JSON.stringify(next)) } catch { /* private mode */ }
  return next
}

// Keys pasted in one phone of the live stage reach the other phones (same browser) at once.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE) return
    config = read()
    listeners.forEach((l) => l())
  })
}

/**
 * Keys supplied at build time through VITE_BRAIN_KEY / VITE_VOICE_KEY.
 * Only the Android workflow sets these; the website and Docker builds ship none.
 * They are used once on first launch, and removing them in Settings sticks.
 */
function builtInConfig(): AIConfig {
  const env = import.meta.env as Record<string, string | undefined>
  const out: AIConfig = {}
  for (const raw of [env.VITE_BRAIN_KEY, env.VITE_VOICE_KEY]) {
    const key = raw?.trim()
    const kind = key ? detectKey(key) : null
    if (!key || !kind) continue
    if (kind === 'elevenlabs') out.voice = { key, voiceId: FALLBACK_VOICE.id, voiceName: FALLBACK_VOICE.name, builtIn: true }
    else out.brain = { provider: kind, key, model: env.VITE_BRAIN_MODEL?.trim() || DEFAULT_MODEL[kind], builtIn: true }
  }
  return out
}

function write(next: AIConfig) {
  next = { ...next, v: CONFIG_VERSION }
  config = next
  try { localStorage.setItem(STORE, JSON.stringify(next)) } catch { /* private mode */ }
  listeners.forEach((l) => l())
}

export const getAI = () => config
// "Keep everything on this phone" (Settings) switches the AI and the online voices off, keys or not.
export const hasBrain = () => Boolean(config.brain?.key) && !getPrefs().localOnly
export const hasVoice = () => Boolean(config.voice?.key) && !getPrefs().localOnly

export function useAI() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => config)
}

export function forget(part: 'brain' | 'voice') {
  const next = { ...config }
  delete next[part]
  write(next)
}

/** Recognise a provider from the key's prefix. */
export function detectKey(raw: string): KeyKind | null {
  const key = raw.trim()
  if (/^sk-ant-/.test(key)) return 'claude'
  if (/^AIza[0-9A-Za-z_-]{20,}$/.test(key)) return 'gemini'
  if (/^sk_[0-9a-f]{20,}$/i.test(key)) return 'elevenlabs'
  if (/^sk-[A-Za-z0-9_-]{20,}$/.test(key)) return 'openai'
  return null
}

/* ---------------- Brain ---------------- */

function explain(status: number, provider: string) {
  if (status === 401 || status === 403) return `${provider} rejected this key. Check it and its permissions.`
  if (status === 404) return `${provider} doesn't offer that model on this key.`
  if (status === 429) return `${provider} quota reached. Try again shortly.`
  if (status === 400 || status === 402) return `${provider} refused the request. Check billing on your account.`
  return `${provider} returned an error (${status}). Try again.`
}

/**
 * Speed settings for Claude, best first. Short household sentences need a quick answer,
 * not deep thought, so every current model runs at low effort; Opus 5.5 also runs in
 * fast mode. If the API refuses a setting (fast mode has its own rate limit, older
 * models don't know "effort"), the next plainer one is used and remembered.
 */
function claudeTunings(model: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const current = /^claude-(fable|opus|sonnet|haiku)-5|^claude-(opus|sonnet)-4-[6-8]/.test(model)
  if (/^claude-opus-5-5/.test(model)) out.push({ output_config: { effort: 'low' }, speed: 'fast' })
  if (current) out.push({ output_config: { effort: 'low' } })
  out.push({})
  return out
}
const tuningStart = new Map<string, number>()

async function callClaude(b: BrainConfig, system: string, user: string, maxTokens: number, signal: AbortSignal): Promise<string> {
  const tunings = claudeTunings(b.model)
  let res: Response | null = null
  for (let i = Math.min(tuningStart.get(b.model) ?? 0, tunings.length - 1); i < tunings.length; i++) {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': b.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: b.model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }], ...tunings[i] }),
    })
    if (res.ok) {
      tuningStart.set(b.model, i)
      break
    }
    // Only a refused setting is worth a plainer retry; a bad key or missing model is not.
    if (![400, 429, 529].includes(res.status) || i === tunings.length - 1) break
  }
  if (!res || !res.ok) throw new Error(explain(res?.status ?? 0, 'Claude'))
  const data = await res.json()
  if (data.stop_reason === 'refusal') throw new Error('Claude declined this one.')
  return (data.content ?? []).filter((p: { type: string }) => p.type === 'text').map((p: { text: string }) => p.text).join('\n')
}

// If Opus is slow on this network (over 6 s, or it timed out), the rest of the session uses Sonnet 5.5.
// Nothing is saved: the next launch tries the chosen model again.
const SLOW_MS = 6000
const FASTER = 'claude-sonnet-5-5'
let switchedForSpeed = false
export const isSwitchedForSpeed = () => switchedForSpeed

// Short timeouts keep the app snappy on weak networks: the offline parser takes over fast.
async function callBrain(b: BrainConfig, system: string, user: string, json: boolean, maxTokens = 8000, timeoutMs = 15_000): Promise<string> {
  const signal = AbortSignal.timeout(timeoutMs)
  if (b.provider === 'claude') {
    const slowModel = /opus/.test(b.model)
    const model = slowModel && switchedForSpeed ? FASTER : b.model
    const t0 = Date.now()
    try {
      const out = await callClaude({ ...b, model }, system, user, maxTokens, signal)
      if (slowModel && model === b.model && Date.now() - t0 > SLOW_MS) switchedForSpeed = true
      return out
    } catch (e) {
      if (slowModel && model === b.model && Date.now() - t0 > SLOW_MS) switchedForSpeed = true
      throw e
    }
  }
  if (b.provider === 'gemini') {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(b.model)}:generateContent?key=${encodeURIComponent(b.key)}`, {
      method: 'POST',
      signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { maxOutputTokens: maxTokens, ...(json ? { responseMimeType: 'application/json' } : {}) },
      }),
    })
    if (!res.ok) throw new Error(explain(res.status, 'Gemini'))
    const data = await res.json()
    return data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? ''
  }
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${b.key}` },
    body: JSON.stringify({
      model: b.model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  })
  if (!res.ok) throw new Error(explain(res.status, 'OpenAI'))
  const data = await res.json()
  return data?.choices?.[0]?.message?.content ?? ''
}

/** Ask the connected brain for JSON. Throws when no brain is connected. */
export async function askJSON<T>(system: string, user: string, timeoutMs = 15_000): Promise<T> {
  const b = config.brain
  if (!b) throw new Error('No AI connected.')
  const text = await callBrain(b, system, `${user}\n\nReturn only JSON.`, true, 8000, timeoutMs)
  // Tolerate a code fence or a stray sentence around the object: take the first complete {...}.
  const body = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')
  const a = body.indexOf('{')
  if (a < 0) return JSON.parse(body) as T
  let depth = 0
  let inString = false
  for (let i = a; i < body.length; i++) {
    const ch = body[i]
    if (inString) {
      if (ch === '\\') i++
      else if (ch === '"') inString = false
    } else if (ch === '"') inString = true
    else if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) return JSON.parse(body.slice(a, i + 1)) as T
  }
  return JSON.parse(body.slice(a)) as T
}

/** Which brain is answering, for the "Understood by ..." line. */
export const brainLabel = () => (config.brain ? (config.brain.provider === 'claude' && switchedForSpeed && /opus/.test(config.brain.model) ? 'Claude Sonnet (switched for speed)' : PROVIDER_LABEL[config.brain.provider]) : '')

/* ---------------- Voice (ElevenLabs) ---------------- */

async function elevenFetch(path: string, key: string, init: RequestInit = {}, timeoutMs = 10_000) {
  return fetch(`https://api.elevenlabs.io${path}`, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'xi-api-key': key, ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers ?? {}) },
  })
}

/** An answer the voice service gave as a refusal (not a slow network): that model is skipped from then on. */
class VoiceRefused extends Error {
  constructor(public status: number, msg: string) { super(msg) }
}

async function synth(v: VoiceConfig, text: string, model: string, timeoutMs = 10_000, lang?: Lang) {
  // v4 lives on the Text to Dialogue API: one speaker, one line. It has no speed setting, so a calm tag sets the pace.
  const v4 = model === BEST_VOICE_MODEL
  const res = v4
    ? await elevenFetch(`/v1/text-to-dialogue?output_format=${VOICE_FORMAT}`, v.key, {
      method: 'POST',
      body: JSON.stringify({
        inputs: [{ text: `[calm] ${text}`, voice_id: v.voiceId }],
        model_id: model,
        ...(lang ? { language_code: lang } : {}),
        settings: { stability: 0.6, similarity: 0.8 },
        apply_text_normalization: 'on',
      }),
    }, timeoutMs)
    : await elevenFetch(`/v1/text-to-speech/${v.voiceId}?output_format=${VOICE_FORMAT}`, v.key, {
      method: 'POST',
      body: JSON.stringify({
        text,
        model_id: model,
        voice_settings: VOICE_SETTINGS,
        // Flash reads numbers in the right language when told it; other models refuse the field.
        ...(lang && model === FAST_VOICE_MODEL ? { language_code: lang } : {}),
      }),
    }, timeoutMs)
  if (!res.ok) {
    const msg = explain(res.status, 'ElevenLabs')
    if ([400, 403, 404, 422].includes(res.status)) throw new VoiceRefused(res.status, msg)
    throw new Error(msg)
  }
  const blob = await res.blob()
  if (!blob.size) throw new Error('ElevenLabs sent an empty voice.')
  return URL.createObjectURL(blob)
}

/**
 * A voice note turned into words (ElevenLabs Scribe), in the language it was spoken in.
 * Used for a helper's WhatsApp voice reply. Throws with a sentence the user can read.
 */
export async function transcribe(audio: Blob, lang?: Lang): Promise<string> {
  return (await scribe(audio, lang)).text
}

/** The file ending for a clip: a browser recording is "audio/webm;codecs=opus", which is WebM, not Ogg. */
export const audioExt = (type: string) => (/webm/.test(type) ? 'webm' : /ogg|opus/.test(type) ? 'ogg' : /mp4|m4a|aac/.test(type) ? 'm4a' : /mpeg|mp3/.test(type) ? 'mp3' : /wav/.test(type) ? 'wav' : /amr/.test(type) ? 'amr' : 'ogg')
/** The words of a short clip and the language ElevenLabs heard in it (its code, like "ben" or "bn"), for "find the language from her voice". */
export const transcribeWithLanguage = (audio: Blob) => scribe(audio)

/**
 * What the employer just said, for the stronger listener: the words, or '' when nothing was said.
 * A short wait only: someone is standing there. Throws when ElevenLabs could not be reached or refused.
 */
export async function hearWords(audio: Blob, timeoutMs: number, terms: string[] = []): Promise<string> {
  try {
    return (await scribe(audio, undefined, timeoutMs, terms)).text
  } catch (e) {
    if (e instanceof Error && e.message === NO_WORDS) return ''
    throw e
  }
}

const NO_WORDS = 'No words were heard in that voice note.'

// What this session learned about the reader: a refused model or word list is not asked for again.
let newestReader = true
let readerTakesTerms = true

/**
 * `terms`: this home's own words (names, jobs). The reader leans towards them, so "Thenmozhi" comes back
 * as the home spells it and not as the nearest common word. This is the personal dictionary of a
 * dictation app, filled in from the records instead of typed by hand.
 */
async function scribe(audio: Blob, lang?: Lang, timeoutMs = 45_000, terms: string[] = []): Promise<{ text: string; code?: string }> {
  const v = config.voice
  if (getPrefs().localOnly) throw new Error('"Keep everything on this phone" is on, so the voice note was not sent anywhere. Turn it off in Settings to read voice notes.')
  if (!v?.key) throw new Error('Reading a voice note needs the voice key (Settings - Connect AI).')
  if (audio.size > 20_000_000) throw new Error('That voice note is too long. Try one under about 10 minutes.')
  // The newest model with the helper's language first, then plainer requests if the API refuses one.
  const words = readerTakesTerms ? terms : []
  const all: { model: string; lang?: string; terms?: string[] }[] = [
    { model: newestReader ? 'scribe_v3' : 'scribe_v2', lang, terms: words },
    { model: 'scribe_v2', lang, terms: words },
    { model: 'scribe_v2' },
    { model: 'scribe_v1' },
  ]
  const same = (a: typeof all[number], b: typeof all[number]) => a.model === b.model && (a.lang ?? '') === (b.lang ?? '') && (a.terms?.length ?? 0) === (b.terms?.length ?? 0)
  const tries = all.filter((t, i) => !all.slice(0, i).some((u) => same(t, u)))
  let last = 'ElevenLabs could not read the voice note.'
  const ext = audioExt(audio.type)
  const began = Date.now()
  for (const t of tries) {
    // Each try has its own wait, but no new try starts once the whole wait is used up: the person is looking at "Reading...".
    if (t !== tries[0] && Date.now() - began > timeoutMs) break
    const form = new FormData()
    form.append('model_id', t.model)
    form.append('file', audio, `voice-note.${ext}`)
    form.append('tag_audio_events', 'false')
    if (t.lang) form.append('language_code', t.lang)
    for (const w of t.terms ?? []) form.append('keyterms', w)
    // No content-type header here: the browser writes the multipart boundary itself.
    const res = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', body: form, headers: { 'xi-api-key': v.key }, signal: AbortSignal.timeout(timeoutMs) })
    if (res.ok) {
      const j = await res.json().catch(() => null) as { text?: unknown; language_code?: unknown; transcripts?: { text?: unknown; language_code?: unknown }[] } | null
      const text = typeof j?.text === 'string' ? j.text : typeof j?.transcripts?.[0]?.text === 'string' ? (j.transcripts[0].text as string) : ''
      const code = typeof j?.language_code === 'string' ? j.language_code : typeof j?.transcripts?.[0]?.language_code === 'string' ? (j.transcripts[0].language_code as string) : undefined
      // An earlier, richer request was refused and this plainer one worked: do not ask for the refused part again.
      if (t !== tries[0]) {
        if (tries[0].model === 'scribe_v3' && t.model !== 'scribe_v3') newestReader = false
        if (!lang && words.length && !t.terms?.length) readerTakesTerms = false
      }
      if (text.trim()) return { text: text.trim(), code }
      throw new Error(NO_WORDS)
    }
    last = res.status === 400 || res.status === 422 ? 'ElevenLabs could not read that file. Send a normal voice note, not a video or a document.' : explain(res.status, 'ElevenLabs')
    // Only a refused request (wrong model, language or word list) is worth another shape; a bad key or a busy service is not.
    // The newest reader is the exception: whatever it answers, the reader before it (the first request until 11 Dec) is asked once.
    if (t.model !== 'scribe_v3' && res.status !== 400 && res.status !== 404 && res.status !== 422) break
  }
  throw new Error(last)
}

const audioCache = new Map<string, string>()

// A voice request that timed out is remembered for one minute, on every screen of this browser (the stage's phones share it),
// so the device voice answers at once instead of after 7 silent seconds per tap. One good answer clears it.
const VOICE_DOWN = 'unisay:voiceDown'
function voiceDown() {
  try { return Date.now() - Number(localStorage.getItem(VOICE_DOWN) ?? 0) < 60_000 } catch { return false }
}
function markVoice(down: boolean) {
  try { if (down) localStorage.setItem(VOICE_DOWN, String(Date.now())); else localStorage.removeItem(VOICE_DOWN) } catch { /* storage is full or off: only this tap waits */ }
}

/** Natural speech in the helper's language. Returns an object URL, or null to use the device voice.
 *  `patient`: asked in the background at send time, where nobody is waiting on a tap, so the one-minute mark does not stop it. */
export async function elevenAudio(text: string, lang: Lang, patient = false): Promise<string | null> {
  const v = config.voice
  if (!v || !text.trim() || getPrefs().localOnly) return null
  // Money as "500 rupees" in her language, never the sign (some voices said "dollar"); no commas inside numbers.
  const spoken = forSpeech(text, lang)
  const cacheKey = `${v.voiceId}|${lang}|${spoken}`
  const hit = audioCache.get(cacheKey)
  if (hit) return hit
  // The voice service did not answer a moment ago: do not make every tap on Play wait for it again.
  if (!patient && voiceDown()) return null
  for (const model of voiceModels(lang, patient)) {
    // v4 takes up to about 2,000 characters in one request; a long answer goes to the next model.
    if (model === BEST_VOICE_MODEL && spoken.length > 1800) continue
    try {
      // A note recorded at send time (nobody waits on it) may take longer: the best model is slower.
      const url = await synth(v, spoken, model, patient ? 20_000 : 7000, lang)
      audioCache.set(cacheKey, url)
      markVoice(false)
      return url
    } catch (e) {
      if (e instanceof VoiceRefused) { refusedVoice.add(model); continue } // not offered on this key: never asked again this session
      if (e instanceof DOMException && e.name === 'TimeoutError') {
        // The best model was slow while recording in the background: the steadier one may still make it.
        if (patient && model === BEST_VOICE_MODEL) continue
        // A slow network will be just as slow for the next model: go to the device voice now.
        markVoice(true)
        return null
      }
      if (e instanceof DOMException && e.name === 'AbortError') return null
      /* busy or another error: try the next model */
    }
  }
  return null
}

/** Models refused by this key in this session (a plan without v4, say): skipped from then on. */
const refusedVoice = new Set<string>()

/**
 * Which ElevenLabs models to ask, best first.
 * - A note recorded at send time (also the file sent on WhatsApp): v4, the most natural, then v3, then multilingual v2.
 * - A voice someone is waiting for (Play, an answer read aloud): Flash (about a tenth of a second) where it speaks the
 *   language (English, Hindi, Tamil), else v4; the others follow. Bengali, Odia, Telugu and Kannada are never given to
 *   multilingual v2 or Flash first: those models do not speak them.
 */
export function voiceModels(lang: Lang, patient: boolean): string[] {
  const wide = ['bn', 'or', 'te', 'kn'].includes(lang)
  const order = patient
    ? [BEST_VOICE_MODEL, 'eleven_v3', 'eleven_multilingual_v2']
    : wide ? [BEST_VOICE_MODEL, 'eleven_v3', 'eleven_multilingual_v2'] : [FAST_VOICE_MODEL, BEST_VOICE_MODEL, 'eleven_multilingual_v2']
  return order.filter((m) => !refusedVoice.has(m))
}

/** The same speech as a data URL, so it can be kept with the note and played with no network. */
export async function elevenDataUrl(text: string, lang: Lang, patient = false): Promise<string | null> {
  try {
    const url = await elevenAudio(text, lang, patient)
    if (!url) return null
    const blob = await (await fetch(url)).blob()
    return await new Promise((resolve) => {
      const r = new FileReader()
      r.onload = () => resolve(typeof r.result === 'string' ? r.result : null)
      r.onerror = () => resolve(null)
      r.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/* ---------------- Connect ---------------- */

export async function connectKey(raw: string): Promise<{ kind: KeyKind; detail: string }> {
  const key = raw.trim()
  const kind = detectKey(key)
  if (!kind) throw new Error('That doesn’t look like a Claude, Gemini, OpenAI or ElevenLabs key.')

  if (kind === 'elevenlabs') {
    const voice = FALLBACK_VOICE
    const check = await elevenFetch('/v1/user', key).catch(() => null)
    if (check && check.status === 401) throw new Error(explain(401, 'ElevenLabs'))
    const v: VoiceConfig = { key, voiceId: voice.id, voiceName: voice.name }
    await synth(v, 'Hello', 'eleven_multilingual_v2')
    write({ ...config, voice: v })
    return { kind, detail: `${voice.name} voice` }
  }

  const brain: BrainConfig = { provider: kind, key, model: DEFAULT_MODEL[kind] }
  const reply = await callBrain(brain, 'Reply with the single word OK.', 'Say OK.', false, 512, 30_000)
  if (!reply.trim()) throw new Error(`${PROVIDER_LABEL[kind]} replied with nothing. Try again.`)
  write({ ...config, brain })
  return { kind, detail: brain.model }
}

export function setModel(model: string) {
  if (config.brain && model.trim()) write({ ...config, brain: { ...config.brain, model: model.trim() } })
}

/* ---------------- Chat (streaming, tools, web search) ---------------- */

/** A content block exactly as the Messages API sent it; assistant turns are sent back unchanged. */
export type ChatBlock = { type: string } & Record<string, unknown>
export interface ChatMsg { role: 'user' | 'assistant'; content: string | ChatBlock[] }
export interface ChatTool { name: string; description: string; input_schema: Record<string, unknown> }
export interface ChatTurn { blocks: ChatBlock[]; stop: string; model: string; searched: boolean }
export type ChatStatus = 'thinking' | 'searching' | 'writing'

/**
 * What a chat request asks for beyond the plain call, best first. The API can refuse any of them on a given
 * key or model (fast mode has its own rate limit; web search can be switched off for an organisation), so each
 * refusal steps down to the next plainer request, and the step that worked is remembered for the session.
 */
function chatSteps(model: string, search: boolean) {
  const opus = /^claude-opus-5-5/.test(model)
  const effort = { output_config: { effort: 'medium' } }
  const steps: { extra: Record<string, unknown>; beta?: string; search: boolean }[] = []
  // If a safety check declines a question, the API retries it on a fallback model inside the same call.
  steps.push({ extra: { ...effort, ...(opus ? { speed: 'fast' } : {}), fallbacks: 'default' }, beta: 'server-side-fallback-2026-07-01', search })
  if (opus) steps.push({ extra: { ...effort, speed: 'fast' }, search })
  steps.push({ extra: effort, search })
  if (search) steps.push({ extra: effort, search: false })
  steps.push({ extra: {}, search: false })
  return steps
}
const chatStart = new Map<string, number>()

/** One streamed assistant turn from Claude. `onText` gets each piece of the answer as it is written. */
export async function chatClaude(opts: {
  system: string
  messages: ChatMsg[]
  tools?: ChatTool[]
  search?: boolean
  onText?: (delta: string) => void
  onStatus?: (s: ChatStatus) => void
  signal?: AbortSignal
}): Promise<ChatTurn> {
  const b = config.brain
  if (!b || b.provider !== 'claude') throw new Error('No Claude key connected.')
  const model = /opus/.test(b.model) && switchedForSpeed ? FASTER : b.model
  const steps = chatSteps(model, opts.search !== false)
  const key = `${model}|${opts.search !== false}`
  // No data for this long means the connection is dead: stop waiting.
  const ctl = new AbortController()
  let idle: ReturnType<typeof setTimeout> | undefined
  const alive = () => { clearTimeout(idle); idle = setTimeout(() => ctl.abort(new DOMException('The answer stopped arriving.', 'TimeoutError')), 60_000) }
  const onAbort = () => ctl.abort(new DOMException('Stopped.', 'AbortError'))
  opts.signal?.addEventListener('abort', onAbort)
  if (opts.signal?.aborted) onAbort()
  try {
    let res: Response | null = null
    let searched = false
    // A setting the API refuses (400 / 403) stays off for the session. A busy moment (429 / 529) does not:
    // the same request is tried once more after a short wait, and a plainer one is used for this answer only.
    let settled = Math.min(chatStart.get(key) ?? 0, steps.length - 1)
    let waited = false
    for (let i = settled; i < steps.length; i++) {
      const step = steps[i]
      alive()
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: ctl.signal,
        headers: {
          'content-type': 'application/json',
          'x-api-key': b.key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
          ...(step.beta ? { 'anthropic-beta': step.beta } : {}),
        },
        body: JSON.stringify({
          model,
          max_tokens: 32000,
          stream: true,
          // The instructions and the home's records are the same for every turn of a chat: cached after the first.
          system: [{ type: 'text', text: opts.system, cache_control: { type: 'ephemeral' } }],
          messages: opts.messages,
          tools: [
            // Tool inputs stream as they are written; each one is checked by the app before it is used.
            ...(opts.tools ?? []).map((t) => ({ ...t, eager_input_streaming: true })),
            ...(step.search ? [{ type: 'web_search_20260318', name: 'web_search', max_uses: 4 }] : []),
          ],
          ...step.extra,
        }),
      })
      if (res.ok) {
        chatStart.set(key, settled)
        searched = step.search
        break
      }
      if (res.status === 429 || res.status === 529) {
        if (!waited) {
          waited = true
          await new Promise((r) => setTimeout(r, 1200))
          if (ctl.signal.aborted) throw ctl.signal.reason
          i--
          continue
        }
      } else if (res.status === 400 || res.status === 403) settled = Math.min(i + 1, steps.length - 1)
      else break
      if (i === steps.length - 1) break
    }
    if (!res || !res.ok || !res.body) throw new Error(explain(res?.status ?? 0, 'Claude'))

    const blocks: ChatBlock[] = []
    const json = new Map<number, string>()
    let stop = ''
    let ended = false
    let served = model
    const handle = (ev: Record<string, unknown>) => {
      const i = ev.index as number
      if (ev.type === 'message_start') served = ((ev.message as { model?: string })?.model) ?? served
      else if (ev.type === 'content_block_start') {
        const blk = { ...(ev.content_block as ChatBlock) }
        blocks[i] = blk
        if (blk.type === 'tool_use' || blk.type === 'server_tool_use') json.set(i, '')
        opts.onStatus?.(blk.type === 'text' ? 'writing' : blk.type === 'server_tool_use' || blk.type === 'web_search_tool_result' ? 'searching' : 'thinking')
      } else if (ev.type === 'content_block_delta') {
        const d = ev.delta as { type: string; text?: string; thinking?: string; signature?: string; partial_json?: string; citation?: unknown }
        const blk = blocks[i]
        if (!blk) return
        if (d.type === 'text_delta') { blk.text = `${blk.text ?? ''}${d.text ?? ''}`; if (d.text) opts.onText?.(d.text) }
        else if (d.type === 'thinking_delta') blk.thinking = `${blk.thinking ?? ''}${d.thinking ?? ''}`
        else if (d.type === 'signature_delta') blk.signature = `${blk.signature ?? ''}${d.signature ?? ''}`
        else if (d.type === 'input_json_delta') json.set(i, `${json.get(i) ?? ''}${d.partial_json ?? ''}`)
        else if (d.type === 'citations_delta') blk.citations = [...((blk.citations as unknown[]) ?? []), d.citation]
      } else if (ev.type === 'content_block_stop') {
        const raw = json.get(i)
        if (raw !== undefined && blocks[i]) {
          // A cut-off or malformed tool input becomes an empty one; the tool then answers with an error.
          try { blocks[i].input = raw.trim() ? JSON.parse(raw) : {} } catch { blocks[i].input = {} }
        }
      } else if (ev.type === 'message_delta') stop = ((ev.delta as { stop_reason?: string })?.stop_reason) ?? stop
      else if (ev.type === 'message_stop') ended = true
      else if (ev.type === 'error') {
        const err = ev.error as { type?: string; message?: string } | undefined
        throw new Error(err?.type === 'overloaded_error' || err?.type === 'rate_limit_error' ? 'Claude is busy right now. Try again in a moment.' : err?.message || 'Claude stopped with an error.')
      }
    }

    const reader = res.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      alive()
      buf += dec.decode(value, { stream: true })
      let cut: number
      while ((cut = buf.search(/\r?\n\r?\n/)) >= 0) {
        const chunk = buf.slice(0, cut)
        buf = buf.slice(cut).replace(/^\r?\n\r?\n/, '')
        const data = chunk.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('')
        if (!data || data === '[DONE]') continue
        let ev: Record<string, unknown>
        try { ev = JSON.parse(data) } catch { continue }
        handle(ev)
      }
    }
    // The connection closed before the answer finished: half an answer must not pass as a whole one.
    if (!stop && !ended) throw new Error('The answer was cut off. Check the internet and try again.')
    return { blocks: blocks.filter(Boolean), stop: stop || 'end_turn', model: served, searched }
  } finally {
    clearTimeout(idle)
    opts.signal?.removeEventListener('abort', onAbort)
  }
}

/** A plain (not streamed) answer from whichever brain is connected: used for chat on Gemini or OpenAI keys. */
export async function askText(system: string, user: string, timeoutMs = 45_000): Promise<string> {
  const b = config.brain
  if (!b) throw new Error('No AI connected.')
  return callBrain(b, system, user, false, 8000, timeoutMs)
}

export const brainProvider = () => (hasBrain() ? config.brain!.provider : null)
/** "Opus 5.5" for the line under an answer. */
export const modelName = (id: string) => CLAUDE_MODELS.find((m) => id.startsWith(m.id))?.label ?? id.replace(/^claude-/, '')

/* ---------------- Listening with ElevenLabs (speech to text in any language) ---------------- */
