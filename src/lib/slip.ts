/**
 * The pay slip: one month of work and pay, for the helper to keep.
 *
 * Most people who work in homes are paid in cash with nothing written down. Unisay already keeps the month
 * (leave, extras, advances) from what was said, so at month end the helper gets it on WhatsApp as a page in
 * their own language, read aloud, with every number: a record both sides agree on, and one they can keep
 * and show. Like a note, the whole slip travels inside the link (after the #): no server sees or stores it.
 */
import type { Helper, Lang, State } from './types'
import { computeBill } from './ledger'
import { billSentence } from './i18n'
import { jobLabel } from './jobs'
import { iso, today } from './dates'
import { site, waNumber, waUrl } from './whatsapp'

export interface Slip {
  /** helper, employer, job */
  n: string; f?: string; j: string
  l: Lang
  /** month "2026-12", and the day it was made */
  m: string; d: string
  /** 1 when the month was not over on that day: the numbers are for the whole month if nothing changes */
  e?: 1
  /** how pay is counted: days of a monthly salary, or things delivered / ironed */
  k: 'days' | 'units'
  /** unit name for 'units' ("packets", "clothes") */
  u?: string
  work: number; paid: number; unpaid: number; extra: number; adv: number; total: number
  /** the month's lines as shown in the employer's ledger: [label, amount] */
  lines: [string, number][]
  /** the sentence read aloud, in the helper's language */
  s: string
  /** employer's WhatsApp digits, for "correct" / "something is wrong" */
  r?: string
}

const LANG_CODES: Lang[] = ['en', 'hi', 'bn', 'or', 'ta', 'te', 'kn']
// Numbers from a link are kept inside what a household bill can be: no infinity, nothing that breaks the page.
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-9_999_999, Math.min(9_999_999, Math.round(v))) : 0)
const count = (v: unknown) => Math.max(0, Math.min(9999, num(v)))
const realDay = (d: string) => /^20\d{2}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(new Date(`${d}T12:00:00`).getTime())
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

export function makeSlip(h: Helper, s: State, year = today().getFullYear(), month = today().getMonth()): Slip {
  const bill = computeBill(h, s.ledger, year, month, true)
  const from = s.settings.employerName.trim()
  const reply = waNumber(s.settings.phone)
  // The ledger counts paid leave inside the paid days of a monthly salary. The slip shows them apart,
  // so "days worked" and "paid leave" add up to the month instead of going past it.
  const worked = h.pay.kind === 'monthly' ? Math.max(0, bill.work - bill.leaveDays) : bill.work
  return {
    n: h.name, ...(from ? { f: from } : {}), j: jobLabel(h), l: h.lang,
    m: `${year}-${String(month + 1).padStart(2, '0')}`, d: iso(today()),
    ...(new Date(year, month + 1, 0) > today() ? { e: 1 as const } : {}),
    k: h.pay.kind === 'monthly' ? 'days' : 'units',
    ...(h.pay.kind === 'monthly' ? {} : { u: h.pay.unit }),
    work: worked, paid: bill.leaveDays, unpaid: bill.unpaidLeave, extra: bill.extras, adv: bill.advance, total: bill.total,
    lines: bill.lines.map((x) => [x.label, x.amount]),
    s: billSentence(h, h.lang, worked, bill.advance, bill.total),
    ...(reply ? { r: reply } : {}),
  }
}

