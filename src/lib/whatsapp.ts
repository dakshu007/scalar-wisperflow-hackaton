/**
 * Real delivery: every note can go to the helper's own phone through WhatsApp.
 *
 *   - One tap opens WhatsApp on that person's chat with the note in their language.
 *   - The message carries a "tap to listen" link. The whole note travels inside the
 *     link itself (after the #), so no server ever sees or stores it.
 *   - In the Android app, with natural voices connected, the voice note itself is
 *     attached as an audio file the helper can play right inside WhatsApp.
 *
 * No backend, no keys, nothing to set up on the helper's side.
 */
import type { Helper, Lang, Message } from './types'
import { elevenDataUrl, hasVoice } from './brain'
import { isAndroid, isNative, whatsAppNative } from './native'
import { getPrefs } from './prefs'
import { getState } from './store'
import { markWhatsApp } from './actions'

const PUBLIC_SITE = 'https://dakshu007.github.io/scalar-wisperflow-hackaton/'

/** Where a helper's phone can open the listen page: this site when it is public, else the published one. */
export function site() {
  if (isNative || typeof location === 'undefined' || /^(localhost|127\.|\[::1\])/.test(location.hostname)) return PUBLIC_SITE
  return new URL(import.meta.env.BASE_URL, location.origin).href
}

/** Digits WhatsApp understands: country code + number. Ten digits are taken as an Indian mobile. */
export function waNumber(raw?: string): string | null {
  const typed = (raw ?? '').trim()
  // Letters or an @ mean something else was typed here (a UPI id, a name).
  if (/[a-z@]/i.test(typed)) return null
  let d = typed.replace(/\D/g, '').replace(/^0+/, '')
  // "+91 098765 43210": the trunk zero after the country code is not part of the number.
  if (d.length === 13 && d.startsWith('910')) d = `91${d.slice(3)}`
  if (d.length === 10) return `91${d}`
  if (d.length >= 11 && d.length <= 15) return d
  return null
}

/** "+91 98765 43210" for display. */
export function prettyPhone(raw?: string): string {
  const n = waNumber(raw)
  if (!n) return (raw ?? '').trim()
  if (n.length === 12 && n.startsWith('91')) return `+91 ${n.slice(2, 7)} ${n.slice(7)}`
  return `+${n}`
}

/* ---------------- Tap-to-listen link ---------------- */

export interface ListenNote { t: string; l: Lang; n?: string; f?: string; k?: 'bill'; /** employer's WhatsApp digits, for replies */ r?: string }

const LANG_CODES: Lang[] = ['en', 'hi', 'bn', 'or', 'ta', 'te', 'kn']

export function encodeNote(note: ListenNote): string {
  const bytes = new TextEncoder().encode(JSON.stringify(note))
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeNote(hash: string): ListenNote | null {
  try {
    const b64 = hash.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/')
    if (!b64) return null
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const note = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as ListenNote
    if (typeof note?.t !== 'string' || !note.t.trim() || !LANG_CODES.includes(note.l)) return null
    return {
      t: note.t.slice(0, 1200),
      l: note.l,
      n: typeof note.n === 'string' ? note.n.slice(0, 60) : undefined,
      f: typeof note.f === 'string' ? note.f.slice(0, 60) : undefined,
      k: note.k === 'bill' ? 'bill' : undefined,
      r: typeof note.r === 'string' && /^\d{11,15}$/.test(note.r) ? note.r : undefined,
    }
  } catch {
    return null
  }
}

type NoteLike = Pick<Message, 'native' | 'nativeLang'> & { kind?: Message['kind'] }

export function listenLink(m: NoteLike, helper: Helper): string {
  const { employerName, phone } = getState().settings
  const from = employerName.trim()
  const reply = waNumber(phone)
  return `${site()}n/#${encodeNote({ t: m.native, l: m.nativeLang, n: helper.name, ...(from ? { f: from } : {}), ...(m.kind === 'bill' ? { k: 'bill' as const } : {}), ...(reply ? { r: reply } : {}) })}`
}

/** The WhatsApp message: the note in the helper's language, then the listen link. */
export function waText(m: NoteLike, helper: Helper): string {
  return `${m.native}\n\n🔊 ${listenLink(m, helper)}`
}

export function waUrl(phone: string | null, text: string): string {
  return `https://wa.me/${phone ?? ''}?text=${encodeURIComponent(text)}`
}

/** A plain link for anchors: the note for this helper, to their number when we have it. */
export function waHref(m: NoteLike, helper: Helper): string {
  return waUrl(waNumber(helper.phone), waText(m, helper))
}

/* ---------------- Send ---------------- */

/** The note's voice as bare base64: the clip saved with the note, or a fresh one. */
async function audioBase64(m: Message): Promise<string | undefined> {
  const saved = m.audio?.startsWith('data:audio/mpeg') ? m.audio : null
  const url = saved ?? (hasVoice() ? await elevenDataUrl(m.native, m.nativeLang) : null)
  return url?.split(',')[1] || undefined
}

function openLink(url: string) {
  // An anchor click is the one way that works on the web, inside the stage iframes and in the Android app.
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noreferrer'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/**
 * Hand one note to WhatsApp for this helper. Returns how it went:
 * 'voice' (audio file attached), 'chat' (text to their number) or 'pick' (no number saved: choose the contact).
 */
export async function sendOnWhatsApp(m: Message, helper: Helper): Promise<'voice' | 'chat' | 'pick'> {
  const phone = waNumber(helper.phone)
  const text = waText(m, helper)
  const plain = phone ? 'chat' : 'pick'
  if (isAndroid) {
    const audio = getPrefs().waAudio ? await audioBase64(m) : undefined
    try {
      const r = await whatsAppNative({ phone: phone ?? '', text, audio, name: `Unisay-${helper.name.replace(/[^A-Za-z0-9]/g, '') || 'note'}.mp3` })
      markWhatsApp(m.id)
      return r.audio ? 'voice' : plain
    } catch {
      /* WhatsApp missing or the share failed: use the link below */
    }
  }
  openLink(waUrl(phone, text))
  markWhatsApp(m.id)
  return plain
}
