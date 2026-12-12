/**
 * Add people by speaking: "Sunita is my cook, she speaks Bengali, salary 6000.
 * Ramesh is the milkman, Hindi, two packets a day at 30 rupees."
 *
 * The offline reader below handles everyday English and Hinglish phrasing with no
 * key; the connected AI handles anything freer. Nothing is added until the person
 * is checked on screen, and a language is never guessed.
 */
import type { CustomJob, Helper, Lang, PayRule, Role } from './types'
import { JOB_NOUNS, cleanJob, guessEmoji, jobFromWord } from './jobs'
import { findNumber } from './numbers'
import { askJSON, hasBrain } from './brain'

export interface NewPerson {
  name: string
  role: Role
  /** null when the language was not said: the review asks for it. */
  lang: Lang | null
  pay: PayRule
  /** true when the pay was said, false when it is the usual default for the job. */
  paySaid: boolean
  phone?: string
  /** A job outside the built-in ones ("gardener"), with its emoji. `role` is then 'other'. */
  job?: CustomJob
}

export function defaultPay(role: Role): PayRule {
  if (role === 'milkman') return { kind: 'perUnit', unitPrice: 30, defaultQty: 2, unit: 'packets' }
  if (role === 'paper') return { kind: 'perUnit', unitPrice: 8, defaultQty: 1, unit: 'papers' }
  if (role === 'press') return { kind: 'perItem', rate: 10, unit: 'clothes' }
  return { kind: 'monthly', amount: 5000 }
}

const ROLE_PHRASES: [RegExp, Role][] = [
  [/\b(cook|cooks|cooking|chef|rasoiya|samayal(?:\s*kaari)?|aduge(?:yavalu|yavaru)?)\b/i, 'cook'],
  [/\b(maid|house ?help|house ?keep(?:er|ing)|cleaner|cleaning lady|cleaning|bai|kaamwali|kaam ?wali|kelasadavalu|velaikaari)\b/i, 'maid'],
  [/\b(milk ?man|milk ?wala|doodh ?wala|milk|doodh|paal(?:\s*kaaran)?|haalu)\b/i, 'milkman'],
  [/\b(news ?paper(?: boy| man| vendor| wala)?|paper ?(?:boy|man|wala|vendor)|paper|akhbar ?wala)\b/i, 'paper'],
  [/\b(press ?-?wala|press(?: guy| man)?|iron(?:ing)?(?: man| guy| wala)?|istri ?wala|dhobi|laundry(?: man| guy)?)\b/i, 'press'],
  [/\b(driver|chauffeur)\b/i, 'driver'],
  [new RegExp(`\\b(${JOB_NOUNS})\\b`, 'i'), 'other'],
]
const ROLE_ANY = new RegExp(ROLE_PHRASES.map(([r]) => r.source).join('|'), 'i')

const LANG_WORDS: [RegExp, Lang][] = [
  [/\b(hindi)\b|हिन्दी|हिंदी/i, 'hi'],
  [/\b(bengali|bangla)\b|বাংলা/i, 'bn'],
  [/\b(odia|oriya)\b|ଓଡ଼ିଆ/i, 'or'],
  [/\b(tamil|thamizh|tamizh)\b|தமிழ்/i, 'ta'],
  [/\b(telugu)\b|తెలుగు/i, 'te'],
  [/\b(kannada)\b|ಕನ್ನಡ/i, 'kn'],
  [/\b(english)\b/i, 'en'],
]

