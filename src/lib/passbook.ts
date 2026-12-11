/**
 * Her passbook. A helper usually works in three or four homes. Each home's slip opens on her phone,
 * and her phone keeps them: one page that adds up every home for the month, read aloud.
 * No home sees another home's number. Nothing leaves her phone: the passbook is kept by her browser,
 * so clearing the browser clears it, and the slips on WhatsApp stay the real record.
 */
import type { Lang } from './types'
import type { Slip } from './slip'
import { slipMonth } from './slip'

export interface PassEntry { /** home (the employer's name; '' when the slip has none) */ f: string; m: string; total: number; d: string }

const KEY = 'unisay:passbook'
const KEEP = 60

/** Pure: the book with this slip in it. The newest slip from the same home and month replaces the older one. */
export function withSlip(book: PassEntry[], slip: Pick<Slip, 'f' | 'm' | 'total' | 'd'>): PassEntry[] {
  const f = (slip.f ?? '').trim()
  const entry: PassEntry = { f, m: slip.m, total: slip.total, d: slip.d }
  const rest = book.filter((e) => !(e.f.toLowerCase() === f.toLowerCase() && e.m === slip.m))
  return [...rest, entry].sort((a, b) => (a.m === b.m ? a.f.localeCompare(b.f) : a.m < b.m ? 1 : -1)).slice(0, KEEP)
}

export const monthOf = (book: PassEntry[], m: string) => book.filter((e) => e.m === m)
export const monthTotal = (book: PassEntry[], m: string) => monthOf(book, m).reduce((a, e) => a + e.total, 0)
/** Earlier months, newest first: [month, total, homes]. */
export function pastMonths(book: PassEntry[], m: string): [string, number, number][] {
  return [...new Set(book.map((e) => e.m))].filter((x) => x !== m).sort().reverse().slice(0, 5).map((x) => [x, monthTotal(book, x), monthOf(book, x).length])
}

function clean(v: unknown): PassEntry[] {
  if (!Array.isArray(v)) return []
  return v.filter((e): e is PassEntry => Boolean(e) && typeof e === 'object' && typeof (e as PassEntry).f === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(String((e as PassEntry).m)) && Number.isFinite((e as PassEntry).total))
    .map((e) => ({ f: e.f.slice(0, 60), m: e.m, total: Math.round(e.total), d: typeof e.d === 'string' ? e.d.slice(0, 10) : '' }))
    .slice(0, KEEP)
}

export function readPassbook(): PassEntry[] {
  try { return clean(JSON.parse(localStorage.getItem(KEY) ?? '[]')) } catch { return [] }
}

/** Keep this slip on this phone and give back the whole book. */
export function keepSlip(slip: Slip): PassEntry[] {
  const book = withSlip(readPassbook(), slip)
  try { localStorage.setItem(KEY, JSON.stringify(book)) } catch { /* private mode: the page still shows this slip */ }
  return book
}

export function forgetPassbook() {
  try { localStorage.removeItem(KEY) } catch { /* nothing to forget */ }
}

/** Written by AI: a speaker should read each once. {m} month, {n} homes, {t} amount. */
export const PASS_UI: Record<Lang, { title: string; home: string; all: string; say: string; one: string; clear: string }> = {
  en: { title: 'My passbook', home: 'Home', all: 'All homes', say: '{m}. From {n} homes, {t} rupees in all.', one: '{m}. From this home, {t} rupees.', clear: 'Clear my passbook' },
  hi: { title: 'मेरी पासबुक', home: 'घर', all: 'सब घर मिलाकर', say: '{m}। {n} घरों से कुल {t} रुपये।', one: '{m}। इस घर से {t} रुपये।', clear: 'पासबुक मिटाएँ' },
  bn: { title: 'আমার পাসবুক', home: 'বাড়ি', all: 'সব বাড়ি মিলিয়ে', say: '{m}। {n}টি বাড়ি থেকে মোট {t} টাকা।', one: '{m}। এই বাড়ি থেকে {t} টাকা।', clear: 'পাসবুক মুছুন' },
  or: { title: 'ମୋ ପାସବୁକ', home: 'ଘର', all: 'ସବୁ ଘର ମିଶାଇ', say: '{m}। {n}ଟି ଘରୁ ମୋଟ {t} ଟଙ୍କା।', one: '{m}। ଏହି ଘରୁ {t} ଟଙ୍କା।', clear: 'ପାସବୁକ ଲିଭାନ୍ତୁ' },
  ta: { title: 'என் பாஸ்புக்', home: 'வீடு', all: 'எல்லா வீடும் சேர்த்து', say: '{m}. {n} வீடுகளிலிருந்து மொத்தம் {t} ரூபாய்.', one: '{m}. இந்த வீட்டிலிருந்து {t} ரூபாய்.', clear: 'பாஸ்புக்கை அழி' },
  te: { title: 'నా పాస్‌బుక్', home: 'ఇల్లు', all: 'అన్ని ఇళ్లు కలిపి', say: '{m}. {n} ఇళ్ల నుండి మొత్తం {t} రూపాయలు.', one: '{m}. ఈ ఇంటి నుండి {t} రూపాయలు.', clear: 'పాస్‌బుక్ తొలగించు' },
  kn: { title: 'ನನ್ನ ಪಾಸ್‌ಬುಕ್', home: 'ಮನೆ', all: 'ಎಲ್ಲಾ ಮನೆ ಸೇರಿ', say: '{m}. {n} ಮನೆಗಳಿಂದ ಒಟ್ಟು {t} ರೂಪಾಯಿ.', one: '{m}. ಈ ಮನೆಯಿಂದ {t} ರೂಪಾಯಿ.', clear: 'ಪಾಸ್‌ಬುಕ್ ಅಳಿಸಿ' },
}

/** The sentence read aloud for a month of the passbook, in her language. */
export function passbookSay(book: PassEntry[], m: string, l: Lang): string {
  const n = monthOf(book, m).length
  const ui = PASS_UI[l]
  return (n > 1 ? ui.say : ui.one).replace('{m}', slipMonth(m, l)).replace('{n}', String(n)).replace('{t}', String(monthTotal(book, m)))
}
