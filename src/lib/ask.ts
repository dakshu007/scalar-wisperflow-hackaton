/**
 * Ask your home. A question is answered from your own data, on the phone,
 * and never sent to a helper as a message.
 *
 *   "How much do I owe Sunita this month?"   -> her bill
 *   "What are this month's bills?"            -> every bill and the total
 *   "Who is on leave tomorrow?"               -> leave and pauses for that day
 *   "Is Sunita coming tomorrow?"              -> her status that day
 *   "What's on the shopping list?"            -> the list
 *   "Did Sunita hear my message?"             -> heard / on WhatsApp / waiting
 *
 * Anything else that is clearly a question gets a short "here is what I can
 * answer" reply instead of becoming a note to someone.
 */
import type { Helper, State } from './types'
import { computeBill } from './ledger'
import { addDays, findDates, fromIso, iso, today } from './dates'

export interface Answer { kind: 'bill' | 'day' | 'shopping' | 'heard' | 'help'; text: string }

const QUESTION_START = /^(?:how much|how many|how is|how's|what|what's|whats|who|who's|whose|which|when|did|has|have|is|are|does|do i|do we|show me|tell me|kitna|kitne|evvalavu|evlo|eshtu)\b/i
const POLITE_REQUEST = /^(?:can|could|will|would|please|pls|kindly)\b/i
const BILL = /\b(?:bill|bills|owe|owed|hisaab|hisab|kanakku|lekka|total|salary|payment|pay|due)\b/i
const BILL_Q = /\b(?:how much|kitna|kitne|evvalavu|evlo|eshtu)\b/i
const DAY_Q = /\b(?:on leave|leave|off|coming|come|absent|holiday|paused|working|not coming)\b/i
const SHOP = /\b(?:shopping|to buy|buy list|grocer(?:y|ies)|what(?:'s| is) (?:finished|over|empty))\b/i
const HEARD = /\b(?:hear|heard|listen(?:ed)?|play(?:ed)?|get|got|receive[d]?|see|seen)\b/i

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** Helpers named (or described by their job) in the sentence. */
function named(text: string, helpers: Helper[]) {
  const t = text.toLowerCase()
  const jobs: Record<string, RegExp> = {
    cook: /\bcook\b/, maid: /\b(?:maid|house ?help)\b/, milkman: /\b(?:milk ?man|milk)\b/, paper: /\b(?:paper|newspaper)\b/,
    press: /\b(?:press(?:-?wala)?|ironing|iron)\b/, driver: /\bdriver\b/, other: /$^/,
  }
  return helpers.filter((h) => new RegExp(`\\b${h.name.toLowerCase().replace(/[^a-z\s]/g, '')}`).test(t) || jobs[h.role]?.test(t))
}

/** Is this a question for Unisay (not a message for a helper)? */
export function isQuestion(text: string, helpers: Helper[]): boolean {
  const t = text.trim()
  if (!t || POLITE_REQUEST.test(t)) return false
  // "Sunita, what time will you come?" is a message to Sunita.
  const addressed = helpers.some((h) => new RegExp(`^${h.name.replace(/[^\p{L}\s]/gu, '')}\\b\\s*[,:]`, 'iu').test(t))
  if (addressed) return false
  if (BILL.test(t) && BILL_Q.test(t)) return true
  return QUESTION_START.test(t) || (/\?\s*$/.test(t) && !helpers.some((h) => new RegExp(`^${h.name.replace(/[^\p{L}\s]/gu, '')}\\b`, 'iu').test(t)))
}

function dayWord(d: string) {
  const t = iso(today())
  if (d === t) return 'Today'
  if (d === iso(addDays(today(), 1))) return 'Tomorrow'
  const x = fromIso(d)
  return `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][x.getDay()]} ${x.getDate()}`
}

function statusOn(h: Helper, d: string, s: State) {
  const es = s.ledger.filter((e) => e.helperId === h.id && e.date === d)
  const leave = es.filter((e) => e.type === 'leave').sort((a, b) => b.createdAt - a.createdAt)[0]
  if (leave) return leave.paid === false ? 'unpaid leave' : 'leave'
  if (es.some((e) => e.type === 'pause')) return 'paused'
  return 'coming'
}

export function answerQuestion(text: string, s: State): Answer | null {
  const helpers = s.helpers
  if (!isQuestion(text, helpers)) return null
  const who = named(text, helpers)
  const now = today()

  if (SHOP.test(text)) {
    const items = s.shopping.filter((i) => !i.done).map((i) => i.name)
    return { kind: 'shopping', text: items.length ? `On the shopping list: ${list(items)}.` : 'The shopping list is empty.' }
  }

  if (/^(?:did|has|have)\b/i.test(text.trim()) && HEARD.test(text) && who.length) {
    const lines = who.map((h) => {
      const m = s.messages.filter((x) => x.helperId === h.id && x.from === 'employer').pop()
      if (!m) return `You haven't sent ${h.name} anything yet.`
      const at = new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
      if (m.heard) return `Yes, ${h.name} played your note from ${at}.`
      if (m.wa) return `${h.name}'s note from ${at} went to WhatsApp. It hasn't been played in Unisay yet.`
      return `Not yet. Your note to ${h.name} from ${at} is ready, but not played or sent on WhatsApp.`
    })
    return { kind: 'heard', text: lines.join(' ') }
  }

  if (BILL.test(text)) {
    const ps = who.length ? who : helpers
    if (!ps.length) return { kind: 'bill', text: 'You have no one at home yet. Add people first.' }
    const bills = ps.map((h) => ({ h, b: computeBill(h, s.ledger, now.getFullYear(), now.getMonth(), true) }))
    const month = MONTHS[now.getMonth()]
    if (bills.length === 1) {
      const { h, b } = bills[0]
      const why = b.lines.length > 1 ? ` That is ${b.lines.map((l) => (l.amount < 0 ? `minus ${rupees(-l.amount)} ${l.label.toLowerCase()}` : `${l.label.toLowerCase()} ${rupees(l.amount)}`)).join(', ')}.` : ''
      return { kind: 'bill', text: `${h.name}'s bill for ${month} is ${rupees(b.total)}.${why}` }
    }
    const total = bills.reduce((a, x) => a + x.b.total, 0)
    return { kind: 'bill', text: `${month} bills: ${list(bills.map(({ h, b }) => `${h.name} ${rupees(b.total)}`))}. Total ${rupees(total)}.` }
  }

  if (DAY_Q.test(text) && /^(?:who|is|are|does|do|which|any)\b/i.test(text.trim())) {
    const found = findDates(text)
    const d = found.length ? found[0].dates[0] : iso(now)
    const day = dayWord(d)
    const ps = who.length ? who : helpers
    if (!ps.length) return { kind: 'day', text: 'You have no one at home yet.' }
    const st = ps.map((h) => ({ h, st: statusOn(h, d, s) }))
    if (who.length === 1) {
      const { h, st: x } = st[0]
      const what = x === 'coming' ? `${h.name} is coming as usual` : x === 'paused' ? `${h.name} is not coming (paused)` : `${h.name} is on ${x}`
      return { kind: 'day', text: `${day}: ${what}.` }
    }
    const off = st.filter((x) => x.st !== 'coming')
    const on = st.filter((x) => x.st === 'coming').map((x) => x.h.name)
    if (!off.length) return { kind: 'day', text: `${day}: everyone is coming as usual.` }
    const offText = off.map(({ h, st: x }) => (x !== 'paused' ? `${h.name} is on ${x}` : h.role === 'milkman' ? 'no milk' : h.role === 'paper' ? 'no newspaper' : `${h.name} is not coming`))
    return { kind: 'day', text: `${day}: ${list(offText)}.${on.length ? ` ${list(on)} ${on.length === 1 ? 'comes' : 'come'} as usual.` : ''}` }
  }

  return { kind: 'help', text: 'I can answer questions about bills, who is on leave, the shopping list, and who heard your notes. To send a message, start with a name, like "Sunita, make 6 extra rotis tomorrow".' }
}