export function encodeSlip(slip: Slip): string {
  const bytes = new TextEncoder().encode(JSON.stringify(slip))
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** A slip from a link, checked field by field: a link can be cut short or edited by anyone. */
export function decodeSlip(hash: string): Slip | null {
  try {
    const b64 = hash.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/')
    if (!b64) return null
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Record<string, unknown>
    if (!v || typeof v !== 'object' || !str(v.n, 60).trim() || !LANG_CODES.includes(v.l as Lang) || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(str(v.m, 7))) return null
    return {
      n: str(v.n, 60), ...(str(v.f, 60).trim() ? { f: str(v.f, 60) } : {}), j: str(v.j, 40), l: v.l as Lang,
      m: str(v.m, 7), d: realDay(str(v.d, 10)) ? str(v.d, 10) : '', ...(v.e === 1 ? { e: 1 as const } : {}),
      k: v.k === 'units' ? 'units' : 'days', ...(str(v.u, 20) ? { u: str(v.u, 20) } : {}),
      work: count(v.work), paid: count(v.paid), unpaid: count(v.unpaid), extra: count(v.extra), adv: Math.max(0, num(v.adv)), total: num(v.total),
      lines: (Array.isArray(v.lines) ? v.lines : []).filter((x): x is [string, number] => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'number').slice(0, 8).map((x) => [x[0].slice(0, 60), num(x[1])]),
      s: str(v.s, 400),
      ...(/^\d{11,15}$/.test(str(v.r, 15)) ? { r: str(v.r, 15) } : {}),
    }
  } catch {
    return null
  }
}

export const slipLink = (slip: Slip) => `${site()}p/#${encodeSlip(slip)}`

/** The words on the slip, in the helper's language. Written by AI: a native speaker should read each once. */
export const SLIP_UI: Record<Lang, { title: string; days: string; count: string; paid: string; unpaid: string; extra: string; adv: string; total: string; est: string; keep: string; ok: string; wrong: string; share: string }> = {
  en: { title: 'Pay slip', days: 'Days worked', count: 'Count', paid: 'Paid leave', unpaid: 'Unpaid leave', extra: 'Extra', adv: 'Advance taken', total: 'To be paid', est: 'Whole month, if nothing changes', keep: 'Keep this page. It is your record of work and pay.', ok: 'It is correct', wrong: 'Something is wrong', share: 'Other homes you work in can send you this too. It is free.' },
  hi: { title: 'वेतन पर्ची', days: 'काम के दिन', count: 'गिनती', paid: 'छुट्टी (पैसे के साथ)', unpaid: 'छुट्टी (बिना पैसे)', extra: 'अतिरिक्त', adv: 'एडवांस लिया', total: 'कुल मिलेगा', est: 'पूरा महीना, अगर कुछ न बदले', keep: 'इस पन्ने को संभालकर रखिए। यह आपके काम और पैसे का रिकॉर्ड है।', ok: 'सही है', wrong: 'कुछ गलत है', share: 'जिन दूसरे घरों में आप काम करते हैं, वे भी आपको यह भेज सकते हैं। यह मुफ़्त है।' },
  bn: { title: 'বেতনের রসিদ', days: 'কাজের দিন', count: 'গণনা', paid: 'ছুটি (বেতনসহ)', unpaid: 'ছুটি (বেতন ছাড়া)', extra: 'অতিরিক্ত', adv: 'অ্যাডভান্স নেওয়া', total: 'মোট পাবেন', est: 'পুরো মাস, যদি কিছু না বদলায়', keep: 'এই পাতাটি রেখে দিন। এটি আপনার কাজ ও বেতনের হিসাব।', ok: 'ঠিক আছে', wrong: 'কিছু ভুল আছে', share: 'আপনি যে অন্য বাড়িতে কাজ করেন, তারাও আপনাকে এটি পাঠাতে পারে। এটি বিনামূল্যে।' },
  or: { title: 'ଦରମା ରସିଦ', days: 'କାମ ଦିନ', count: 'ଗଣତି', paid: 'ଛୁଟି (ଦରମା ସହ)', unpaid: 'ଛୁଟି (ଦରମା ବିନା)', extra: 'ଅଧିକ', adv: 'ଆଡଭାନ୍ସ ନେଇଛନ୍ତି', total: 'ମୋଟ ମିଳିବ', est: 'ପୁରା ମାସ, ଯଦି କିଛି ନ ବଦଳେ', keep: 'ଏହି ପୃଷ୍ଠା ରଖନ୍ତୁ। ଏହା ଆପଣଙ୍କ କାମ ଓ ଦରମାର ହିସାବ।', ok: 'ଠିକ୍ ଅଛି', wrong: 'କିଛି ଭୁଲ ଅଛି', share: 'ଆପଣ କାମ କରୁଥିବା ଅନ୍ୟ ଘରମାନେ ମଧ୍ୟ ଆପଣଙ୍କୁ ଏହା ପଠାଇପାରିବେ। ଏହା ମାଗଣା।' },
  ta: { title: 'சம்பள ரசீது', days: 'வேலை நாட்கள்', count: 'எண்ணிக்கை', paid: 'விடுப்பு (சம்பளத்துடன்)', unpaid: 'விடுப்பு (சம்பளம் இல்லை)', extra: 'கூடுதல்', adv: 'வாங்கிய அட்வான்ஸ்', total: 'மொத்தம் கிடைக்கும்', est: 'முழு மாதம், எதுவும் மாறாவிட்டால்', keep: 'இந்தப் பக்கத்தை வைத்துக்கொள்ளுங்கள். இது உங்கள் வேலை, சம்பளக் கணக்கு.', ok: 'சரியா இருக்கு', wrong: 'ஏதோ தவறு இருக்கு', share: 'நீங்கள் வேலை செய்யும் மற்ற வீடுகளும் இதை உங்களுக்கு அனுப்பலாம். இது இலவசம்.' },
  te: { title: 'జీతం రసీదు', days: 'పని రోజులు', count: 'లెక్క', paid: 'సెలవు (జీతంతో)', unpaid: 'సెలవు (జీతం లేకుండా)', extra: 'అదనం', adv: 'తీసుకున్న అడ్వాన్స్', total: 'మొత్తం వస్తుంది', est: 'మొత్తం నెల, ఏమీ మారకపోతే', keep: 'ఈ పేజీని దాచుకోండి. ఇది మీ పని, జీతం లెక్క.', ok: 'సరిగ్గా ఉంది', wrong: 'ఏదో తప్పు ఉంది', share: 'మీరు పని చేసే ఇతర ఇళ్లు కూడా మీకు ఇది పంపవచ్చు. ఇది ఉచితం.' },
  kn: { title: 'ಸಂಬಳ ರಸೀದಿ', days: 'ಕೆಲಸದ ದಿನಗಳು', count: 'ಎಣಿಕೆ', paid: 'ರಜೆ (ಸಂಬಳ ಸಹಿತ)', unpaid: 'ರಜೆ (ಸಂಬಳ ಇಲ್ಲದೆ)', extra: 'ಹೆಚ್ಚುವರಿ', adv: 'ಪಡೆದ ಅಡ್ವಾನ್ಸ್', total: 'ಒಟ್ಟು ಸಿಗುತ್ತದೆ', est: 'ಇಡೀ ತಿಂಗಳು, ಏನೂ ಬದಲಾಗದಿದ್ದರೆ', keep: 'ಈ ಪುಟವನ್ನು ಇಟ್ಟುಕೊಳ್ಳಿ. ಇದು ನಿಮ್ಮ ಕೆಲಸ ಮತ್ತು ಸಂಬಳದ ಲೆಕ್ಕ.', ok: 'ಸರಿಯಾಗಿದೆ', wrong: 'ಏನೋ ತಪ್ಪಿದೆ', share: 'ನೀವು ಕೆಲಸ ಮಾಡುವ ಬೇರೆ ಮನೆಗಳೂ ನಿಮಗೆ ಇದನ್ನು ಕಳುಹಿಸಬಹುದು. ಇದು ಉಚಿತ.' },
}

const LOCALE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', or: 'or-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN' }
/** "December 2026" in the helper's language (digits stay 0-9: everyone reads those). */
export function slipMonth(m: string, lang: Lang): string {
  const [y, mo] = m.split('-').map(Number)
  try {
    return new Date(y, mo - 1, 1).toLocaleDateString(`${LOCALE[lang]}-u-nu-latn`, { month: 'long', year: 'numeric' })
  } catch {
    return new Date(y, mo - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  }
}

/** The WhatsApp message that carries the slip: the spoken sentence, then the link. */
export function slipWaText(slip: Slip): string {
  return `🧾 ${SLIP_UI[slip.l].title} · ${slipMonth(slip.m, slip.l)}\n${slip.s}\n\n${slipLink(slip)}`
}
export const slipWaHref = (h: Helper, slip: Slip) => waUrl(waNumber(h.phone), slipWaText(slip))
