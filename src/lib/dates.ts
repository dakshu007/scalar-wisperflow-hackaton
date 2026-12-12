import { FESTIVAL_ANY, festivalNamed } from './festivalDays'

export const pad = (n: number) => String(n).padStart(2, '0')

export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const fromIso = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const today = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate()

export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`

export const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** Spoken weekday words in English, Hinglish, Tanglish and Kanglish → weekday index. */
// Tamil says "sanikizhamai" (Saturday) as well as "sani".
const KIZHAMAI = '(?:k?kizh?amai|k?kilamai)?'
const WEEKDAY_WORDS: [RegExp, number][] = [
  [new RegExp(`\\b(sunday|ravivar|itwar|(?:nyayiru|gnayiru|nyayitru|gnayitru)${KIZHAMAI}|bhanuvaa?ra|ravivaa?ra)\\b|ஞாயிறு|रविवार`, 'i'), 0],
  [new RegExp(`\\b(monday|mon|somvar|thingal${KIZHAMAI}|somavaa?ra)\\b|திங்கள்|सोमवार`, 'i'), 1],
  [new RegExp(`\\b(tuesday|tue|tues|mangalvar|sevvai${KIZHAMAI}|mangalavaa?ra)\\b|செவ்வாய்|मंगलवार`, 'i'), 2],
  [new RegExp(`\\b(wednesday|wed|budhvar|(?:budhan|pudhan)${KIZHAMAI}|budhavaa?ra)\\b|புதன்|बुधवार`, 'i'), 3],
  [new RegExp(`\\b(thursday|thu|thurs|guruvar|(?:viyazhan|vyazhan)${KIZHAMAI}|guruvaa?ra)\\b|வியாழன்|गुरुवार`, 'i'), 4],
  [new RegExp(`\\b(friday|fri|shukravar|velli${KIZHAMAI}|shukravaa?ra)\\b|வெள்ளி|शुक्रवार`, 'i'), 5],
  [new RegExp(`\\b(saturday|shanivar|sani${KIZHAMAI}|shanivaa?ra)\\b|சனி|शनिवार`, 'i'), 6],
]

// Days counted from today. Longest phrases first, so "day after tomorrow" is not read as "tomorrow".
const REL_WORDS: [RegExp, number][] = [
  [/\b(day after tomorrow|day after|parso|parson|nalaniku|naalanniku|naala marunaal|naadiddu|nadiddu|naadidu|ellundi)\b|परसों|ನಾಡಿದ್ದು/i, 2],
  [/\b(yesterday|nethu|nettru|netru|ninne)\b|நேற்று/i, -1],
  [/\b(today|tonight|aaj|aj|inniki|inniku|innaikku|indru|ippo|ivattu|ivathu|ivaththu)\b|இன்று|आज|আজ|ଆଜି|ఈరోజు|ಇಂದು|ಇವತ್ತು/i, 0],
  [/\b(tomorrow|kal|naalaiku|nalaiku|naalai|nalai|naaliki|repu|naale|nale)\b|நாளை|कल|কাল|କାଲି|రేపు|ನಾಳೆ/i, 1],
]
// Hindi "kal" is also yesterday; these endings say the thing already happened.
const KAL_PAST = /\b(diye the|diya tha|di thi|liye the|liya tha|le gaya|le gaye|gaye the|gaya tha|aaya tha|aayi thi|kiya tha|the kal|tha kal)\b/i

const MONTH_WORDS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

const nextWeekday = (from: Date, wd: number) => {
  const diff = (wd - from.getDay() + 7) % 7
  return addDays(from, diff)
}

const range = (a: Date, b: Date) => {
  const out: string[] = []
  let d = new Date(a)
  let guard = 0
  while (d <= b && guard++ < 62) {
    out.push(iso(d))
    d = addDays(d, 1)
  }
  return out
}

interface Found { index: number; dates: string[]; text: string }
interface DayRef { index: number; end: number; text: string; wd?: number; rel?: number }

/** Every single-day word in the text ("friday", "tomorrow", "naale"), in order, without overlaps. */
function dayRefs(lower: string): DayRef[] {
  const out: DayRef[] = []
  const taken = (i: number, e: number) => out.some((r) => i < r.end && e > r.index)
  const scan = (re: RegExp, make: (m: RegExpExecArray) => Partial<DayRef>) => {
    const g = new RegExp(re.source, 'gi')
    let m: RegExpExecArray | null
    while ((m = g.exec(lower))) {
      const end = m.index + m[0].length
      if (!taken(m.index, end)) out.push({ index: m.index, end, text: m[0], ...make(m) })
    }
  }
  for (const [re, n] of REL_WORDS) scan(re, () => ({ rel: n }))
  for (const [re, wd] of WEEKDAY_WORDS) scan(re, () => ({ wd }))
  return out.sort((a, b) => a.index - b.index)
}

/** Find all date expressions in text with their positions. */
export function findDates(text: string, base = today()): Found[] {
  const found: Found[] = []
  const lower = text.toLowerCase()
  const covered: [number, number][] = []
  const isCovered = (i: number, e = i + 1) => covered.some(([s, x]) => i < x && e > s)
  const add = (index: number, end: number, dates: string[]) => {
    found.push({ index, dates, text: text.slice(index, end) })
    covered.push([index, end])
  }
  let m: RegExpExecArray | null

  // "next week" → the coming Monday to Sunday; "this weekend" → the coming Saturday and Sunday.
  const nextWeekRe = /\b(next week|agle haft[ae]|agle saptah|adutha vaaram|mundina vaara|vachche vaaram)\b/gi
  while ((m = nextWeekRe.exec(lower))) {
    const monday = addDays(base, (1 - base.getDay() + 7) % 7 || 7)
    add(m.index, m.index + m[0].length, range(monday, addDays(monday, 6)))
  }
  // "every Sunday" → the next four Sundays (Unisay keeps days, not rules, so it writes them out).
  for (const [re, wd] of WEEKDAY_WORDS) {
    const every = new RegExp(`\\b(?:every|each|har|ovvoru|prathi|prati|pratiyondu)\\s+(?:${re.source.replace(/\\b/g, '')})`, 'gi')
    while ((m = every.exec(lower))) {
      const first = nextWeekday(base, wd)
      add(m.index, m.index + m[0].length, [0, 7, 14, 21].map((k) => iso(addDays(first, k))))
    }
  }

  // "20 la irundhu 27 varai" (Tamil), "20 se 27 tak" (Hindi), "20 inda 27 varege" (Kannada): days of this month (or the next).
  const nativeRangeRe = /\b(\d{1,2})\s*(?:la|il|ல)?\s*(?:irundhu|irunthu|muthal|mudhal|se|inda|ninda|dinda)\s+(\d{1,2})\s*(?:varai|varaikkum|varaikum|tak|takk|varege|varegu)\b/gi
  while ((m = nativeRangeRe.exec(lower))) {
    const a = Number(m[1])
    const b = Number(m[2])
    if (a < 1 || a > 31 || b < 1 || b > 31) continue
    let start = new Date(base.getFullYear(), base.getMonth(), a)
    if (start < base) start = new Date(base.getFullYear(), base.getMonth() + 1, a)
    const end = b >= a ? new Date(start.getFullYear(), start.getMonth(), b) : new Date(start.getFullYear(), start.getMonth() + 1, b)
    add(m.index, m.index + m[0].length, range(start, end))
  }

  // "from next month" → every day of next month (a stop that starts on the 1st).
  const nextMonthRe = /\b(?:from\s+)?(next month|agle mahine|adutha maasam|mundina tingalu)\b/gi
  while ((m = nextMonthRe.exec(lower))) {
    const first = new Date(base.getFullYear(), base.getMonth() + 1, 1)
    add(m.index, m.index + m[0].length, range(first, new Date(first.getFullYear(), first.getMonth() + 1, 0)))
  }
  const weekendRe = /\b((this |is |indha |ee )?week ?end)\b/gi
  while ((m = weekendRe.exec(lower))) {
    // On a Sunday the rest of "this weekend" is only today, and people mean the coming one: Saturday and Sunday ahead.
    const sat = base.getDay() === 6 ? base : nextWeekday(base, 6)
    add(m.index, m.index + m[0].length, [sat, addDays(sat, 1)].filter((d) => d >= base).map(iso))
  }

  // "New Year day", "on New Year's Eve": 1 January (the eve is 31 December). "Tamil New Year" is in the festival calendar.
  const newYearRe = /\b(?<!(?:tamil|odia|bengali|telugu|kannada|hindu)\s)(?:on\s+)?new\s*year(?:'?s)?(\s+eve)?(?:\s+day)?\b/gi
  while ((m = newYearRe.exec(lower))) {
    const jan1 = new Date(base.getFullYear() + 1, 0, 1)
    const d = m[1] ? addDays(jan1, -1) : base.getMonth() === 0 && base.getDate() === 1 ? base : jan1
    add(m.index, m.index + m[0].length, [iso(d)])
  }

  // "on Christmas", "Diwali day", "Pongal andru": the festival's next day, from Unisay's small calendar.
  // Only with "on" or a word for "day": "pongal" alone is also a breakfast.
  const festRe = new RegExp(`\\bon\\s+(?:the\\s+)?(${FESTIVAL_ANY})(?:\\s+day)?\\b|\\b(${FESTIVAL_ANY})\\s+(?:day|andru|annaiku|anniku|ke din|dina|roju|ku|kku|ke liye|ki chutti|ge|kke)\\b`, 'gi')
  while ((m = festRe.exec(lower))) {
    const f = festivalNamed(m[1] ?? m[2], iso(base))
    if (f && !isCovered(m.index, m.index + m[0].length)) add(m.index, m.index + m[0].length, [f.date])
  }

  // "from 26th, back on 2nd January": away from the first day until the day before coming back.
  const backRe = new RegExp(`\\bfrom\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b(?:\\s+(?:of\\s+)?(${MONTH_WORDS.join('|')})[a-z]*)?[^.?!]{0,40}?\\b(?:back|returning|coming back|will return|return)\\s+(?:on|by)\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b(?:\\s+(?:of\\s+)?(${MONTH_WORDS.join('|')})[a-z]*)?`, 'gi')
  while ((m = backRe.exec(lower))) {
    const a = Number(m[1])
    const b = Number(m[3])
    if (a < 1 || a > 31 || b < 1 || b > 31) continue
    let start = new Date(base.getFullYear(), m[2] ? MONTH_WORDS.indexOf(m[2].slice(0, 3)) : base.getMonth(), a)
    if (start < base) start = m[2] ? new Date(start.getFullYear() + 1, start.getMonth(), a) : new Date(base.getFullYear(), base.getMonth() + 1, a)
    let back = new Date(start.getFullYear(), m[4] ? MONTH_WORDS.indexOf(m[4].slice(0, 3)) : start.getMonth(), b)
    while (back <= start) back = m[4] ? new Date(back.getFullYear() + 1, back.getMonth(), b) : new Date(back.getFullYear(), back.getMonth() + 1, b)
    add(m.index, m.index + m[0].length, range(start, addDays(back, -1)))
  }

  // A day of the month: "the 15th", "22nd December", "15 Dec", "21 tarikh". This month, or the next one if it has passed.
  // "on 28 29 30", "on 28, 29 and 30": bare days of the month after "on".
  const runRe = /\bon\s+(?:the\s+)?(\d{1,2})\b((?:\s*(?:,|and|&)?\s*\d{1,2}\b)+)(?!\s*(?:st|nd|rd|th|rupees?|rs|packets?|clothes|rotis?|days?|am|pm|baje|o'?clock|:|\.\d))/gi
  while ((m = runRe.exec(lower))) {
    const days = [m[1], ...(m[2].match(/\d{1,2}/g) ?? [])].map(Number)
    // Days in a list go up: "on 25 2 packets" is the 25th and then a count.
    if (days.some((d, i) => d < 1 || d > 31 || (i > 0 && d <= days[i - 1]))) continue
    add(m.index, m.index + m[0].length, days.map((d) => { let x = new Date(base.getFullYear(), base.getMonth(), d); if (x < base) x = new Date(base.getFullYear(), base.getMonth() + 1, d); return iso(x) }))
  }

  // "On 25 2 packets extra", "on 25 10 extra rotis": a bare day followed by a count of something.
  const dayThenCount = /\bon\s+(?:the\s+)?(\d{1,2})\b(?=\s+\d{1,3}\s*(?:extra\s+|more\s+)?(?:packets?|rotis?|chapatis?|clothes|litres?|liters?|kg|cans?|pieces?|shirts?|papers?)\b)/gi
  while ((m = dayThenCount.exec(lower))) {
    const d = Number(m[1])
    if (d < 1 || d > 31 || isCovered(m.index, m.index + m[0].length)) continue
    let x = new Date(base.getFullYear(), base.getMonth(), d)
    if (x < base) x = new Date(base.getFullYear(), base.getMonth() + 1, d)
    add(m.index, m.index + m[0].length, [iso(x)])
  }

  // Said about the past ("was absent on the 10th"): a day before today stays in this month.
  // Only a past word in the same part of the sentence counts: "came late, leave on the 10th" is a coming 10th.
  const PAST = /\b(?:was|were|did|didn'?t|did not|absent|took|gave|given|missed|went)\b/
  const pastAt = (at: number) => PAST.test(`${lower.slice(0, at).split(/[,;.!?]/).pop()} ${lower.slice(at).split(/[,;.!?]/)[0]}`)
  const domRe = new RegExp(`\\b(?:the\\s+)?(\\d{1,2})(?:(st|nd|rd|th)\\b(?:\\s+(?:of\\s+)?(${MONTH_WORDS.join('|')})[a-z]*)?|\\s+(${MONTH_WORDS.join('|')})[a-z]*|\\s*(?:tarikh|tareekh|taarikh|tarik|thethi|theti|tedi|taareekh)\\b)`, 'gi')
  while ((m = domRe.exec(lower))) {
    const day = Number(m[1])
    const mon = m[3] ?? m[4]
    if (day < 1 || day > 31 || isCovered(m.index, m.index + m[0].length)) continue
    let d: Date
    if (mon) {
      d = new Date(base.getFullYear(), MONTH_WORDS.indexOf(mon.slice(0, 3)), day)
      if (d < base) d = new Date(base.getFullYear() + 1, d.getMonth(), day)
    } else {
      d = new Date(base.getFullYear(), base.getMonth(), day)
      if (d < base && !pastAt(m.index)) d = new Date(base.getFullYear(), base.getMonth() + 1, day)
    }
    if (d.getDate() !== day) continue // the 31st of a short month
    // "till 1st January": every day from tomorrow up to that day.
    const till = /\b(?:till|until|upto|up to)\s+(?:the\s+)?$/.exec(lower.slice(0, m.index))
    if (till && d > base && !/\bfrom\b/.test(lower.slice(0, till.index))) add(till.index, m.index + m[0].length, range(addDays(base, 1), d))
    else add(m.index, m.index + m[0].length, [iso(d)])
  }

  // "from 20 to 22", "20th to 22nd December": a run of days in this month (or into the next one).
  const domRangeRe = new RegExp(`\\b(?:from\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?|(\\d{1,2})(?:st|nd|rd|th))\\s+(?:to|till|until|-)\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?:rupees?|rs|packets?|clothes|rotis?|days?))(?:\\s+(?:of\\s+)?(${MONTH_WORDS.join('|')})[a-z]*)?`, 'gi')
  while ((m = domRangeRe.exec(lower))) {
    const a = Number(m[1] ?? m[2])
    const b = Number(m[3])
    if (a < 1 || a > 31 || b < 1 || b > 31) continue
    const month = m[4] ? MONTH_WORDS.indexOf(m[4].slice(0, 3)) : base.getMonth()
    let start = new Date(base.getFullYear(), month, a)
    if (start < base && !m[4]) start = new Date(base.getFullYear(), month + 1, a)
    else if (start < base) start = new Date(base.getFullYear() + 1, month, a)
    const end = b >= a ? new Date(start.getFullYear(), start.getMonth(), b) : new Date(start.getFullYear(), start.getMonth() + 1, b)
    // Drop whatever the single-day pass above made of these two numbers.
    for (let i = found.length - 1; i >= 0; i--) if (found[i].index >= m.index && found[i].index < m.index + m[0].length) found.splice(i, 1)
    add(m.index, m.index + m[0].length, range(start, end))
  }

  const refs = dayRefs(lower).filter((r) => !isCovered(r.index, r.end))
  const resolve = (r: DayRef, from: Date) => {
    if (r.wd !== undefined) return nextWeekday(from, r.wd)
    if (r.rel === 1 && /^kal$/.test(r.text) && KAL_PAST.test(lower)) return addDays(base, -1)
    return addDays(base, r.rel ?? 0)
  }
  const JOIN = /^\s*(?:to|till|until|upto|up to|se|-|–|la irundhu|lerndhu|muthal|mudhal|thru|through|inda|ninda|dinda)\s*(?:next\s+|this\s+|coming\s+)?$/
  const LIST = /^\s*(?:,|and|aur|&|um|mattu)?\s*(?:,|and|aur|&)?\s*$/
  const used = new Set<DayRef>()

  // Ranges: "friday to sunday", "tomorrow to friday", "fri se sun tak", "shukravara inda bhanuvara".
  for (let i = 0; i + 1 < refs.length; i++) {
    const a = refs[i]
    const b = refs[i + 1]
    if (used.has(a) || !JOIN.test(lower.slice(a.end, b.index))) continue
    const start = resolve(a, base)
    let end = resolve(b, start)
    if (end < start) end = addDays(end, 7)
    add(a.index, b.end, range(start, end))
    used.add(a)
    used.add(b)
  }

  // "till Wednesday", "Wednesday varai": from tomorrow up to that day.
  for (const r of refs) {
    if (used.has(r)) continue
    const before = /\b(?:till|until|upto|up to)\s+(?:next\s+|this\s+|coming\s+)?$/.exec(lower.slice(0, r.index))
    const after = /^\s+(?:tak|varai|varaikkum|varaikum|varege|tanaka)\b/.exec(lower.slice(r.end))
    if (!before && !after) continue
    const start = addDays(base, 1)
    const end = r.wd !== undefined ? nextWeekday(start, r.wd) : resolve(r, base)
    add(before ? before.index : r.index, after ? r.end + after[0].length : r.end, end < start ? [iso(end)] : range(start, end))
    used.add(r)
  }

  // Single days. In a list ("Saturday and Sunday") each weekday is the next one after the day before it,
  // so a list said on a Sunday does not jump back to today.
  let prev: { ref: DayRef; date: Date } | null = null
  for (const r of refs) {
    if (used.has(r)) { prev = null; continue }
    // "Today Sunday" said on a Sunday names the same day twice, not a list.
    const sameDay = prev && r.wd === base.getDay() && iso(prev.date) === iso(base) && /^[\s,]*(?:is\s+)?$/.test(lower.slice(prev.ref.end, r.index))
    const chained = !sameDay && prev && LIST.test(lower.slice(prev.ref.end, r.index))
    let date = resolve(r, chained && r.wd !== undefined ? addDays(prev!.date, 1) : base)
    if (!chained && !sameDay && r.wd !== undefined && iso(date) === iso(base) && !/\b(?:this|today|aaj|indha|ee|inniki|innaikku|indru)\s+(?:is\s+|hai\s+)?$|\b(?:it'?s|it is|its)\s+$/.test(lower.slice(0, r.index))) date = addDays(date, 7)
    add(r.index, r.end, [iso(date)])
    prev = { ref: r, date }
  }

  // Durations: "two days", "2 din", "rendu naal" - resolved later against context
  return found.sort((a, b) => a.index - b.index)
}

const DUR_WORDS: Record<string, number> = {
  a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5,
  oru: 1, onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5,
  ondu: 1, eradu: 2, mooru: 3, naalku: 4, aidu: 5,
}
const DUR_NUM = '\\d+|one|two|three|four|five|six|seven|ek|do|teen|chaar|char|paanch|oru|onnu|rendu|moonu|naalu|anju|ondu|eradu|mooru|naalku|aidu'
const DUR_DAYS = 'days?|din|naal|naatkal|dina|dinagalu|roju|rojulu'
const DUR_WEEKS = 'weeks?|haft[ae]|vaaram|vaara'
/** Every "N days" / "N weeks" phrase, so callers can strip them before looking for other numbers. */
export const DURATION_RE = new RegExp(`\\b(${DUR_NUM}|a)\\s*(${DUR_DAYS}|${DUR_WEEKS})\\b`, 'gi')

/** "two days", "2 din", "rendu naal", "eradu dina" → 2; "one week" → 7 */
export function findDuration(text: string): number | undefined {
  const t = text.toLowerCase()
  const d = t.match(new RegExp(`(?<![\\d.])\\b(${DUR_NUM})\\s*(${DUR_DAYS})\\b`))
  if (d) return /^\d+$/.test(d[1]) ? Number(d[1]) : DUR_WORDS[d[1]]
  const w = t.match(new RegExp(`(?<![\\d.])\\b(${DUR_NUM}|a)\\s*(${DUR_WEEKS})\\b`))
  if (w) return 7 * (/^\d+$/.test(w[1]) ? Number(w[1]) : DUR_WORDS[w[1]])
  return undefined
}

export function expandDuration(start: string, n: number) {
  return range(fromIso(start), addDays(fromIso(start), n - 1))
}

/** Human readable date list in English: "Fri 21 - Sun 23 Nov" */
export function describeDates(dates: string[]): string {
  if (!dates.length) return ''
  const t = iso(today())
  const tm = iso(addDays(today(), 1))
  const one = (s: string) => {
    if (s === t) return 'today'
    if (s === tm) return 'tomorrow'
    const d = fromIso(s)
    return `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()}`
  }
  if (dates.length === 1) return one(dates[0])
  if (isContiguous(dates)) return `${one(dates[0])} - ${one(dates[dates.length - 1])}`
  return dates.map(one).join(', ')
}

export function isContiguous(dates: string[]) {
  for (let i = 1; i < dates.length; i++) {
    if (iso(addDays(fromIso(dates[i - 1]), 1)) !== dates[i]) return false
  }
  return true
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}
