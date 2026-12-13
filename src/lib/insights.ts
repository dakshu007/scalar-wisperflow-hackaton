/** Money and to-dos for the month, in plain words. */
import type { State } from './types'
import { computeBill } from './ledger'
import { MONTHS, today } from './dates'
import { askJSON, hasBrain } from './brain'

export interface Insights {
  month: string
  cost: number // what the month costs in total
  paid: number // already handed over this month: advances plus salary paid (Mark paid, or "I paid Kumar 7000")
  advances: number // of which advances
  salaryPaid: number // of which salary paid
  toGive: number // still to pay on the 1st
  saved: number // pauses and unpaid leave
  leaveDays: number
  pending: { who: string; what: string }[]
  toBuy: number
  people: { name: string; total: number; paid: number; fullyPaid: boolean }[]
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

export function computeInsights(s: State): Insights {
  const t = today()
  let cost = 0, paid = 0, toGive = 0, saved = 0, leaveDays = 0, advances = 0, salaryPaid = 0
  const people = s.helpers.map((h) => {
    const b = computeBill(h, s.ledger, t.getFullYear(), t.getMonth(), true)
    cost += b.gross
    const settled = b.settled ?? 0
    paid += b.advance + settled
    advances += b.advance
    salaryPaid += settled
    toGive += b.total
    leaveDays += b.leaveDays + b.unpaidLeave + (h.pay.kind === 'monthly' ? 0 : b.pausedDays)
    if (h.pay.kind === 'perUnit') saved += b.pausedDays * h.pay.defaultQty * h.pay.unitPrice
    const cut = b.lines.find((l) => l.label.includes('unpaid'))
    if (cut) saved += -cut.amount
    return { name: h.name, total: b.total, paid: b.advance + settled, fullyPaid: settled > 0 && b.total === 0 }
  })
  const pending: Insights['pending'] = []
  for (const m of s.messages) {
    if (m.from !== 'helper') continue
    const who = s.helpers.find((h) => h.id === m.helperId)?.name ?? 'Someone'
    for (const c of m.chips ?? []) if (!c.done) pending.push({ who, what: c.label })
  }
  return { month: MONTHS[t.getMonth()], cost, paid, advances, salaryPaid, toGive, saved, leaveDays, pending, toBuy: s.shopping.filter((x) => !x.done).length, people }
}

export function localSummary(i: Insights): string[] {
  if (!i.people.length) return ['Add the people who help at home to see your month here.']
  const lines = [
    `${i.month} costs ${inr(i.cost)} for ${i.people.length} ${i.people.length === 1 ? 'person' : 'people'}.`,
    i.paid ? `You’ve already paid ${inr(i.paid)}${i.salaryPaid && i.advances ? ` (${inr(i.salaryPaid)} salary, ${inr(i.advances)} in advances)` : i.advances ? ' in advances' : ''}, so ${inr(i.toGive)} is left to pay${i.toGive ? ' on the 1st' : ''}.` : `${inr(i.toGive)} is left to pay on the 1st.`,
  ]
  const done = i.people.filter((p) => p.fullyPaid).map((p) => p.name)
  if (done.length) lines.push(`${done.join(', ')} ${done.length === 1 ? 'is' : 'are'} fully paid for ${i.month}.`)
  const top = [...i.people].sort((a, b) => b.total - a.total)[0]
  if (top && top.total > 0) lines.push(`The biggest bill is ${top.name}’s at ${inr(top.total)}.`)
  if (i.saved) lines.push(`Pauses and unpaid leave saved ${inr(i.saved)} this month.`)
  if (i.pending.length) lines.push(`${i.pending.length === 1 ? 'One request is' : `${i.pending.length} requests are`} waiting for you - ${i.pending.slice(0, 2).map((p) => `${p.who}: ${p.what.toLowerCase()}`).join('; ')}.`)
  if (i.toBuy) lines.push(`${i.toBuy} ${i.toBuy === 1 ? 'thing' : 'things'} on the shopping list.`)
  return lines
}

/** A friendlier summary from the connected AI, falling back to the local one. */
export async function summarize(i: Insights): Promise<{ lines: string[]; ai: boolean }> {
  if (!hasBrain() || !i.people.length) return { lines: localSummary(i), ai: false }
  try {
    const out = await askJSON<{ lines: string[] }>(
      'You summarise a household’s month for a busy parent or an elderly person. Warm, short, plain words. Use ₹ and Indian number formatting. 3 to 5 lines, most important first. Never invent numbers. "paid" is money already handed over this month (salaryPaid plus advances); "toGive" is what is still left; a person with fullyPaid true owes nothing more this month: say so.',
      `Data: ${JSON.stringify(i)}\n\nJSON shape: {"lines": string[]}`,
    )
    if (Array.isArray(out.lines) && out.lines.length) return { lines: out.lines.slice(0, 6), ai: true }
  } catch {
    /* fall back */
  }
  return { lines: localSummary(i), ai: false }
}

export { inr }
