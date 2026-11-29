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

export type BrainProvider = 'claude' | 'gemini' | 'openai'
export type KeyKind = BrainProvider | 'elevenlabs'

export interface BrainConfig { provider: BrainProvider; key: string; model: string }
export interface VoiceConfig { key: string; voiceId: string; voiceName: string }
export interface AIConfig { brain?: BrainConfig; voice?: VoiceConfig }

export const PROVIDER_LABEL: Record<KeyKind, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  openai: 'OpenAI',
  elevenlabs: 'ElevenLabs',
}

export const DEFAULT_MODEL: Record<BrainProvider, string> = {
  claude: 'claude-sonnet-5-5',
  gemini: 'gemini-flash-latest',
  openai: 'gpt-5-mini',
}

// A premade, multilingual ElevenLabs voice every account can use.
const FALLBACK_VOICE = { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George' }

const STORE = 'unisay:ai'
let config: AIConfig = read()
const listeners = new Set<() => void>()

function read(): AIConfig {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

function write(next: AIConfig) {
  config = next
  try { localStorage.setItem(STORE, JSON.stringify(next)) } catch { /* private mode */ }
  listeners.forEach((l) => l())
}

export const getAI = () => config
export const hasBrain = () => Boolean(config.brain?.key)
export const hasVoice = () => Boolean(config.voice?.key)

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

async function callBrain(b: BrainConfig, system: string, user: string, json: boolean, maxTokens = 2048): Promise<string> {
  const signal = AbortSignal.timeout(40_000)
  if (b.provider === 'claude') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': b.key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: b.model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
    })
    if (!res.ok) throw new Error(explain(res.status, 'Claude'))
    const data = await res.json()
    return (data.content ?? []).filter((p: { type: string }) => p.type === 'text').map((p: { text: string }) => p.text).join('\n')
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
export async function askJSON<T>(system: string, user: string): Promise<T> {
  const b = config.brain
  if (!b) throw new Error('No AI connected.')
  const text = await callBrain(b, system, `${user}\n\nReturn only JSON.`, true)
  return JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')) as T
}

/* ---------------- Voice (ElevenLabs) ---------------- */

async function elevenFetch(path: string, key: string, init: RequestInit = {}) {
  return fetch(`https://api.elevenlabs.io${path}`, {
    ...init,
    signal: AbortSignal.timeout(30_000),
    headers: { 'xi-api-key': key, ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers ?? {}) },
  })
}

async function synth(v: VoiceConfig, text: string, model: string) {
  const res = await elevenFetch(`/v1/text-to-speech/${v.voiceId}?output_format=mp3_44100_64`, v.key, {
    method: 'POST',
    body: JSON.stringify({ text, model_id: model }),
  })
  if (!res.ok) throw new Error(explain(res.status, 'ElevenLabs'))
  return URL.createObjectURL(await res.blob())
}

const audioCache = new Map<string, string>()

/** Natural speech in the helper's language. Returns an object URL, or null to use the device voice. */
export async function elevenAudio(text: string, lang: Lang): Promise<string | null> {
  const v = config.voice
  if (!v || !text.trim()) return null
  const cacheKey = `${v.voiceId}|${lang}|${text}`
  const hit = audioCache.get(cacheKey)
  if (hit) return hit
  // v3 covers Bengali, Odia and Telugu; multilingual v2 is steadier for the rest.
  const models = ['bn', 'or', 'te'].includes(lang) ? ['eleven_v3', 'eleven_multilingual_v2'] : ['eleven_multilingual_v2', 'eleven_v3']
  for (const model of models) {
    try {
      const url = await synth(v, text, model)
      audioCache.set(cacheKey, url)
      return url
    } catch {
      /* try the next model */
    }
  }
  return null
}

/* ---------------- Connect ---------------- */

export async function connectKey(raw: string): Promise<{ kind: KeyKind; detail: string }> {
  const key = raw.trim()
  const kind = detectKey(key)
  if (!kind) throw new Error('That doesn’t look like a Claude, Gemini, OpenAI or ElevenLabs key.')

  if (kind === 'elevenlabs') {
    let voice = FALLBACK_VOICE
    try {
      const res = await elevenFetch('/v1/voices', key)
      if (res.status === 401) throw new Error(explain(401, 'ElevenLabs'))
      if (res.ok) {
        const data = await res.json()
        const pick = (data.voices ?? []).find((x: { category?: string }) => x.category === 'premade') ?? data.voices?.[0]
        if (pick?.voice_id) voice = { id: pick.voice_id, name: pick.name }
      }
    } catch (e) {
      if (e instanceof Error && /rejected/.test(e.message)) throw e
    }
    const v: VoiceConfig = { key, voiceId: voice.id, voiceName: voice.name }
    await synth(v, 'Hello', 'eleven_multilingual_v2')
    write({ ...config, voice: v })
    return { kind, detail: `${voice.name} voice` }
  }

  const brain: BrainConfig = { provider: kind, key, model: DEFAULT_MODEL[kind] }
  const reply = await callBrain(brain, 'Reply with the single word OK.', 'Say OK.', false, 16)
  if (!reply.trim()) throw new Error(`${PROVIDER_LABEL[kind]} replied with nothing. Try again.`)
  write({ ...config, brain })
  return { kind, detail: brain.model }
}

export function setModel(model: string) {
  if (config.brain && model.trim()) write({ ...config, brain: { ...config.brain, model: model.trim() } })
}