// Words that can sit where a name sits but are not names.
const NOT_NAME = new Set([
  'add', 'new', 'my', 'our', 'the', 'a', 'an', 'is', 'as', 'and', 'also', 'she', 'he', 'they', 'her', 'his', 'their', 'who', 'name', 'named', 'called',
  'person', 'people', 'please', 'one', 'more', 'another', 'for', 'to', 'of', 'in', 'at', 'with', 'this', 'that', 'here', 'there', 'home', 'house',
  'speaks', 'speak', 'speaking', 'hears', 'understands', 'knows', 'salary', 'pay', 'paid', 'monthly', 'month', 'rupees', 'rs', 'per', 'each', 'daily', 'day',
  'comes', 'come', 'coming', 'going', 'gone', 'late', 'early', 'back', 'today', 'tomorrow', 'brings', 'delivers', 'gives', 'does', 'will', 'we', 'i', 'have', 'has', 'got', 'number', 'phone', 'whatsapp', 'mera', 'meri', 'hamara', 'hamari', 'en', 'enga', 'namma', 'nanna',
  'hindi', 'bengali', 'bangla', 'odia', 'oriya', 'tamil', 'telugu', 'kannada', 'english', 'language',
  'akka', 'didi', 'anna', 'bhaiya', 'amma', 'aunty', 'uncle', 'ji', 'sir', 'madam', 'bhai', 'chechi', 'chetta',
  'then', 'so', 'now', 'today', 'tomorrow', 'every', 'only', 'just', 'two', 'three', 'four', 'five', 'six', 'ten', 'no', 'not', 'yes', 'ok', 'okay', 'hello', 'hi', 'hey', 'tell', 'ask', 'give', 'make', 'send',
  'you', 'me', 'us', 'it', 'on', 'from', 'by', 'but', 'or', 'if', 'when', 'what', 'how', 'boy', 'man', 'lady', 'guy', 'wala', 'time', 'morning', 'evening', 'extra', 'leave', 'advance',
  // Family, not staff: "My mother will cook today".
  'mother', 'mom', 'mummy', 'mum', 'maa', 'father', 'dad', 'daddy', 'papa', 'appa', 'son', 'daughter', 'wife', 'husband', 'brother', 'sister', 'grandma', 'grandpa', 'granny', 'paati', 'thatha', 'nani', 'nana', 'dadi', 'dada', 'baby', 'kids', 'children', 'beta', 'beti', 'mamiyar', 'saas', 'family', 'guest', 'guests', 'friend', 'neighbour', 'neighbor',
])
const HONORIFIC = /^(akka|didi|anna|bhaiya|amma|aunty|uncle|ji|bhai|chechi|chetta)$/i

