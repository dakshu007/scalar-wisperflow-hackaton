/**
 * Home screen widgets (Android): what they show, worked out here from the household, and what a tap does.
 * "Today at home": who is off today and tomorrow, replies to hear, things to buy. Tap: the answer is read aloud.
 * "This month": what you owe everyone. Tap: the bill is read aloud.
 * "Talk": one tap and Unisay is listening.
 * Drawn by Widgets.java; updated a moment after the records change.
 */
import type { State } from './types'
import { computeBill } from './ledger'
import { addDays, iso, today } from './dates'
import { dayLine } from './ask'
import { isAndroid, setWidgets } from './native'

export type WidgetAction = 'today' | 'month' | 'talk'

/** The question each widget asks when tapped (answered on this phone and read aloud in the Ask tab). */
export const WIDGET_ASK: Record<'today' | 'month', string> = {
  today: 'What is happening at home today?',
  month: 'How much do I owe everyone this month?',
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

export function widgetData(s: State, now: Date = today()) {
  const t = iso(now)
  const lines: string[] = []
  if (!s.helpers.length) lines.push('Nobody added yet. Tap to start.')
  else {
    lines.push(`Today: ${dayLine(t, s)}.`)
    const next = dayLine(iso(addDays(now, 1)), s)
    if (next !== 'everyone is coming as usual') lines.push(`Tomorrow: ${next}.`)
    const replies = s.messages.filter((m) => m.from === 'helper' && !m.heard).length
    if (replies) lines.push(`${replies} ${replies === 1 ? 'reply' : 'replies'} to hear.`)
    const buy = s.shopping.filter((i) => !i.done).length
    if (buy) lines.push(`${buy} ${buy === 1 ? 'thing' : 'things'} to buy.`)
  }
  const bills = s.helpers.map((h) => ({ h, b: computeBill(h, s.ledger, now.getFullYear(), now.getMonth()) }))
  const total = bills.reduce((a, x) => a + x.b.total, 0)
  const top = [...bills].sort((a, b) => b.b.total - a.b.total).slice(0, 3)
  const more = bills.length - top.length
  const month = {
    title: `To pay in ${MONTHS[now.getMonth()]}`,
    total: rupees(total),
    lines: s.helpers.length
      ? [...top.map(({ h, b }) => `${h.name} ${rupees(b.total)}`), ...(more > 0 ? [`and ${more} more`] : [])]
      : ['Nobody added yet.'],
  }
  return {
    today: { date: `${DAYS[now.getDay()]} ${now.getDate()} ${MONTHS[now.getMonth()].slice(0, 3)}`, lines: lines.slice(0, 4).map(cap) },
    month,
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
let last = ''
let watching = false

/** Keeps the widgets up to date: once now, then a moment after each change (and at most once per change burst). */
export function watchWidgets(getState: () => State, subscribeState: (l: () => void) => () => void) {
  if (watching || !isAndroid) return
  watching = true
  const push = () => {
    try {
      const data = widgetData(getState())
      const json = JSON.stringify(data)
      if (json === last) return
      last = json
      setWidgets(data)
    } catch { /* a widget must never break the app */ }
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(push, 1500) }
  subscribeState(soon)
  // The day changes at midnight even when nothing else does: check again every half hour while the app is open.
  setInterval(soon, 30 * 60 * 1000)
  push()
}
