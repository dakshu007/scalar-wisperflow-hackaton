/**
 * Offline parser: understands everyday English, Hinglish, Tanglish and Kanglish
 * household instructions without any API key. The AI path (ai.ts) handles
 * everything else; this keeps the demo working with zero setup and no network.
 */
import type { Action, Clarification, Draft, Helper, Role } from './types'
import { DURATION_RE, addDays, expandDuration, findDates, findDuration, iso, today } from './dates'
import { findNumber } from './numbers'
import { canTemplate, composeMessage } from './i18n'
import { uid } from './store'
import { NATIVE_WORD, toLatin } from './translit'
import { customJobWords } from './jobs'

const ROLE_WORDS: Record<Role, RegExp> = {
  milkman: /\b(milk|milkman|doodh|dudh|doodhwala|paal|paalkaran|pal|haalu|halu)\b|பால்|दूध|ಹಾಲು/gi,
  paper: /\b(paper|papers|newspaper|news paper|akhbar|pepar|paperboy)\b|பேப்பர்|अखबार/gi,
  press: /\b(press|presswala|press-wala|iron|ironing|istri|isthiri|dhobi|clothes|kapde|kapda|thuni|uniforms?)\b|இஸ்திரி|प्रेस/gi,
  cook: /\b(cook|cooking|khana|samayal|roti|rotis|chapati|chapathi|dinner|lunch|breakfast|tiffin|sabzi)\b|சமையல்|खाना/gi,
  maid: /\b(maid|bai|jhadu|pocha|cleaning|vessels|bartan|paathiram|house ?help|house ?keep(?:er|ing))\b/gi,
  driver: /\b(driver|car|gaadi|vandi|pick ?up|drop)\b/gi,
  other: /$^/g,
}
/** The words that mean this person's job: the built-in ones, or the name of a job the family made up ("gardener"). */
const roleSrc = (h: Helper) => (h.job?.label.trim() ? `\\b(?:${customJobWords(h.job)})\\b` : ROLE_WORDS[h.role].source)

