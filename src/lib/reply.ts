/**
 * A helper's reply that arrived outside Unisay (on WhatsApp): the employer pastes or types it,
 * and it is understood like a reply spoken on the helper's phone - translated to English, with
 * one-tap actions (shopping list, advance, leave...).
 */
import type { Helper, Message } from './types'
import { addReply } from './actions'
import { freeTranslate, hasAI, understandReply } from './ai'
import { replyChips } from './parser'

export async function receiveReply(text: string, helper: Helper) {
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
  addReply({ helperId: helper.id, en: en || native, native, nativeLang: helper.lang, chips, translated })
}
