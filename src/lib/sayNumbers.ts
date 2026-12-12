/**
 * Text made ready to be read aloud: money as "500 rupees" in the listener's language, never the
 * rupee sign (some voices read "₹" as "dollar", or skip it), and no grouping commas inside numbers
 * ("5,500" and the Indian "1,00,000" can be read as two numbers). Used before every voice: ElevenLabs
 * and the phone's own. The note on the screen keeps "₹5,500"; only the spoken words change.
 */
import type { Lang } from './types'

/** The word for rupees, said after the number, in each language a note can be in. */
export const RUPEES: Record<Lang, string> = {
  en: 'rupees',
  hi: 'रुपये',
  ta: 'ரூபாய்',
  bn: 'টাকা',
  te: 'రూపాయలు',
  kn: 'ರೂಪಾಯಿ',
  or: 'ଟଙ୍କା',
}

// 5,500 / 12,000 / 1,000,000 (thousands) and 1,00,000 / 12,50,000 (lakhs). Any digits, Latin or Indian.
const GROUPED = /(?<![\d\p{Nd}])\p{Nd}{1,3}(?:,\p{Nd}{2,3})+(?![\d\p{Nd}])/gu

/** "5,500" -> "5500", "1,00,000" -> "100000". A list like "20, 21" (a space after the comma) is left alone. */
function ungroup(text: string): string {
  return text.replace(GROUPED, (m) => {
    const parts = m.split(',')
    const last = parts[parts.length - 1]
    // Only real grouping: the last group has three digits, the middle ones two (Indian) or three (Western).
    if (last.length !== 3 || parts.slice(1, -1).some((p) => p.length !== 2 && p.length !== 3)) return m
    return parts.join('')
  })
}

/** In English, a round lakh is said the Indian way: "2 lakh rupees", not "two hundred thousand". */
function lakhs(n: string): string {
  const v = Number(n)
  if (!Number.isFinite(v) || v < 100000 || v % 100000 !== 0) return n
  return `${v / 100000} lakh`
}

export function forSpeech(text: string, lang: Lang): string {
  if (!text) return text
  const word = RUPEES[lang] ?? RUPEES.en
  let t = ungroup(text)
  // "₹500", "₹ 500", "Rs. 500", "Rs500", "INR 500", "₹500/-" -> "500 rupees" (in her language).
  t = t.replace(/(?:₹|\bRs\.?|\bINR)\s*(\p{Nd}+(?:\.\p{Nd}+)?)(?:\s*\/-)?/gu, (_, n: string) => `${lang === 'en' ? lakhs(n) : n} ${word}`)
  // "500 rs" / "500 Rs." said after the number.
  t = t.replace(/(\p{Nd}+)\s*(?:rs\.?|Rs\.?|INR)(?![\p{L}])/gu, (_, n: string) => `${n} ${word}`)
  // A sign left with no number next to it.
  t = t.replace(/₹/g, word)
  // "1 rupees" reads oddly in English.
  if (lang === 'en') t = t.replace(/(?<![\d.])1 rupees\b/g, '1 rupee')
  return t
}