const NEG = /\b(no|not|don'?t|dont|stop|cancel|band|bandh|mat|nahi|nahin|vendam|venda|vendaam|venam|vaenam|venaam|skip|off|illa|vaa?ndaam|bedaa?|bedi|bara?bed[ia]|vaddu|oddu)\b|வேண்டாம்|मत|नहीं|ಬೇಡ/i
const LEAVE_WORD = /\b(leave|chutti|chhutti|holiday|liv|leev|off day|day off|lev|raje|selavu|sick|unwell|fever|bimaar|beemar|biimaar|not feeling well|udambu sari ?(?:illa|yilla))\b|லீவு|छुट्टी|ರಜೆ/i
// "leave the keys with the watchman", "leave it outside": the English verb, not a day off.
const LEAVE_VERB = /\bleave\s+(?:it|them|everything|(?:the|a|an|my|our|your|his|her|some)\s+(?!day\b|days\b|whole\b|next\b|coming\b|week\b|\d))/gi
// "don't give leave", "cancel her leave", "chutti mat dena": saying no to leave must never grant it.
const NEG_LEAVE = /\b(?:don'?t|dont|do not|no|not|cancel|mat|nahi|venam|vendam|venda|beda)\b\W+(?:[\w']+\W+){0,2}?(?:leave|chutti|chhutti|raje)\b|\b(?:leave|chutti|chhutti|raje)\b\W+(?:[\w']+\W+)?(?:mat|nahi|nahin|venam|vendam|venda|beda|cancel(?:led)?)\b(?:\s+(?:nu|dena|do|de|kudu\w*|kodu\w*|kodbedi|milegi|hai|denge)\b|\W*$|\s*[,.;])/i
// Pay words that belong to the leave said just before them.
const NO_CUT = /\b(?:no|without|not?)\s+(?:salary\s+|pay\s+)?cut\b|\bcut\s+(?:illa|nahi|mat|venam|vendam|beda)\b|\bpaise?\s+(?:nahi|mat)\s+kat\w*|\bsambalam\s+(?:pidikka|cut)\s*(?:vendam|venam|venda|maatom)\b|\b(?:with|full)\s+pay\b|(?<!un)\bpaid\b/i
const UNPAID = /\bunpaid\b|\bwithout pay\b|\bloss of pay\b|\blop\b|\bcut\s+(?:the\s+|her\s+|his\s+)?(?:salary|pay)\b|\b(?:salary|pay)\s+cut\b|\bcut pannu\w*|\bpaise?\s+kat\w*|\bkatenge\b|\bkaa?tna\b/i
const EXTRA = /\b(extra|more|zyada|jyada|adhigama|innoru|kooda|additional|jaa?sti|hechchu|ekkuva)\b|அதிகமா|ज़्यादा|ಜಾಸ್ತಿ/i
const ADVANCE = /\b(advance|adv|udhaar|udhar|kadan)\b|அட்வான்ஸ்|एडवांस/i
const ONLY = /\b(only|mattum|sirf|bas|matram|maatram|mathra|matra)\b|மட்டும்|सिर्फ़|ಮಾತ್ರ/i
const GIVEN = /\b(gave|given|kuduthen|kuduthom|diye|diya|handed)\b/i
const AWAY = /out of town|ooru la irukka maatom|bahar|not home|veetla illa|away/i
// Coming to work, as opposed to cooking or cleaning something.
const COME = /\b(come|coming|comes|aana|aao|aaiye|vara|varanum|vaanga|varadheenga|baa|banni|bara?bed[ia]|baruvudu|work|duty|kaam|velai|kelasa)\b/i
// Clock times, phone numbers and head-counts are numbers, but never a quantity or an amount.
const TIME = /\b(?:at|by|around)\s+\d{1,2}(?::\d{2})?\s*(?:am|pm|o'?clock|baje|mani|manikku)?\b|\b\d{1,2}(?::\d{2})?\s*(?:am|pm|o'?clock|baje|mani|manikku|gante|ganta)\b/gi
const PHONE = /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g
const HEADS = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:people|guests|persons|members|log|peru|jana)\b/gi
// Words that join two clauses, or two people who share one instruction.
const SEP = /[,;&]|\b(?:and|aur|so|but|also|then|tell|ask|plus)\b/gi
const EVERYONE = /\b(everyone|everybody|all of you|ellarum|ellaarum|ellaru|ellarigu|sab log|sab ko|sabko|sabhi)\b[\s,]*/i
// "Lakshmi leave tomorrow, but Sunita should come", "Sunita is sick so Lakshmi will cook": what comes after "but" or "so" is a new instruction.
const CONTRAST = /\b(?:but|aana|aanaa|aanal|lekin|magar|aadre|kaani|so|isliye|adhanaala|adhunaala|aadudarinda)\b/gi
// "..., actually no, keep it" / "Sorry, ignore that": the clause just before is taken back.
const TAKE_BACK = /(?:^|[,.!?;]\s*)(?:(?:actually|wait|sorry|oh|no|ok|okay)\b[,\s]*)*(?:keep it(?: as (?:it is|usual))?|never ?mind|forget (?:it|that|this)|ignore (?:it|that|this)|scratch that|cancel that|don'?t cancel(?: it| that)?)(?=\s*(?:[,.!?;]|$))[.!]?/i
const DUR_AFTER_DAY = new RegExp(`^\\s*(?:for\\s+)?(?:${DURATION_RE.source})`, 'i')
const CONNECT = /^[\s,&]*(?:(?:and|aur|um|the|didi|akka|anna|bhaiya|amma|ji|both|ko|ku|kum)\b[\s,&]*)*$/i
const FILLER = new Set(['please', 'pls', 'ku', 'ko', 'ki', 'ge', 'ji', 'akka', 'didi', 'anna', 'bhaiya', 'amma', 'the', 'a', 'to', 'for', 'on', 'from', 'need', 'needed', 'we', 'i', 'is', 'it', 'dena', 'do', 'nu', 'sollunga', 'bolo', 'heli'])

interface Mention { helperId: string; start: number; end: number; how: 'name' | 'fuzzy' | 'role' }

function lev(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

const STOP = new Set(['the', 'and', 'so', 'to', 'for', 'akka', 'didi', 'anna', 'bhaiya', 'ku', 'ko', 'ki', 'la', 'ji', 'amma', 'please', 'only', 'pannunga', 'iron', 'mattum', 'sirf', 'bas', 'karo', 'karna', 'press', 'do', 'tell', 'that', 'him', 'her',
  'ge', 'raje', 'beda', 'haalu', 'naale', 'dina', 'eradu', 'maadi', 'madi', 'mathra', 'matra', 'kodi', 'jaasti', 'avare', 'avarige'])
// Spoken case endings stuck to a name: "Sunitage" (Kannada), "Sunitakku" (Tamil).
const NAME_TAIL = '(?:i?ge|k?ku|ukku)?'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** The same name however it is spelt: Lakshmi / Laxmi, Sunita / Sunitha. */
const sound = (w: string) => w.toLowerCase().replace(/ksh/g, 'ks').replace(/x/g, 'ks').replace(/th/g, 't').replace(/dh/g, 'd').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/aa/g, 'a').replace(/w/g, 'v')

/** A regex for a helper's name: the full name, or its first word, with an optional spoken ending. */
function nameRegex(name: string, flags = 'g') {
  const full = name.trim().toLowerCase()
  if (!full) return null
  const first = full.split(/\s+/)[0]
  const alts = [...new Set([full, ...(first.length >= 3 && first !== full ? [first] : [])])].map((n) => esc(n).replace(/\s+/g, '\\s+'))
  return new RegExp(`(?<![a-z])(?:${alts.join('|')})${NAME_TAIL}(?![a-z])`, flags)
}

const sentenceBreak = (between: string) => /[.?!।](\s|$)/.test(between)

function findMentions(text: string, helpers: Helper[]): Mention[] {
  const out: Mention[] = []
  const lower = text.toLowerCase()
  for (const h of helpers) {
    const re = nameRegex(h.name)
    if (!re) continue
    let m: RegExpExecArray | null
    while ((m = re.exec(lower))) {
      if (!m[0]) { re.lastIndex++; continue }
      out.push({ helperId: h.id, start: m.index, end: m.index + m[0].length, how: 'name' })
    }
  }
  // Other spellings ("Laxmi", "Sunitha") are the same person; near misses ("Ramessh") are asked about.
  const words = [...lower.matchAll(/[a-z]{4,}/g)]
  for (const w of words) {
    if (out.some((o) => w.index! >= o.start && w.index! < o.end)) continue
    if (STOP.has(w[0])) continue
    for (const h of helpers) {
      const n = h.name.trim().toLowerCase().split(/\s+/)[0]
      if (!/^[a-z]+$/.test(n)) continue
      if (sound(w[0]) === sound(n)) {
        out.push({ helperId: h.id, start: w.index!, end: w.index! + w[0].length, how: 'name' })
        break
      }
      const d = lev(w[0], n)
      if (d > 0 && d <= (n.length > 5 ? 2 : 1) && Math.abs(w[0].length - n.length) <= 2) {
        out.push({ helperId: h.id, start: w.index!, end: w.index! + w[0].length, how: 'fuzzy' })
      }
    }
  }
  // Names written in Tamil, Hindi or Kannada script ("சுனிதா", "सुनीता", "ರಮೇಶ") match by how they sound.
  for (const w of text.matchAll(NATIVE_WORD)) {
    if (out.some((o) => w.index! >= o.start && w.index! < o.end)) continue
    const latin = toLatin(w[0])
    if (latin.length < 3) continue
    for (const h of helpers) {
      const n = h.name.trim().toLowerCase().split(/\s+/)[0]
      if (!/^[a-z]+$/.test(n) || n.length < 3) continue
      // A case ending can be glued on: "சுனிதாவுக்கு" (to Sunita) starts with "sunita".
      const sure = latin === n || sound(latin) === sound(n) || (latin.startsWith(n) && latin.length - n.length <= 6)
      const near = !sure && lev(latin.slice(0, n.length + 1), n) <= (n.length > 5 ? 2 : 1)
      if (sure || near) {
        out.push({ helperId: h.id, start: w.index!, end: w.index! + w[0].length, how: sure ? 'name' : 'fuzzy' })
        break
      }
    }
  }
  for (const h of helpers) {
    const re = new RegExp(roleSrc(h), 'gi')
    let m: RegExpExecArray | null
    while ((m = re.exec(lower))) {
      if (out.some((o) => m!.index >= o.start && m!.index < o.end)) continue
      out.push({ helperId: h.id, start: m.index, end: m.index + m[0].length, how: 'role' })
    }
  }
  out.sort((a, b) => a.start - b.start)
  // Merge consecutive mentions of the same helper inside one sentence (e.g. "Raju … uniform … iron")
  const merged: Mention[] = []
  for (const m of out) {
    const last = merged[merged.length - 1]
    if (last && last.helperId === m.helperId && !sentenceBreak(text.slice(last.end, m.start))) {
      last.end = Math.max(last.end, m.end)
      if (m.how === 'name') last.how = 'name'
      continue
    }
    merged.push({ ...m })
  }
  return merged
}

function onlyIronItem(seg: string, helper: Helper) {
  const name = nameRegex(helper.name)
  const cleaned = (name ? seg.toLowerCase().replace(name, ' ') : seg.toLowerCase())
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
  return cleaned.join(' ').trim() || undefined
}

export interface ParseResult {
  drafts: Draft[]
  clarifications: Clarification[]
}

const isLeave = (t: string) => LEAVE_WORD.test(t.replace(LEAVE_VERB, ' '))
/** Does this stretch say what to do? */
const instructionIn = (t: string) => isLeave(t) || ADVANCE.test(t) || EXTRA.test(t) || ONLY.test(t) || GIVEN.test(t) || NEG.test(t) || AWAY.test(t)
const uniq = (xs: string[]) => [...new Set(xs)].sort()

type Span = { start: number; end: number }
/** Clause breaks in a stretch of text. "Friday and Saturday" is one date list, not a break. */
function separators(text: string): Span[] {
  const dates = findDates(text).map((d) => ({ start: d.index, end: d.index + d.text.length }))
  const out: Span[] = []
  for (const m of text.matchAll(SEP)) {
    const start = m.index!
    const end = start + m[0].length
    if (dates.some((d) => start >= d.start && end <= d.end)) continue
    const before = dates.some((d) => d.end <= start && !text.slice(d.end, start).trim())
    const after = dates.some((d) => d.start >= end && !text.slice(end, d.start).trim())
    if (before && after) continue
    out.push({ start, end })
  }
  return out
}

/** Numbers that could be a quantity or an amount: dates, lengths, clock times, phone numbers and head-counts removed. */
function countable(t: string) {
  let out = t
  for (const d of findDates(t)) out = out.replace(d.text, ' ')
  return out.replace(DURATION_RE, ' ').replace(PHONE, ' ').replace(TIME, ' ').replace(HEADS, ' ')
}

/** "No" that means "don't come / don't deliver", not "no onion in the sabzi". */
function isPause(t: string, helper: Helper) {
  if (AWAY.test(t)) return true
  if (!NEG.test(t)) return false
  if (COME.test(t)) return true
  const delivers = helper.role === 'milkman' || helper.role === 'paper'
  if (delivers && new RegExp(roleSrc(helper), 'i').test(t)) return true
  // "Sunita tomorrow vendam": nothing else is said, so it is about coming.
  const name = nameRegex(helper.name)
  let rest = (name ? t.toLowerCase().replace(name, ' ') : t.toLowerCase())
  for (const d of findDates(rest)) rest = rest.replace(d.text.toLowerCase(), ' ')
  const words = rest.replace(DURATION_RE, ' ').replace(new RegExp(NEG.source, 'gi'), ' ').replace(new RegExp(roleSrc(helper), 'gi'), ' ').match(/[a-z']+/g) ?? []
  return words.filter((w) => !FILLER.has(w)).length <= 1
}

const THANKS = /\b(?:thank\s*(?:you|u)|thanks|thank|nandri|dhanyavaa?d|dhanyawaa?d|shukriya|dhanyavada(?:galu|lu)?)\b/gi
const THANKS_FILLER = new Set(['say', 'tell', 'big', 'so', 'much', 'very', 'sollu', 'bol', 'bolna', 'kehna', 'keh', 'helu', 'cheppu', 'cheppandi', 'and', 'her', 'him', 'them', 'my', 'our', 'everyone', 'everybody', 'all', 'ellarukum', 'sabko'])

/** "Say thank you to Sunita", "Sunita ku thanks sollu": only a thank-you, nothing else asked in the clause. */
function isThanks(u: string, helper: Helper) {
  if (!new RegExp(THANKS.source, 'i').test(u)) return false
  // "Tell Sunita to thank Lakshmi" asks Sunita to do the thanking: it is an instruction, not a thank-you to her.
  if (/\bto\s+thank\b/i.test(u)) return false
  const name = nameRegex(helper.name)
  let rest = name ? u.toLowerCase().replace(name, ' ') : u.toLowerCase()
  rest = rest.replace(THANKS, ' ').replace(new RegExp(roleSrc(helper), 'gi'), ' ')
  return (rest.match(/[a-z']+/g) ?? []).filter((w) => !FILLER.has(w) && !THANKS_FILLER.has(w)).length === 0
}

interface Context { before?: string[]; after?: string[]; durBefore?: number }
interface Outcome { actions: Action[]; conf: number; ask: Clarification[] }

/** One clause about one helper → one action (or a question, or a plain note). */
function readUnit(u: string, helper: Helper, m: Mention, ctx: Context, first: boolean): Outcome {
  const found = findDates(u)
  let dates = found.length ? uniq(found.flatMap((d) => d.dates)) : ctx.before ?? ctx.after
  const dur = findDuration(u) ?? (first ? ctx.durBefore : undefined)
  if (dur) dates = expandDuration(dates?.[0] ?? iso(addDays(today(), 1)), dur)
  const dateList = dates ?? [iso(addDays(today(), 1))]
  const guessed = !dates
  const nums = countable(u)
  const num = findNumber(nums)
  const actions: Action[] = []
  const ask: Clarification[] = []
  let conf = m.how === 'name' ? 0.95 : m.how === 'role' ? 0.88 : 0.6
  const note = (c: number) => {
    // The card already starts with the helper's name: drop "Tell Lakshmi to", "the maid to", "Sunita akka ku" from the front.
    const name = nameRegex(helper.name, 'i')?.source ?? '(?!)'
    const who = `(?:${name}|(?:the|my|our)?\\s*(?:${roleSrc(helper)}))`
    const text = u
      .replace(/^[\s,.;-]+|[\s,.;-]+$/g, '')
      .replace(new RegExp(`^(?:please\\s+)?(?:(?:tell|ask)\\s+)?${who}(?:'s)?(?:\\s+(?:akka|didi|anna|bhaiya|amma|ji)\\b)?(?:\\s+(?:ko|ku|kku|ge|kitta|se)\\b)?(?:\\s+(?:to|that)\\b)?[\\s,.:;-]*`, 'i'), '')
      .trim()
    if (text) actions.push({ type: 'note', dates: [], noteText: text })
    conf = Math.min(conf, c)
  }

  if (ADVANCE.test(u)) {
    if (num && num >= 50 && num <= 200000) actions.push({ type: 'advance', dates: [iso(today())], amount: num })
    else ask.push({ id: uid(), kind: 'amount', helperId: helper.id, text: `How much advance for ${helper.name}?`, dates: [iso(today())] })
  } else if (isLeave(u)) {
    if (NEG_LEAVE.test(u)) note(0.6)
    else {
      actions.push({ type: 'leave', dates: dateList, paid: NO_CUT.test(u) ? true : !UNPAID.test(u) })
      if (guessed) conf = Math.min(conf, 0.75)
    }
  } else if (helper.role === 'press' && ONLY.test(u)) {
    actions.push({ type: 'note', dates: [], noteKey: 'only_iron', item: onlyIronItem(u, helper) })
  } else if (helper.role === 'press' && num && (GIVEN.test(u) || /clothes|kapde|thuni|batte/i.test(u))) {
    actions.push({ type: 'count', dates: found.length ? dateList : [iso(today())], qty: num })
  } else if (EXTRA.test(u) && num) {
    actions.push({ type: 'extra', dates: dateList, qty: num, item: /roti|chapat/i.test(u) ? 'roti' : undefined })
    if (guessed) conf = Math.min(conf, 0.8)
  } else if (isPause(u, helper)) {
    actions.push({ type: 'pause', dates: dateList })
    if (guessed) conf = Math.min(conf, 0.75)
  } else if (isThanks(u, helper)) {
    actions.push({ type: 'note', dates: [], noteKey: 'thanks' })
  } else note(0.7)
  return { actions, conf, ask }
}

/** Everything said about one helper in one stretch: split into clauses when more than one thing is asked. */
function readSegment(seg: string, helper: Helper, m: Mention, ctx: Context): Outcome {
  const seps = separators(seg)
  const parts: string[] = []
  let at = 0
  for (const s of seps) {
    parts.push(seg.slice(at, s.start))
    at = s.end
  }
  parts.push(seg.slice(at))
  const units: string[] = []
  let lead = ''
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    const payWords = (NO_CUT.test(p) || UNPAID.test(p)) && !isLeave(p) && !ADVANCE.test(p)
    if (units.length && (payWords || !instructionIn(p))) units[units.length - 1] += ` ${p}`
    else if (instructionIn(p)) {
      units.push(`${lead} ${p}`.trim())
      lead = ''
    } else lead = `${lead} ${p}`.trim()
  }
  // One thing asked (or nothing we recognise): read the stretch as it was said.
  if (units.length <= 1) return readUnit(seg, helper, m, ctx, true)
  const out: Outcome = { actions: [], conf: 1, ask: [] }
  units.forEach((u, i) => {
    const r = readUnit(u, helper, m, ctx, i === 0)
    out.actions.push(...r.actions)
    out.ask.push(...r.ask)
    out.conf = Math.min(out.conf, r.conf)
  })
  // "We are away next week so take leave": the leave is for the days away, not a separate "tomorrow".
  const pause = out.actions.find((a) => a.type === 'pause')
  const leave = out.actions.find((a) => a.type === 'leave')
  if (pause && leave && AWAY.test(seg) && findDates(seg).length === 1 && pause.dates.length > 1 && leave.dates.length === 1 && !pause.dates.includes(leave.dates[0])) {
    leave.dates = [...pause.dates]
    out.actions = out.actions.filter((a) => a !== pause)
  }
  return out
}

/** Remove instructions the speaker took back in the same breath. */
function dropTakenBack(text: string) {
  let t = text
  for (let i = 0; i < 6; i++) {
    const m = TAKE_BACK.exec(t)
    if (!m) break
    const before = t.slice(0, m.index)
    const cut = Math.max(...[',', '.', '!', '?', ';', '।'].map((c) => before.lastIndexOf(c)))
    t = `${before.slice(0, cut < 0 ? 0 : cut + 1)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').replace(/^[\s,.;]+/, '').trim()
  }
  return t
}

export function parseOffline(transcript: string, helpers: Helper[]): ParseResult {
  const text = dropTakenBack(transcript.replace(/\s+/g, ' ').trim())
  const allDates = findDates(text)
  const seps = separators(text)
  const byHelper = new Map<string, { actions: Action[]; confidence: number }>()
  const clarifications: Clarification[] = []

  const sameSentence = (a: number, b: number) => sentenceStart(text, a) === sentenceStart(text, b)
  const boundsOf = (list: Mention[], i: number) => {
    const m = list[i]
    const sStart = sentenceStart(text, m.start)
    const sEnd = sentenceEnd(text, m.end)
    const prev = list[i - 1]
    const next = list[i + 1]
    const prevEnd = prev && prev.end > sStart ? prev.end : sStart
    const limit = next && next.start < sEnd ? next.start : sEnd
    const sepBefore = [...seps].reverse().find((s) => s.end <= m.start && s.start >= prevEnd)
    const sepAfter = seps.find((s) => s.start >= m.end && s.start < limit)
    return { sStart, sEnd, prevEnd, limit, next: next && next.start < sEnd ? next : undefined, back: sepBefore ? sepBefore.end : prevEnd, sepAfter }
  }

  // "Lakshmi, wash the clothes": "clothes" is part of Lakshmi's chore, not a message for the press-wala.
  const found = findMentions(text, helpers)
  const mentions = found.filter((m, i) => {
    if (m.how !== 'role') return true
    const b = boundsOf(found, i)
    const named = found.slice(0, i).some((p) => p.end > b.sStart && p.how !== 'role' && p.helperId !== m.helperId)
    return !named || instructionIn(text.slice(b.back, b.sepAfter ? b.sepAfter.start : b.limit))
  })

  // "Everyone, we are away next week": said to nobody by name, so it is for the whole household.
  let everyone = !mentions.length && EVERYONE.test(text)
    ? helpers.map((helper) => {
        const r = readSegment(text.replace(EVERYONE, ' ').trim(), helper, { helperId: helper.id, start: 0, end: 0, how: 'role' }, {})
        // People who deliver or are paid by the piece don't take "leave": for them it means "don't come".
        const actions = r.actions.filter((a) => a.type !== 'note' || a.noteKey === 'thanks').map((a): Action => (a.type === 'leave' && helper.pay.kind !== 'monthly' ? { type: 'pause', dates: a.dates } : a))
        return { helper, actions, conf: r.conf }
      }).filter((x) => x.actions.length)
    : []
  // "Everyone, Diwali bonus 1000 each": nothing we have wording for, so everyone gets it as a note.
  if (!mentions.length && !everyone.length && EVERYONE.test(text)) {
    const said = text.replace(EVERYONE, ' ').replace(/^[\s,.;:-]+/, '').trim()
    if (said.replace(/[^\p{L}]/gu, '').length > 2) everyone = helpers.map((helper) => ({ helper, actions: [{ type: 'note', dates: [], noteText: said } as Action], conf: 0.8 }))
  }
  for (const e of everyone) byHelper.set(e.helper.id, { actions: e.actions, confidence: Math.min(e.conf, 0.85) })

  // Sentences without any helper mention → ask "who is this for?"
  const sentences = everyone.length ? [] : text.split(/(?<=[.!?।])\s+/)
  let cursor = 0
  for (const s of sentences) {
    const start = text.indexOf(s, cursor)
    cursor = start + s.length
    const has = mentions.some((m) => m.start >= start && m.start < start + s.length)
    if (!has && s.replace(/[^\p{L}\p{M}]/gu, '').length > 12 && !/^(so|ok|okay|seri|haan|accha)\b/i.test(s)) {
      // Pure context sentences like "Friday to Sunday we're out of town" are fine.
      const isContext = findDates(s).length > 0 && !isLeave(s) && !ADVANCE.test(s) && !EXTRA.test(s)
      if (!isContext) {
        clarifications.push({ id: uid(), kind: 'who', text: `Who is this for? “${s.trim()}”`, segment: s.trim(), actions: [{ type: 'note', dates: [], noteText: s.trim() }] })
      }
    }
  }

  const results = mentions.map((m, i) => {
    const helper = helpers.find((h) => h.id === m.helperId)!
    const b = boundsOf(mentions, i)
    let start = m.start
    let end = b.limit
    if (m.how === 'role') {
      // "No milk tomorrow", "6 roti extra": the instruction or the number can sit before the item word.
      // Stay inside this clause, so "no milk and no paper" gives each its own "no".
      if (b.next && b.sepAfter) end = b.sepAfter.start
      const fwd = text.slice(m.start, end)
      if (!instructionIn(fwd) || (EXTRA.test(fwd) && !findNumber(countable(fwd)))) start = b.back
    } else {
      // Indian word order puts the instruction after the name ("Raju, iron only the uniform"),
      // and speech recognition often drops full stops. So read forward from the name first,
      // and only reach back to the words before it ("two days leave for Sunita") when nothing follows.
      const lead = text.slice(b.sStart, m.start)
      if (!instructionIn(text.slice(m.start, b.limit))) {
        start = b.prevEnd
        // ... but never across "but": that belongs to the person before.
        const contrast = [...text.slice(b.prevEnd, m.start).matchAll(CONTRAST)].pop()
        if (contrast) start = b.prevEnd + contrast.index! + contrast[0].length
      }
      // "Cancel Sunita's leave", "Don't let Sunita ...": a "no" that opens the sentence belongs to the name after it.
      else if (b.prevEnd === b.sStart && NEG.test(lead) && lead.trim().split(/\s+/).length <= 4) start = b.sStart
    }
    const seg = text.slice(start, end)
    const before = allDates.filter((d) => d.index < start)
    const after = allDates.filter((d) => d.index >= end && d.index < b.sEnd)
    // "On Friday for three days, stop milk": the length said right after the day goes with it.
    const last = before[before.length - 1]
    const durAfterDay = last ? DUR_AFTER_DAY.exec(text.slice(last.index + last.text.length, last.index + last.text.length + 30)) : null
    const ctx: Context = {
      before: last ? last.dates : undefined,
      after: after.length ? after[0].dates : undefined,
      durBefore: findDuration(text.slice(b.back, start)) ?? (durAfterDay ? findDuration(durAfterDay[0]) : undefined),
    }
    const r = readSegment(seg, helper, m, ctx)
    // "Sunita and Lakshmi both leave tomorrow": Sunita shares what is said to Lakshmi.
    const shares = Boolean(b.next) && CONNECT.test(text.slice(m.end, b.next!.start)) && !r.ask.length && r.actions.every((a) => a.type === 'note' && !a.noteKey)
    return { m, helper, seg, start, end, r, shares }
  })
  for (let i = results.length - 2; i >= 0; i--) {
    const cur = results[i]
    const next = results[i + 1]
    if (!cur.shares || !sameSentence(cur.m.start, next.m.start)) continue
    // Never share nothing, and job words ("milk and paper") share only a real instruction, not a note.
    if (!next.r.actions.length && !next.r.ask.length) continue
    if (cur.m.how === 'role' && !next.r.actions.some((a) => a.type !== 'note')) continue
    cur.r = {
      actions: next.r.actions.map((a) => ({ ...a, dates: [...a.dates] })),
      conf: Math.min(cur.m.how === 'fuzzy' ? 0.6 : 0.9, next.r.conf),
      ask: next.r.ask.map((q) => (q.kind === 'amount' ? { ...q, id: uid(), helperId: cur.helper.id, text: `How much advance for ${cur.helper.name}?` } : q)).filter((q) => q.kind === 'amount'),
    }
  }

  // "Resume milk and paper": no instruction we have wording for, so both hear the whole clause as a note.
  for (let i = 1; i < results.length; i++) {
    const cur = results[i]
    const prev = results[i - 1]
    if (cur.m.how !== 'role' || prev.m.how !== 'role' || cur.r.ask.length || prev.r.ask.length) continue
    if (!sameSentence(prev.m.start, cur.m.start) || !CONNECT.test(text.slice(prev.m.end, cur.m.start))) continue
    const notesOnly = (r: Outcome) => r.actions.every((a) => a.type === 'note' && !a.noteKey)
    if (!notesOnly(prev.r) || !notesOnly(cur.r)) continue
    const clause = text.slice(prev.start, cur.end).replace(/^[\s,.;-]+|[\s,.;-]+$/g, '')
    if (!clause) continue
    for (const x of [prev, cur]) x.r = { actions: [{ type: 'note', dates: [], noteText: clause }], conf: Math.min(x.r.conf, 0.7), ask: [] }
  }

  // "Stop milk and paper": the paper shares the "stop" said for the milk.
  for (let i = 1; i < results.length; i++) {
    const cur = results[i]
    const prev = results[i - 1]
    if (cur.m.how !== 'role' || cur.r.ask.length || !cur.r.actions.every((a) => a.type === 'note' && !a.noteKey)) continue
    if (!sameSentence(prev.m.start, cur.m.start) || !CONNECT.test(text.slice(prev.m.end, cur.m.start))) continue
    const pause = prev.r.actions.filter((a) => a.type === 'pause')
    if (!pause.length) continue
    const own = findDates(cur.seg)
    cur.r = { actions: pause.map((a) => ({ ...a, dates: own.length ? uniq(own.flatMap((d) => d.dates)) : [...a.dates] })), conf: Math.min(prev.r.conf, 0.88), ask: [] }
  }

  for (const { m, helper, seg, r } of results) {
    clarifications.push(...r.ask)
    if (r.actions.length) {
      const cur = byHelper.get(helper.id)
      if (cur) {
        cur.actions.push(...r.actions)
        cur.confidence = Math.min(cur.confidence, r.conf)
      } else byHelper.set(helper.id, { actions: [...r.actions], confidence: r.conf })
    }
    if (m.how === 'fuzzy' && (r.actions.length || r.ask.length)) {
      clarifications.push({ id: uid(), kind: 'who', text: `Did you mean ${helper.name}?`, guessId: helper.id, segment: seg.trim(), actions: [] })
    }
  }

  const drafts: Draft[] = [...byHelper.entries()].map(([helperId, v]) => {
    const h = helpers.find((x) => x.id === helperId)!
    const templ = v.actions.every(canTemplate)
    return {
      helperId,
      actions: v.actions,
      en: composeMessage(h, v.actions, 'en'),
      native: templ ? composeMessage(h, v.actions, h.lang) : '',
      confidence: v.confidence,
      translated: templ ? 'template' : 'none',
    }
  })

  return { drafts, clarifications }
}

function sentenceStart(text: string, pos: number) {
  const before = text.slice(0, pos)
  const i = Math.max(before.lastIndexOf('. '), before.lastIndexOf('? '), before.lastIndexOf('! '), before.lastIndexOf('। '))
  return i < 0 ? 0 : i + 2
}
function sentenceEnd(text: string, pos: number) {
  const rest = text.slice(pos)
  const m = rest.search(/[.?!।](\s|$)/)
  return m < 0 ? text.length : pos + m + 1
}

/* ---------------- Helper replies (offline) ---------------- */

const SHOP_ITEMS: [RegExp, string][] = [
  [/\bgas\b|cylinder|गैस|গ্যাস|ଗ୍ୟାସ|கேஸ்|గ్యాస్|সিলিন্ডার|ಗ್ಯಾಸ್/i, 'Gas cylinder'],
  [/\batta\b|आटा|আটা|ଅଟା|மாவு|పిండి/i, 'Atta'],
  [/\boil\b|tel\b|तेल|তেল|ତେଲ|எண்ணெய்|నూనె/i, 'Cooking oil'],
  [/\brice\b|chawal|चावल|চাল|ଚାଉଳ|அரிசி|బియ్యం/i, 'Rice'],
  [/\bsugar\b|cheeni|चीनी|চিনি|ଚିନି|சர்க்கரை|చక్కెర/i, 'Sugar'],
  [/\bdahi\b|curd|दही|দই|ଦହି|தயிர்|పెరుగు/i, 'Curd'],
  [/\bsoap\b|sabun|साबुन|সাবান|ସାବୁନ|சோப்பு|సబ్బు/i, 'Soap'],
  [/\bonions?\b|pyaz|प्याज|পেঁয়াজ|ପିଆଜ|வெங்காயம்|ఉల్లి/i, 'Onions'],
  [/\btomato(es)?\b|टमाटर|টমেটো|ଟମାଟୋ|தக்காளி|టమాటా/i, 'Tomatoes'],
  [/\bdish ?wash|vim\b|बर्तन साबुन/i, 'Dishwash liquid'],
]
const FINISHED = /போச்சு|khatam|khatm|\bover\b|finished|empty|shesh|theernthu|theernduchu|aayiduchu|ayipoyindi|खत्म|ख़त्म|শেষ|ଶେଷ|தீர்ந்து|முடிஞ்சு|అయిపోయింది|নেই|नहीं है|ନାହିଁ|ಮುಗಿದಿದೆ|ಮುಗಿತು|ಖಾಲಿ/i
const R_ADV = /advance|udhaar|udhar|एडवांस|उधार|অ্যাডভান্স|ধার|ଆଡଭାନ୍ସ|அட்வான்ஸ்|అడ్వాన్స్|ಅಡ್ವಾನ್ಸ್|ಮುಂಗಡ/i
const R_LEAVE = /\bleave\b|chutti|छुट्टी|नहीं आ|nahi aa|ছুটি|আসতে পারব না|ଛୁଟି|ଆସିପାରିବି ନାହିଁ|லீவு|வர முடியாது|సెలవు|రాలేను|ರಜೆ|ಬರಲು ಆಗಲ್ಲ|ಬರೋಕೆ ಆಗಲ್ಲ/i
const R_CLOTHES = /clothes|kapde|कपड़े|কাপড়|ଲୁଗା|துணி|బట్టలు|ಬಟ್ಟೆ/i
const R_RATE = /\brate\b|\bprice\b|रेट|दाम|দাম|ଦାମ|விலை|ధర|ಬೆಲೆ/i

export function replyChips(text: string, helper: Helper) {
  const chips: import('./types').Chip[] = []
  const found = findDates(text)
  // Money and counts: never a number that was a length of time, a date or a clock time.
  const num = findNumber(countable(text))
  if (FINISHED.test(text) || /lagbe|chahiye|vendum|kavali|चाहिए|লাগবে|ଦରକାର|வேணும்|కావాలి|ಬೇಕು/i.test(text)) {
    for (const [re, name] of SHOP_ITEMS) if (re.test(text)) chips.push({ id: uid(), kind: 'shopping', label: `Add ${name.toLowerCase()} to shopping list`, item: name })
  }
  if (R_ADV.test(text)) {
    chips.push(num && num >= 50 ? { id: uid(), kind: 'advance', label: `Approve ₹${num} advance`, amount: num } : { id: uid(), kind: 'advance', label: 'Advance requested - set amount', amount: 0 })
  }
  if (R_LEAVE.test(text.replace(LEAVE_VERB, ' '))) {
    const days = findDuration(text)
    const first = found.length ? [...new Set(found.flatMap((x) => x.dates))].sort() : [iso(addDays(today(), 1))]
    const dates = days ? expandDuration(first[0], days) : first
    chips.push({ id: uid(), kind: 'leave', label: `Approve leave (${dates.length} day${dates.length > 1 ? 's' : ''})`, dates })
  }
  if (R_CLOTHES.test(text) && num && helper.role === 'press') {
    chips.push({ id: uid(), kind: 'count', label: `Log ${num} clothes today`, qty: num, dates: [iso(today())] })
  }
  if (R_RATE.test(text) && num && helper.pay.kind !== 'monthly') {
    chips.push({ id: uid(), kind: 'rate', label: `Update rate to ₹${num}`, amount: num })
  }
  return chips
}
