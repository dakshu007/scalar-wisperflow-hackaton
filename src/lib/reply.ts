/**
 * A helper's reply that arrived outside Unisay (on WhatsApp): the employer pastes or types it,
 * or hands over her voice note, and it is understood like a reply spoken on the helper's phone -
 * translated to English, with one-tap actions (shopping list, advance, leave...).
 */
import type { Helper, Message } from './types'
import { addReply } from './actions'
import { freeTranslate, hasAI, understandReply } from './ai'
import { replyChips } from './parser'
import { transcribe } from './brain'
import { getState, setState } from './store'

const KEEP_REPLY_CLIPS = 6

export async function receiveReply(text: string, helper: Helper, audio?: string) {
  const native = text.trim()
  if (!native) return
  let en = ''
  let chips = replyChips(native, helper)
  let translated: Message['translated'] = 'none'
  if (hasAI()) {
    try {
      const r = await understandReply(native, helper)
      en = r.en
      chips = r.chips
      translated = 'ai'
    } catch { /* fall back below */ }
  }
  if (!en) {
    // Written in English letters ("gas khatam") or English: keep it as it is.
    const latin = /^[\x00-\x7F₹\s]+$/.test(native)
    const t = latin || helper.lang === 'en' ? native : await freeTranslate(native, helper.lang, 'en')
    if (t) {
      en = t
      translated = latin ? 'none' : 'free'
      chips = replyChips(`${native} ${t}`, helper)
    }
  }
  addReply({ helperId: helper.id, en: en || native, native, nativeLang: helper.lang, chips, translated, audio })
}

const dataUrl = (b: Blob) => new Promise<string | undefined>((resolve) => {
  const fr = new FileReader()
  fr.onload = () => resolve(typeof fr.result === 'string' ? fr.result : undefined)
  fr.onerror = () => resolve(undefined)
  fr.readAsDataURL(b)
})

/** WhatsApp voice notes are Ogg / Opus; a picked or shared file does not always say so. */
export function asAudio(file: Blob, name = ''): Blob {
  if (/^audio\//.test(file.type)) return file
  const type = /\.(opus|ogg|oga)$/i.test(name) || file.type === 'application/ogg' ? 'audio/ogg' : /\.(m4a|mp4|aac)$/i.test(name) ? 'audio/mp4' : /\.mp3$/i.test(name) ? 'audio/mpeg' : /\.wav$/i.test(name) ? 'audio/wav' : /\.(amr|3gp)$/i.test(name) ? 'audio/amr' : file.type
  return type === file.type ? file : new Blob([file], { type })
}

/**
 * The helper answered with a voice note: it is turned into words in her language, then
 * read like any other reply. Her own voice stays on the reply (short notes only), so the
 * employer can still play it. Returns the words heard; throws a sentence the user can read.
 */
export async function receiveVoiceReply(audio: Blob, helper: Helper): Promise<string> {
  let heard = ''
  try {
    heard = await transcribe(audio, helper.lang)
  } catch (e) {
    const err = e as Error
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw new Error('The voice note took too long to read. Check the internet and try again.')
    if (err instanceof TypeError) throw new Error('Could not reach ElevenLabs. Check the internet and try again.')
    throw err
  }
  // Her own voice stays on the reply when it is short and in a kind every phone can play (Ogg, MP4, MP3, WAV);
  // otherwise the play button reads her words with the device voice.
  const clip = audio.size <= 200_000 && /^audio\/(ogg|mp4|mpeg|wav|webm)/.test(audio.type) ? await dataUrl(audio) : undefined
  await receiveReply(heard, helper, clip)
  // Clips are big: keep them for the newest replies only.
  const voiced = getState().messages.filter((m) => m.from === 'helper' && m.audio).sort((a, b) => b.createdAt - a.createdAt)
  const old = new Set(voiced.slice(KEEP_REPLY_CLIPS).map((m) => m.id))
  if (old.size) setState((s) => ({ ...s, messages: s.messages.map((m) => (old.has(m.id) ? { ...m, audio: undefined } : m)) }))
  return heard
}
