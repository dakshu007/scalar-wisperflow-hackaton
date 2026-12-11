/**
 * Festival sense. A helper from Bengal waits for Durga Puja, a helper from Tamil Nadu for Pongal,
 * and the home often finds out the day before. Unisay keeps a small calendar and says, a few weeks
 * ahead, whose big day is coming, so leave can be talked about early.
 *
 * The language a helper hears is used as a hint for where home is. It is a hint, not a fact:
 * the line says "ask", it never books leave on its own.
 *
 * The calendar itself is in festivalDays.ts.
 */
import type { Helper, Lang, State } from './types'
import { fromIso, iso, today } from './dates'
import { FESTIVALS, festivalNamed, type Festival } from './festivalDays'

export { FESTIVALS, type Festival } from './festivalDays'

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const dayText = (d: string) => { const x = fromIso(d); return `${WD[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}` }
const daysTo = (d: string, now: Date) => Math.round((fromIso(d).getTime() - fromIso(iso(now)).getTime()) / 86_400_000)

export interface Soon { festival: Festival; inDays: number; who: Helper[] }

/** Festivals in the next `within` days that matter to someone in this home, nearest first. */
export function festivalsSoon(helpers: Helper[], within = 35, now = today()): Soon[] {
  return FESTIVALS
    .map((festival) => ({ festival, inDays: daysTo(festival.date, now), who: festival.langs === 'all' ? [] : helpers.filter((h) => (festival.langs as Lang[]).includes(h.lang)) }))
    .filter((x) => x.inDays >= 0 && x.inDays <= within && (x.festival.langs === 'all' ? helpers.length > 0 : x.who.length > 0))
    .sort((a, b) => a.inDays - b.inDays)
}

const when = (n: number) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`)

/** "Pongal is on Fri 15 Jan, in 33 days: a big day for Lakshmi. Ask if she needs leave." */
export function festivalSentence(x: Soon): string {
  const head = `${x.festival.name} is on ${dayText(x.festival.date)}, ${when(x.inDays)}`
  if (!x.who.length) return `${head}.`
  return `${head}: a big day for ${list(x.who.map((h) => h.name))}. Ask about leave early.`
}

/** For "Today at home": at most two festivals, the nearest first. Empty when nothing is near. */
export function festivalLine(s: State, within = 35, now = today()): string {
  return festivalsSoon(s.helpers, within, now).slice(0, 2).map(festivalSentence).join(' ')
}

/** For the person sheet: her next festival in the coming weeks, or nothing. */
export function nextFestivalFor(h: Helper, within = 45, now = today()): string {
  const x = festivalsSoon([h], within, now).find((f) => f.who.length)
  return x ? `${x.festival.name} is on ${dayText(x.festival.date)}, ${when(x.inDays)}. It is a big day in many ${LANG_HOME[h.lang]} homes.` : ''
}

const LANG_HOME: Record<Lang, string> = { en: '', hi: 'Hindi-speaking', bn: 'Bengali', or: 'Odia', ta: 'Tamil', te: 'Telugu', kn: 'Kannada' }

/** "When is Diwali?": that one festival, and whose big day it is in this home. Null when no festival is named. */
export function festivalAsked(text: string, helpers: Helper[], now = today()): string | null {
  const festival = festivalNamed(text, iso(now))
  if (!festival) return null
  return festivalSentence({ festival, inDays: daysTo(festival.date, now), who: festival.langs === 'all' ? [] : helpers.filter((h) => (festival.langs as Lang[]).includes(h.lang)) })
}
