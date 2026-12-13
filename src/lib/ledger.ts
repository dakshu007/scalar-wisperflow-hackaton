import type { Helper, LedgerEntry } from './types'
import { daysInMonth, iso, pad, today } from './dates'

export type DayStatus = 'present' | 'leave' | 'leave-unpaid' | 'paused' | 'future' | 'none'

export interface DayCell {
  date: string
  day: number
  status: DayStatus
  qty: number // delivered units / clothes for that day
  extra: number
  advance: number
  isToday: boolean
}

export interface Bill {
  /** Paid out for this month with "Mark ... paid" (ledger entries marked MONTH_PAID). */
  settled?: number
  cells: DayCell[]
  work: number // days worked / units delivered / clothes
  leaveDays: number
  unpaidLeave: number
  pausedDays: number
  extras: number
  advance: number
  gross: number
  total: number
  lines: { label: string; amount: number }[]
}

/**
 * Compute a helper's month. `projectToMonthEnd` assumes normal service for
 * remaining days (what the 1st-of-month bill will look like).
 */
/** Days at work, as a helper hears them. The bill counts paid leave inside the paid days of a monthly salary; said aloud and on the slip, leave is its own line. */
export const daysWorked = (h: Helper, bill: { work: number; leaveDays: number }) => (h.pay.kind === 'monthly' ? Math.max(0, bill.work - bill.leaveDays) : bill.work)

/** The note on an entry written by "Mark this month paid": a payment, not an advance she asked for. */
export const MONTH_PAID = 'month-paid'
export const isMonthPaid = (e: LedgerEntry) => e.type === 'advance' && e.note === MONTH_PAID

export function computeBill(h: Helper, ledger: LedgerEntry[], year: number, month: number, projectToMonthEnd = true): Bill {
  const n = daysInMonth(year, month)
  const t = iso(today())
  const mine = ledger.filter((e) => e.helperId === h.id && e.date.startsWith(`${year}-${pad(month + 1)}`))
  const cells: DayCell[] = []
  let work = 0, leaveDays = 0, unpaidLeave = 0, pausedDays = 0, extras = 0, advance = 0, settled = 0
  // Units billed at the price before a rate change, and at the price now.
  let atOld = 0, atNew = 0
  const was = h.pay.kind === 'monthly' ? undefined : h.pay.was

  for (let d = 1; d <= n; d++) {
    const date = `${year}-${pad(month + 1)}-${pad(d)}`
    const es = mine.filter((e) => e.date === date)
    const future = date > t
    // Said twice for the same day ("leave", then "make that unpaid"): the latest word wins.
    const leave = es.filter((e) => e.type === 'leave').sort((a, b) => b.createdAt - a.createdAt)[0]
    const paused = es.some((e) => e.type === 'pause')
    const extra = es.filter((e) => e.type === 'extra').reduce((a, e) => a + (e.qty ?? 0), 0)
    const count = es.filter((e) => e.type === 'count').reduce((a, e) => a + (e.qty ?? 0), 0)
    const adv = es.filter((e) => e.type === 'advance' && !isMonthPaid(e)).reduce((a, e) => a + (e.amount ?? 0), 0)
    advance += adv
    settled += es.filter(isMonthPaid).reduce((a, e) => a + (e.amount ?? 0), 0)

    let status: DayStatus = future ? 'future' : 'present'
    if (leave) status = leave.paid === false ? 'leave-unpaid' : 'leave'
    else if (paused) status = 'paused'

    let qty = 0
    if (h.pay.kind === 'perUnit') {
      qty = status === 'paused' || status.startsWith('leave') ? 0 : (future && !projectToMonthEnd ? 0 : h.pay.defaultQty) + extra
      extras += extra
    } else if (h.pay.kind === 'perItem') {
      qty = count
    }

    const counts = !future || projectToMonthEnd
    if (counts) {
      if (h.pay.kind === 'monthly') {
        if (status === 'leave' || status === 'paused') leaveDays++
        else if (status === 'leave-unpaid') unpaidLeave++
        else work++
      } else {
        if (status === 'paused' || status.startsWith('leave')) pausedDays++
        work += qty
        if (was && date <= was.until) atOld += qty
        else atNew += qty
      }
    }
    cells.push({ date, day: d, status, qty, extra, advance: adv, isToday: date === t })
  }

  const lines: { label: string; amount: number }[] = []
  let gross = 0
  if (h.pay.kind === 'monthly') {
    work = work + leaveDays // paid leave counts as paid days
    if (projectToMonthEnd) {
      gross = h.pay.amount
      lines.push({ label: `Monthly salary`, amount: h.pay.amount })
      if (unpaidLeave) {
        const cut = Math.round((h.pay.amount / n) * unpaidLeave)
        lines.push({ label: `${unpaidLeave} unpaid leave day${unpaidLeave > 1 ? 's' : ''}`, amount: -cut })
        gross -= cut
      }
    } else {
      // Earned so far: the paid days up to today, not the whole month.
      gross = Math.round((h.pay.amount / n) * work)
      lines.push({ label: `${work} of ${n} days`, amount: gross })
    }
  } else {
    const price = h.pay.kind === 'perUnit' ? h.pay.unitPrice : h.pay.rate
    if (was && atOld) {
      lines.push({ label: `${atOld} ${h.pay.unit} × ₹${was.price}`, amount: atOld * was.price })
      if (atNew) lines.push({ label: `${atNew} ${h.pay.unit} × ₹${price}`, amount: atNew * price })
      gross = atOld * was.price + atNew * price
    } else {
      gross = work * price
      lines.push({ label: `${work} ${h.pay.unit} × ₹${price}`, amount: gross })
    }
  }
  if (advance) lines.push({ label: 'Advance already paid', amount: -advance })
  if (advance > gross && projectToMonthEnd) lines.push({ label: 'Advance to adjust next month', amount: advance - gross })
  if (settled) lines.push({ label: 'Paid for the month', amount: -settled })
  const total = Math.max(0, gross - advance - settled)
  return { cells, work, leaveDays, unpaidLeave, pausedDays, extras, advance, settled, gross, total, lines }
}

export function todayStatus(h: Helper, ledger: LedgerEntry[]): { label: string; tone: 'ok' | 'off' | 'note' } {
  const t = iso(today())
  const es = ledger.filter((e) => e.helperId === h.id && e.date === t)
  if (es.some((e) => e.type === 'leave')) return { label: 'On leave today', tone: 'off' }
  if (es.some((e) => e.type === 'pause')) return { label: 'Paused today', tone: 'off' }
  const extra = es.filter((e) => e.type === 'extra').reduce((a, e) => a + (e.qty ?? 0), 0)
  if (extra) return { label: `+${extra} extra today`, tone: 'note' }
  return { label: 'Coming today', tone: 'ok' }
}

export function upiLink(h: Helper, amount: number, payeeName = h.name) {
  const pa = h.upi || 'helper@upi'
  // No amount when there is nothing to pay: a UPI app rejects am=0.
  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(payeeName)}${amount > 0 ? `&am=${amount}` : ''}&cu=INR&tn=${encodeURIComponent('Unisay monthly bill')}`
}