const isRoleWord = (w: string) => new RegExp(`^(?:${ROLE_ANY.source})$`, 'i').test(w)
const nameOk = (w?: string) => Boolean(w) && /^[A-Za-z][A-Za-z'.-]{1,24}$/.test(w!) && !NOT_NAME.has(w!.toLowerCase()) && !isRoleWord(w!)
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()

/** Does this sentence introduce someone ("X is my cook", "add a driver named Y") rather than instruct them? */
export function looksLikeAddPeople(text: string, helpers: Helper[]): boolean {
  if (!helpers.length) return true
  const t = text.toLowerCase()
  // "Add a person", "add one more helper" - but not "6 people coming for dinner".
  if (/\badd\s+(?:a|an|one|another|some|more|new|one more)?\s*(?:new\s+)?(?:person|people|helpers?|member|someone)\b/.test(t)) return true
  // A sentence that names someone already at home is an instruction for them, whatever else it says.
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (helpers.some((h) => h.name.trim() && new RegExp(`(?<![a-z])${esc(h.name.trim().toLowerCase().split(/\s+/)[0])}(?![a-z])`).test(t))) return false
  // Otherwise it must really introduce a person by name: "Kamala is our new maid", "add a driver named Arjun".
  // "Add 2 extra milk packets" or "add paper on Sunday" names nobody, so it stays an instruction.
  return parsePeopleOffline(text, true).length > 0
}

interface Anchor { index: number; name: string; role: Role; job?: CustomJob }

function roleOf(text: string): Role | null {
  let best: { i: number; role: Role } | null = null
  for (const [re, role] of ROLE_PHRASES) {
    const m = text.match(re)
    if (m && (best === null || m.index! < best.i)) best = { i: m.index!, role }
  }
  return best?.role ?? null
}

// A language or a pay said: the sentence is about someone being added, not about the day.
const ADDING = /\b(?:speaks?|speaker|hindi|tamil|telugu|kannada|bengali|odia|english|malayalam|marathi|salary|\d{4,})\b/i

function findAnchors(text: string, strictOnly = false): Anchor[] {
  const R = ROLE_ANY.source
  const N = `([A-Za-z][A-Za-z'.-]+)`
  const H = `(?:\\s+(?:akka|didi|anna|bhaiya|amma|aunty|ji))?`
  const out: Anchor[] = []
  const claimed: [number, number][] = []
  // Typed in all lower case? Then capital letters can't tell us which word is a name.
  const noCaps = !/[A-Z]/.test(text)
  // [pattern, how to read (name, role phrase) from a match, strict]. Loose patterns only trust capitalised names.
  const patterns: [RegExp, (m: RegExpMatchArray) => [string | undefined, string], boolean][] = [
    // "Sunita is my cook", "Sunita akka is our new cook", "add Kamala as maid"
    [new RegExp(`\\b${N}${H}\\s+(?:is|as)\\s+(?:my|our|the|a|an)?\\s*(?:new\\s+)?(${R})`, 'gi'), (m) => [m[1], m[2]], true],
    // "Ramesh brings the milk"
    [new RegExp(`\\b${N}${H}\\s+(?:brings|delivers|gives|does|comes for|will bring|will deliver|will do|will be our|will be the)\\s+(?:the|our|my)?\\s*(${R})`, 'gi'), (m) => [m[1], m[2]], true],
    // "my cook is Sunita", "our driver's name is Raju", "the maid is called Kamala"
    [new RegExp(`\\b(?:my|our|the)\\s+(?:new\\s+)?(${R})(?:'s)?(?:\\s+name)?\\s+is(?:\\s+called|\\s+named)?\\s+${N}`, 'gi'), (m) => [m[m.length - 1], m[1]], true],
    // "Suresh, our new driver, speaks Kannada": only with "new", a language or a pay, so "Ravi, the watchman, will collect the milk"
    // and "Rahul, our driver's son" add no one.
    [new RegExp(`\\b${N}${H}\\s*,\\s*(?:my|our|the|a|an)\\s+${ADDING.test(text) ? '(?:new\\s+)?' : 'new\\s+'}(${R})\\b(?!['’]s)`, 'gi'), (m) => [m[1], m[2]], true],
    // "Our gardener Murugan, Tamil, 1500": with a language or a pay said, so "our cook Sunita is late" adds no one.
    ...(ADDING.test(text) ? [[new RegExp(`\\b(?:my|our)\\s+(?:new\\s+)?(${R})\\s+${N}\\s*,`, 'gi'), (m: RegExpMatchArray) => [m[m.length - 1], m[1]], true] as [RegExp, (m: RegExpMatchArray) => [string | undefined, string], boolean]] : []),
    // "add a cook named Sunita", "add driver Raju"
    [new RegExp(`\\b(?:add|new)\\s+(?:a|an|my|our|one)?\\s*(?:new\\s+)?(${R})\\s+(?:named|called|name is|name)?\\s*${N}`, 'gi'), (m) => [m[m.length - 1], m[1]], true],
    // "We hired a nanny named Priya"
    [new RegExp(`\\b(?:hired|got|have|found|appointed|kept)\\s+(?:a|an|one|our)?\\s*(?:new\\s+)?(${R})\\s+(?:named|called)\\s+${N}`, 'gi'), (m) => [m[m.length - 1], m[1]], true],
    // "Add Anil, newspaper boy, Hindi"
    [new RegExp(`\\badd\\s+${N}${H}\\s*,\\s*(?:as\\s+)?(?:a|an|our|my|the)?\\s*(?:new\\s+)?(${R})`, 'gi'), (m) => [m[1], m[2]], true],
    // "mera driver Mohan hai", "namma cook Meena irukkanga"
    [new RegExp(`\\b(?:(?:mera|meri|hamara|hamari|namma|enga|nanna|nam)\\s+(?:naya\\s+|nayi\\s+|new\\s+|pudhu\\s+|hosa\\s+)?|(?:naya|nayi|pudhu|hosa)\\s+)(${R})\\s+${N}\\s+(?:hai|irukk?\\w*|idhane|idaare)\\b`, 'gi'), (m) => [m[m.length - 1], m[1]], true],
    // "Joseph will drive our car, Malayalam speaker, 18000": only with a language or a pay said, so "Mom will cook today" is not a new person.
    ...(ADDING.test(text)
      ? [[new RegExp(`\\b${N}${H}\\s+will\\s+(drive|cook|clean)\\b`, 'gi'), (m: RegExpMatchArray) => [m[1], ({ drive: 'driver', cook: 'cook', clean: 'maid' } as Record<string, string>)[m[2].toLowerCase()]], true] as [RegExp, (m: RegExpMatchArray) => [string | undefined, string], boolean]]
      : []),
    // Short forms: "cook Sunita", "Sunita cook"
    [new RegExp(`\\b(${R})\\s+${N}`, 'gi'), (m) => [m[m.length - 1], m[1]], false],
    [new RegExp(`\\b${N}${H}\\s*,?\\s+(${R})`, 'gi'), (m) => [m[1], m[2]], false],
  ]
  for (const [re, pick, strict] of patterns) {
    if (strictOnly && !strict) continue
    for (const m of text.matchAll(re)) {
      const start = m.index!
      const end = start + m[0].length
      // A looser pattern must not re-read words a stricter one already used.
      if (claimed.some(([s, e]) => start < e && end > s)) continue
      const [name, rolePhrase] = pick(m)
      const role = roleOf(rolePhrase)
      if (!name || !role || !nameOk(name) || HONORIFIC.test(name)) continue
      if (!strict && !noCaps && !/^[A-Z]/.test(name)) continue
      if (out.some((a) => a.name.toLowerCase() === name.toLowerCase())) continue
      out.push({ index: start, name: cap(name), role, ...(role === 'other' ? { job: jobFromWord(rolePhrase.match(ROLE_PHRASES[ROLE_PHRASES.length - 1][0])?.[0] ?? '') } : {}) })
      claimed.push([start, end])
    }
  }
  return out.sort((a, b) => a.index - b.index)
}

const PHONE = /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/

function payFrom(clause: string, role: Role): { pay: PayRule; said: boolean } {
  const base = defaultPay(role)
  const t = clause.toLowerCase()
  if (base.kind === 'perUnit') {
    const qty = t.match(/\b(\d+|one|two|three|four|five|ek|do|teen|oru|rendu|ondu|eradu)\s*(packets?|litres?|liters?|papers?|bottles?)\b/)
    const price = t.match(/(?:₹|rs\.?\s*|rupees?\s*)(\d+)|(\d+)\s*(?:rupees?|rs\.?|bucks)?\s*(?:each|per|a packet|a litre|a paper)/)
    const q = qty ? findNumber(qty[1]) : undefined
    const p = price ? Number(price[1] ?? price[2]) : undefined
    const unit = qty ? (qty[2].replace(/s$/, '') === 'liter' ? 'litres' : `${qty[2].replace(/s$/, '')}s`) : base.unit
    return { pay: { kind: 'perUnit', unitPrice: p && p < 1000 ? p : base.unitPrice, defaultQty: q && q <= 20 ? q : base.defaultQty, unit }, said: Boolean(q || p) }
  }
  if (base.kind === 'perItem') {
    const price = t.match(/(?:₹|rs\.?\s*|rupees?\s*)(\d+)|(\d+)\s*(?:rupees?|rs\.?)?\s*(?:each|per|a piece|a cloth)/)
    const p = price ? Number(price[1] ?? price[2]) : undefined
    return { pay: { kind: 'perItem', rate: p && p <= 500 ? p : base.rate, unit: base.unit }, said: Boolean(p) }
  }
  const n = findNumber(t.replace(/\b\d{1,2}\s*(?:days?|hours?|hrs?|am|pm|times?)\b/g, ' '))
  return n && n >= 500 && n <= 200000 ? { pay: { kind: 'monthly', amount: n }, said: true } : { pay: base, said: false }
}

export function parsePeopleOffline(transcript: string, strictOnly = false): NewPerson[] {
  const text = transcript.replace(/\s+/g, ' ').trim()
  const anchors = findAnchors(text, strictOnly)
  const people = anchors.map((a, i): NewPerson => {
    let clause = text.slice(a.index, i + 1 < anchors.length ? anchors[i + 1].index : text.length)
    const phone = clause.match(PHONE)?.[0]
    if (phone) clause = clause.replace(phone, ' ')
    const lang = LANG_WORDS.find(([re]) => re.test(clause))?.[1] ?? null
    const { pay, said } = payFrom(clause, a.role)
    return { name: a.name, role: a.role, lang, pay, paySaid: said, ...(phone ? { phone: phone.replace(/\D/g, '').slice(-10) } : {}), ...(a.job ? { job: a.job } : {}) }
  })
  // "Sunita is my cook and Kamala is my maid, both speak Hindi, 6000 each": what is said for all goes to all.
  if (people.length > 1 && /\b(both|all|each|everyone|every one|ellarum|dono|sab)\b/i.test(text)) {
    const langs = [...new Set(people.map((p) => p.lang).filter(Boolean))]
    if (langs.length === 1) for (const p of people) p.lang ??= langs[0]
    const paid = people.filter((p) => p.paySaid && p.pay.kind === 'monthly')
    if (paid.length === 1 && /\beach\b/i.test(text)) for (const p of people) if (!p.paySaid && p.pay.kind === 'monthly') { p.pay = { ...paid[0].pay }; p.paySaid = true }
  }
  return people
}

/* ---------------- With the connected AI ---------------- */

const SYSTEM = `You set up a household in Unisay, a voice app Indian families use to instruct their daily helpers.
The employer names the people who help at home, casually, often mixing English with Tamil, Hindi or Kannada. Speech recognition may mishear words.
Return one entry per helper mentioned.
- role: one of cook, maid, milkman, paper (newspaper), press (ironing), driver, other.
- job: only when role is other, the job in one or two English words ("Gardener", "Watchman", "Nanny", "Tutor"); otherwise null.
- lang: the language that helper understands, as a code: en, hi (Hindi), bn (Bengali), or (Odia), ta (Tamil), te (Telugu), kn (Kannada). Use null if it was not said. Never guess a language from a name.
- pay: {"kind":"monthly","amount":number} for a salary; {"kind":"perUnit","unitPrice":number,"defaultQty":number,"unit":"packets"|"papers"|"litres"} for milk or newspaper; {"kind":"perItem","rate":number,"unit":"clothes"} for ironing. Use null if no money or quantity was said. Never invent an amount.
- phone: the helper's mobile number as digits, or null.
- name: the helper's first name in Latin letters, capitalised, without honorifics like akka, didi, anna, bhaiya.`

interface AIPerson { name?: string; role?: string; job?: string | null; lang?: string | null; pay?: PayRule | null; phone?: string | null }
const ROLES: Role[] = ['cook', 'maid', 'milkman', 'paper', 'press', 'driver', 'other']
const LANGS: Lang[] = ['en', 'hi', 'bn', 'or', 'ta', 'te', 'kn']

function cleanPay(p: PayRule | null | undefined, role: Role): { pay: PayRule; said: boolean } {
  const base = defaultPay(role)
  if (!p || p.kind !== base.kind) return { pay: base, said: false }
  if (p.kind === 'monthly') return p.amount > 0 ? { pay: { kind: 'monthly', amount: Math.round(p.amount) }, said: true } : { pay: base, said: false }
  if (p.kind === 'perUnit' && base.kind === 'perUnit') return { pay: { kind: 'perUnit', unitPrice: p.unitPrice > 0 ? p.unitPrice : base.unitPrice, defaultQty: p.defaultQty > 0 ? p.defaultQty : base.defaultQty, unit: p.unit || base.unit }, said: true }
  if (p.kind === 'perItem' && base.kind === 'perItem') return { pay: { kind: 'perItem', rate: p.rate > 0 ? p.rate : base.rate, unit: p.unit || base.unit }, said: true }
  return { pay: base, said: false }
}

export async function parsePeopleWithAI(transcript: string): Promise<NewPerson[]> {
  const out = await askJSON<{ people?: AIPerson[] }>(
    SYSTEM,
    `Employer said (raw speech transcript): """${transcript}"""\n\nJSON shape: {"people":[{"name":string,"role":string,"job":string|null,"lang":string|null,"pay":object|null,"phone":string|null}]}`,
  )
  return (out.people ?? [])
    .filter((p) => typeof p.name === 'string' && p.name.trim())
    .map((p) => {
      const role = ROLES.includes(p.role as Role) ? (p.role as Role) : 'other'
      const { pay, said } = cleanPay(p.pay, role)
      const digits = (p.phone ?? '').replace(/\D/g, '')
      return {
        name: p.name!.trim().slice(0, 30),
        role,
        lang: LANGS.includes(p.lang as Lang) ? (p.lang as Lang) : null,
        pay,
        paySaid: said,
        ...(digits.length >= 10 ? { phone: digits.slice(-10) } : {}),
        ...(role === 'other' && typeof p.job === 'string' && p.job.trim() && !/^(helper|other)$/i.test(p.job.trim()) ? { job: jobFromWord(p.job) ?? cleanJob(p.job, guessEmoji(p.job)) } : {}),
      }
    })
}

/** Who was named: the AI when connected, this phone otherwise or when the AI does not answer. */
export async function understandPeople(transcript: string): Promise<{ people: NewPerson[]; by: 'ai' | 'phone' | 'fallback' }> {
  if (hasBrain()) {
    try {
      const people = await parsePeopleWithAI(transcript)
      if (people.length) return { people, by: 'ai' }
    } catch (e) {
      console.warn(e)
      return { people: parsePeopleOffline(transcript), by: 'fallback' }
    }
  }
  return { people: parsePeopleOffline(transcript), by: 'phone' }
}
