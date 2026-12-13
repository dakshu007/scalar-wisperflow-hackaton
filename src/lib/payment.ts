/**
 * "I paid Kumar 7000", "Sunita ku 5k kuduthen", "Raju ko 3000 de diya", "Kumar's salary paid": money already handed over.
 * It is written in that person's ledger as a payment for this month (the same entry "Mark this month paid" writes),
 * the bill drops by that much, and nobody is messaged. Checked before the parser, like a question or a fact.
 * An advance ("gave Sunita 500 advance") is not this: it goes on as before, and she is told.
 */
import type { Helper, LedgerEntry } from './types'
import { findNumber } from './numbers'
import { MONTHS, iso, today } from './dates'
import { MONTH_PAID, computeBill, isMonthPaid } from './ledger'
import { getState, setState, uid } from './store'

const PAST = new RegExp([
  String.raw`\b(?:paid|gave|given|handed\s+over|transferred|sent\s+(?:him|her)?\s*(?:₹|rs|\d))`,
  String.raw`\b(?:kuduthen|kuduthutten|koduthen|kuduthachu|koduthachu|kuduthaachu|kuduthittaen|panam\s+kuduthen)\b`,
  String.raw`\b(?:de\s+diya|de\s+diye|de\s+di|diya\s+hai|diye\s+hain|de\s+chuka|de\s+chuki|chuka\s+diya)\b`,
  String.raw`\b(?:kottidini|kottiddini|kotte|kottiddeeni)\b`,
  String.raw`\bpayment\s+(?:done|made|complete|completed|ho\s+gaya)\b`,
  String.raw`\b(?:salary|sambalam|samabalam|pagar|tankha|tankhwah|sambala)\s+(?:is\s+)?(?:paid|given|done|cleared|settled|kuduthachu|kuduthen|de\s+diya|diya|ho\s+gaya)\b`,
].join('|'), 'i')
const WHOLE = /\b(?:full|fully|whole|entire|complete|salary|sambalam|pagar|tankha|month|month's|everything|settled|cleared|poora|pura|muzhu|muzhusa|ella)\b/i
const ASKING = /\?\s*$|^\s*(?:how|did|have\s+i|has|what|when|who|which|is|do\s+i)\b/i
const ADVANCE = /\b(?:advance|adv|udhaar|loan)\b|\bpaid\s+(?:leave|holiday|holidays|off|chutti|chhutti|leevu|lieve|vacation)\b|\b(?:leave|chutti|chhutti|leevu)\b/i
const FUTURE = /\b(?:will|tomorrow|next|naalaiku|naale|going\s+to|to\s+pay|pay\s+(?:him|her))\b/i

const JOBS: Record<string, RegExp> = {
  cook: /\bcook\b/i, maid: /\b(?:maid|house ?help)\b/i, milkman: /\bmilk ?man\b/i, paper: /\b(?:paper ?(?:boy|wala|man)|newspaper)\b/i,
  press: /\bpress(?:-?wala)?\b/i, driver: /\bdriver\b/i,
}

function who(text: string, helpers: Helper[]) {
  const t = text.toLowerCase()
  const byName = helpers.filter((h) => {
    const n = h.name.toLowerCase().trim()
    return n.length > 1 && new RegExp(`(?:^|[^a-z\\u0900-\\u0dff])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t)
  })
  if (byName.length) return byName
  return helpers.filter((h) => JOBS[h.role]?.test(t))
}

export interface PaymentSaid { helper: Helper; amount: number | 'month' }

/** A sentence that says money was already paid to one person: who, and how much (or the whole month). */
export function paymentSaid(text: string, helpers: Helper[]): PaymentSaid | null {
  const t = text.trim()
  if (!t || !PAST.test(t) || ASKING.test(t) || ADVANCE.test(t) || FUTURE.test(t)) return null
  const people = who(t, helpers)
  if (people.length !== 1) return null
  const helper = people[0]
  const n = findNumber(t.replace(new RegExp(helper.name, 'ig'), ' '))
  if (n && n >= 50 && n <= 500000) return { helper, amount: Math.round(n) }
  if (WHOLE.test(t)) return { helper, amount: 'month' }
  return null
}

export interface PaymentDone { entryId: string | null; amount: number; left: number; text: string }

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

/** Write the payment in the ledger for this month. Returns what to show and say. */
export function recordPayment(p: PaymentSaid): PaymentDone {
  const s = getState()
  const t = today()
  const month = MONTHS[t.getMonth()]
  const before = computeBill(p.helper, s.ledger, t.getFullYear(), t.getMonth(), true)
  const amount = p.amount === 'month' ? before.total : p.amount
  if (amount <= 0) return { entryId: null, amount: 0, left: 0, text: `${p.helper.name} is already fully paid for ${month}.` }
  const e: LedgerEntry = { id: uid(), helperId: p.helper.id, date: iso(t), type: 'advance', amount, note: MONTH_PAID, source: 'voice', createdAt: Date.now() }
  setState((st) => ({ ...st, ledger: [...st.ledger, e] }))
  const left = Math.max(0, before.total - amount)
  const over = amount - before.total
  const text = left > 0
    ? `Written in ${p.helper.name}'s ledger: ${inr(amount)} paid. ${inr(left)} left for ${month}.`
    : over > 0
      ? `Written in ${p.helper.name}'s ledger: ${inr(amount)} paid. That is ${inr(over)} more than ${month}'s bill.`
      : `Written in ${p.helper.name}'s ledger: ${inr(amount)} paid. ${p.helper.name} is fully paid for ${month}.`
  return { entryId: e.id, amount, left, text }
}

/** Take a payment back off (the Undo on the message). */
export function undoPayment(entryId: string | null) {
  if (!entryId) return
  setState((st) => ({ ...st, ledger: st.ledger.filter((x) => x.id !== entryId) }))
}

/** Everything paid to someone this month with "Mark paid" or by voice. */
export function paidThisMonth(helperId: string, ledger: LedgerEntry[]) {
  const t = today()
  const ym = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`
  return ledger.filter((e) => e.helperId === helperId && isMonthPaid(e) && e.date.startsWith(ym)).reduce((a, e) => a + (e.amount ?? 0), 0)
}
