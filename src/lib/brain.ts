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
const VOICE_SETTINGS = { stability: 0.6, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed: 0.95 }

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

async function synth(v: VoiceConfig, text: string, model: string, timeoutMs = 10_000) {
  const res = await elevenFetch(`/v1/text-to-speech/${v.voiceId}?output_format=mp3_44100_64`, v.key, {
    method: 'POST',
    body: JSON.stringify({ text, model_id: model, voice_settings: VOICE_SETTINGS }),
  }, timeoutMs)
  if (!res.ok) throw new Error(explain(res.status, 'ElevenLabs'))
  return URL.createObjectURL(await res.blob())
}

const audioCache = new Map<string, string>()

/** Natural speech in the helper's language. Returns an object URL, or null to use the device voice. */
export async function elevenAudio(text: string, lang: Lang): Promise<string | null> {
  const v = config.voice
  if (!v || !text.trim() || getPrefs().localOnly) return null
  const cacheKey = `${v.voiceId}|${lang}|${text}`
  const hit = audioCache.get(cacheKey)
  if (hit) return hit
  // v3 covers Bengali, Odia, Telugu and Kannada; multilingual v2 is steadier for the rest.
  const models = ['bn', 'or', 'te', 'kn'].includes(lang) ? ['eleven_v3', 'eleven_multilingual_v2'] : ['eleven_multilingual_v2', 'eleven_v3']
  for (const model of models) {
    try {
      const url = await synth(v, text, model, 7000)
      audioCache.set(cacheKey, url)
      return url
    } catch (e) {
      // A slow network will be just as slow for the second model: go to the device voice now.
      if (e instanceof DOMException && (e.name === 'TimeoutError' || e.name === 'AbortError')) return null
      /* the model refused: try the next one */
    }
  }
  return null
}

/** The same speech as a data URL, so it can be kept with the note and played with no network. */
export async function elevenDataUrl(text: string, lang: Lang): Promise<string | null> {
  try {
    const url = await elevenAudio(text, lang)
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
