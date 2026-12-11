/**
 * Festival sense. A helper from Bengal waits for Durga Puja, a helper from Tamil Nadu for Pongal,
 * and the home often finds out the day before. Unisay keeps a small calendar and says, a few weeks
 * ahead, whose big day is coming, so leave can be talked about early.
 *
 * The language a helper hears is used as a hint for where home is. It is a hint, not a fact:
 * the line says "ask", it never books leave on its own.
 *
 * Dates: timeanddate.com "Holidays and Observances in India in 2027", read on 11 Dec 2026.
 * Dates set by the moon can move by a day from place to place.
 */
import type { Helper, Lang, State } from './types'
import { fromIso, iso, today } from './dates'

export interface Festival { date: string; name: string; langs: Lang[] | 'all'; days?: number }

export const FESTIVALS: Festival[] = [
  { date: '2026-12-25', name: 'Christmas', langs: 'all' },
  { date: '2027-01-14', name: 'Makar Sankranti', langs: ['hi', 'bn', 'or', 'te', 'kn'] },
  { date: '2027-01-15', name: 'Pongal', langs: ['ta'] },
  { date: '2027-02-11', name: 'Saraswati Puja', langs: ['bn', 'or'] },
  { date: '2027-03-06', name: 'Maha Shivaratri', langs: ['hi'] },
  { date: '2027-03-22', name: 'Holi', langs: ['hi'] },
  { date: '2027-03-22', name: 'Dol Jatra', langs: ['bn', 'or'] },
  { date: '2027-04-07', name: 'Ugadi', langs: ['te', 'kn'] },
  { date: '2027-04-14', name: 'Tamil New Year', langs: ['ta'] },
  { date: '2027-04-14', name: 'Odia New Year', langs: ['or'] },
  { date: '2027-04-15', name: 'Poila Boishakh, the Bengali New Year', langs: ['bn'] },
  { date: '2027-07-05', name: 'Rath Yatra', langs: ['or'] },
  { date: '2027-09-04', name: 'Ganesh Chaturthi', langs: ['hi', 'te', 'kn'] },
  { date: '2027-10-06', name: 'Durga Puja', langs: ['bn', 'or'], days: 4 },
  { date: '2027-10-09', name: 'Dussehra', langs: ['hi', 'te', 'kn', 'ta'] },
  { date: '2027-10-29', name: 'Diwali', langs: 'all' },
  { date: '2027-11-04', name: 'Chhath Puja', langs: ['hi'] },
  { date: '2027-12-25', name: 'Christmas', langs: 'all' },
]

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
