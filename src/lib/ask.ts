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
 *   "What is happening at home today?"        -> today at home: who is off, tomorrow, replies, shopping, the month's bills
 *
 * Anything else that is clearly a question gets a short "here is what I can
 * answer" reply instead of becoming a note to someone.
 */
import type { Helper, State } from './types'
import { computeBill } from './ledger'
import { parseOffline } from './parser'
import { addDays, findDates, fromIso, iso, today } from './dates'
import { festivalAsked, festivalLine, festivalsSoon, festivalSentence } from './festivals'

export interface Answer { kind: 'bill' | 'day' | 'shopping' | 'heard' | 'said' | 'leave' | 'advance' | 'worked' | 'brief' | 'festival' | 'use' | 'help'; text: string }

const QUESTION_START = /^(?:how much|how many|how is|how's|what|what's|whats|who|who's|whose|which|when|did|has|have|is|are|does|do i|do we|show me|tell me|kitna|kitne|evvalavu|evlo|eshtu)\b/i
const POLITE_REQUEST = /^(?:can|could|will|would|please|pls|kindly)\b/i
const BILL = /\b(?:bill|bills|owe|owed|hisaab|hisab|kanakku|lekka|total|salary|payment|pay|due|give|kudu\w*|kodu\w*|kodabeku|kodbeku|dena|deni|dene)\b/i
const BILL_Q = /\b(?:how much|kitna|kitne|kitni|evvalavu|evlo|eshtu)\b/i
const DAY_Q = /\b(?:on leave|leave|off|coming|come|absent|holiday|paused|working|not coming|deliver(?:ing|s|y)?)\b/i
const SHOP = /\b(?:shopping|to buy|buy list|grocer(?:y|ies)|what(?:'s| is) (?:finished|over|empty))\b/i
const HEARD = /\b(?:hear|heard|listen(?:ed)?|play(?:ed)?|get|got|receive[d]?|see|seen)\b/i
const SAID = /\bwhat did i (?:last |just )?(?:tell|say|send|ask|write)\b|\b(?:last|previous) (?:message|note) (?:to|for)\b/i
const LEAVE_COUNT = /\bhow many\b.*\b(?:days?|leaves?|holidays?|offs?)\b|\b(?:leave|leaves|holidays?)\b.*\bhow many\b/i
const ADVANCE_Q = /\badvances?\b/i
const WORKED_Q = /\bhow many days\b.*\b(?:work(?:ed|s)?|came|come|attend(?:ed)?|deliver(?:ed)?)\b|\bkitne din\b.*\b(?:kaam|aayi|aaya|aai)\b|\bevlo naal\b.*\b(?:vandhaanga|vandhanga|velai)\b/i
// "What is happening at home today?", "Today at home", "Give me today's brief", "Indraikku veetla enna nadakkudhu?"
const BRIEF = /\b(?:(?:today'?s|morning|daily|my|quick) brief(?:ing)?|brief me|today at home|what(?:'s| is) (?:happening|going on|up|new)\b.*\b(?:today|home|house)|what (?:do|should) i (?:need to )?know|anything (?:i should|to) know|how is (?:the|my) (?:home|house)|veet+la enna (?:nadakk?u\w*|irukku)|ghar (?:me|mein) (?:aaj )?kya (?:ho raha|chal raha)|maneyalli enu (?:nadeyu\w*|aagu\w*))\b/i
// "Which festivals are coming?", "When is Pongal?", "Any festival this month?"
/** "How many notes have I sent?", "My use so far": the home's own numbers, for a trial week. */
const USE = /\b(?:(?:my|our) (?:use|usage|numbers|stats) so far|how (?:much|often|many times) (?:have|did) (?:i|we) used? unisay|how many (?:notes|messages) (?:have|did) (?:i|we) sen[dt]|(?:unisay|pilot|usage|trial) (?:numbers|stats|report)|how is unisay (?:doing|working))\b/i
const FESTIVAL_LIST = /\b(?:festivals?|pandigai|tyoh?aar?|habba|panduga|parab|utsav)\b/i
const FESTIVAL_Q = /\b(?:festivals?|pandigai|tyoh?aar?|habba|panduga|parab|utsav|pongal|sankranti|diwali|deepavali|durga puja|holi|ugadi|christmas|dussehra|rath yatra)\b/i
const EVERYONE_Q = /\b(?:everyone|everybody|all|anyone|anybody|my (?:last )?(?:message|note)s?)\b/i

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
  // "Are you coming tomorrow, Sunita?" asks a helper something: it is a message for her.
  const nameIn = helpers.some((h) => new RegExp(`\\b${h.name.replace(/[^\p{L}\s]/gu, '')}\\b`, 'iu').test(t))
  if (nameIn && /\b(?:you|your|aap|aapka|aapki|tum|tumhara|nee|neenga|ungal|unga|neevu|ninna|nimma)\b/i.test(t)) return false
  // "How many days was Lakshmi absent this month": a count is always asked of Unisay.
  // After a comma, an instruction or the number itself ("How many clothes Raju, I gave 20 today", "How many rotis, Sunita, make 10")
  // makes it a message; "How much money for 10 clothes" is still a question.
  if (/^(?:how many|how much)\b/i.test(t)) {
    const after = t.split(',').slice(1).join(',')
    if (after && (/\d/.test(after) || /\b(?:make|cook|bring|send|give|gave|buy|get|come|clean|wash|iron|add|keep|take)\b/i.test(after))) return false
    return true
  }
  // "What a day, no milk tomorrow" gives an instruction: never swallow it as a question.
  if (!/\?\s*$/.test(t) && parseOffline(t, helpers).drafts.some((d) => d.actions.some((a) => a.type !== 'note'))) return false
  if ((BILL.test(t) || ADVANCE_Q.test(t)) && BILL_Q.test(t)) return true
  // "Today at home" is for Unisay; "give the cook a brief about dinner" is for the cook.
  if (BRIEF.test(t) && !named(t, helpers).length) return true
  if (USE.test(t) && !named(t, helpers).length) return true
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

/** One day at home in a few words: "Sunita is on leave, no milk" or "everyone is coming as usual". */
export function dayLine(d: string, s: State): string {
  const off = s.helpers.map((h) => ({ h, st: statusOn(h, d, s) })).filter((x) => x.st !== 'coming')
  if (!off.length) return 'everyone is coming as usual'
  return list(off.map(({ h, st }) => (st !== 'paused' ? `${h.name} is on ${st}` : h.role === 'milkman' ? 'no milk' : h.role === 'paper' ? 'no newspaper' : `${h.name} is not coming`)))
}

/** Today at home: the day, tomorrow if it differs, replies that came in, notes still to send, shopping, the month's bills. */
export function homeBrief(s: State): string {
  const now = today()
  if (!s.helpers.length) return 'Nobody is added yet. Say who helps at home, like "Sunita is my cook, she speaks Bengali, salary 6000".'
  const t = iso(now)
  const tomorrow = iso(addDays(now, 1))
  const parts = [`Today: ${dayLine(t, s)}.`]
  const next = dayLine(tomorrow, s)
  if (next !== 'everyone is coming as usual') parts.push(`Tomorrow: ${next}.`)
  const name = (id: string) => s.helpers.find((h) => h.id === id)?.name
  const since = now.getTime() - 24 * 3600 * 1000
  const replied = [...new Set(s.messages.filter((m) => m.from === 'helper' && m.createdAt >= since).map((m) => name(m.helperId)).filter((x): x is string => Boolean(x)))]
  if (replied.length) parts.push(`${list(replied)} replied since yesterday.`)
  const waiting = [...new Set(s.messages.filter((m) => m.from === 'employer' && m.kind !== 'bill' && m.createdAt >= since && !m.heard && !m.wa).map((m) => name(m.helperId)).filter((x): x is string => Boolean(x)))]
  if (waiting.length) parts.push(`${waiting.length === 1 ? 'A note' : 'Notes'} for ${list(waiting)} ${waiting.length === 1 ? 'is' : 'are'} not on WhatsApp yet.`)
  const buy = s.shopping.filter((i) => !i.done).map((i) => i.name)
  if (buy.length) parts.push(`To buy: ${list(buy.slice(0, 5))}${buy.length > 5 ? ` and ${buy.length - 5} more` : ''}.`)
  const total = s.helpers.reduce((a, h) => a + computeBill(h, s.ledger, now.getFullYear(), now.getMonth(), true).total, 0)
  parts.push(`Month-end bills will be about ${rupees(total)}.`)
  // Festival sense: whose big day is coming, early enough to talk about leave.
  const fest = festivalLine(s, 35, now)
  if (fest) parts.push(fest)
  return parts.join(' ')
}

/** The 7 am notification, written ahead for the morning of `day`: that day, the next, the shopping, a festival in the coming week. */
export function morningBrief(s: State, day: Date): string {
  const parts = [`Today: ${dayLine(iso(day), s)}.`]
  const next = dayLine(iso(addDays(day, 1)), s)
  if (next !== 'everyone is coming as usual') parts.push(`Tomorrow: ${next}.`)
  const buy = s.shopping.filter((i) => !i.done).map((i) => i.name)
  if (buy.length) parts.push(`To buy: ${list(buy.slice(0, 5))}${buy.length > 5 ? ` and ${buy.length - 5} more` : ''}.`)
  const fest = festivalLine(s, 7, day)
  if (fest) parts.push(fest)
  return parts.join(' ')
}

export function answerQuestion(text: string, s: State): Answer | null {
  const helpers = s.helpers
  if (!isQuestion(text, helpers)) return null
  const who = named(text, helpers)
  const now = today()

  if (BRIEF.test(text) && !who.length) return { kind: 'brief', text: homeBrief(s) }
  // "How much did I pay Raju last month": only this month's book is kept, so say so instead of giving December.
  if (/\b(?:last|previous|past)\s+month\b|\bpichle\s+mahine\b|\bpona\s+maasam\b|\bkalena\s+tingalu\b/i.test(text) && BILL.test(text)) {
    return { kind: 'bill', text: `Unisay keeps the book for ${now.toLocaleString('en-IN', { month: 'long' })} only, so last month's amounts are not here. Ask "How much do I owe${who[0] ? ` ${who[0].name}` : ''} this month?"` }
  }
  if (USE.test(text) && !who.length) return { kind: 'use', text: useSoFar(s) }

  // "Which festivals are coming?" asks for the calendar. A festival word inside a bill, shopping or leave question does not.
  if (FESTIVAL_LIST.test(text) && !who.length && !/\b(?:owe|pay|paid|bills?|salary|list|buy|leave|hear|heard|listen(?:ed)?|milk|paper)\b/i.test(text)) {
    const soon = festivalsSoon(helpers, 120, now)
    return { kind: 'festival', text: soon.length ? soon.slice(0, 4).map(festivalSentence).join(' ') : 'No festival for this home in the next four months that I know of.' }
  }

  if (SHOP.test(text)) {
    const items = s.shopping.filter((i) => !i.done).map((i) => i.name)
    return { kind: 'shopping', text: items.length ? `On the shopping list: ${list(items)}.` : 'The shopping list is empty.' }
  }

  const at = (t: number) => {
    const d = new Date(t)
    const day = iso(d) === iso(now) ? '' : `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getDate()}, `
    return `${day}${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`
  }

  // "What did I tell Sunita yesterday?"
  if (SAID.test(text) && who.length) {
    return { kind: 'said', text: who.map((h) => {
      const m = s.messages.filter((x) => x.helperId === h.id && x.from === 'employer').pop()
      return m ? `Your last note to ${h.name} (${at(m.createdAt)}): "${m.en}"` : `You haven't sent ${h.name} anything yet.`
    }).join(' ') }
  }

  // "Who heard my last message?" / "Did everyone hear?": the last thing said, person by person.
  if (/^(?:who|did|has|have)\b/i.test(text.trim()) && HEARD.test(text) && !who.length && EVERYONE_Q.test(text) || /^who\b/i.test(text.trim()) && HEARD.test(text) && !who.length) {
    const sent = s.messages.filter((x) => x.from === 'employer' && x.batchId)
    if (!sent.length) return { kind: 'heard', text: "You haven't sent any notes yet." }
    const batch = sent.filter((x) => x.batchId === sent[sent.length - 1].batchId)
    const name = (id: string) => helpers.find((h) => h.id === id)?.name ?? 'someone'
    const heard = batch.filter((x) => x.heard).map((x) => name(x.helperId))
    const wa = batch.filter((x) => !x.heard && x.wa).map((x) => name(x.helperId))
    const waiting = batch.filter((x) => !x.heard && !x.wa).map((x) => name(x.helperId))
    const parts = [
      heard.length ? `${list(heard)} played it` : 'Nobody has played it in Unisay yet',
      wa.length ? `${list(wa)} got it on WhatsApp` : '',
      waiting.length ? `still waiting: ${list(waiting)}` : '',
    ].filter(Boolean)
    return { kind: 'heard', text: `Your last note (${at(batch[0].createdAt)}): ${parts.join('; ')}.` }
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

  // "How much advance did I give Lakshmi?"
  if (ADVANCE_Q.test(text) && (BILL_Q.test(text) || /\b(?:any|pending|outstanding|who|anyone|anybody|taken|liya|liye)\b/i.test(text))) {
    const ps = who.length ? who : helpers
    const month = MONTHS[now.getMonth()]
    const parts = ps.map((h) => ({ h, b: computeBill(h, s.ledger, now.getFullYear(), now.getMonth(), true) })).filter((x) => who.length || x.b.advance)
    if (!parts.length) return { kind: 'advance', text: `No advances in ${month}.` }
    return { kind: 'advance', text: `Advances in ${month}: ${list(parts.map(({ h, b }) => `${h.name} ${rupees(b.advance)}`))}.` }
  }

  // "How many days did Raju work this month?": counted from the calendar, up to today.
  if (WORKED_Q.test(text) && !/\b(?:leave|leaves|holiday|holidays|off|absent|chutti)\b/i.test(text)) {
    const ps = who.length ? who : helpers
    if (!ps.length) return { kind: 'worked', text: 'You have no one at home yet. Add people first.' }
    const month = MONTHS[now.getMonth()]
    const lines = ps.map((h) => {
      const b = computeBill(h, s.ledger, now.getFullYear(), now.getMonth(), false)
      const past = b.cells.filter((c) => c.status !== 'future')
      const at = past.filter((c) => c.status === 'present').length
      const off = past.length - at
      if (h.pay.kind === 'perItem') return `${h.name} is paid by the piece: ${b.work} ${h.pay.unit} in ${month} so far.`
      const verb = h.pay.kind === 'perUnit' ? 'delivered on' : 'worked'
      return `${h.name} ${verb} ${at} of the ${past.length} days in ${month} so far${off ? ` (${off} ${off === 1 ? 'day' : 'days'} off)` : ''}.`
    })
    return { kind: 'worked', text: lines.join(' ') }
  }

  // "How many days did Sunita take leave this month?"
  if (LEAVE_COUNT.test(text) && /\b(?:leave|leaves|holiday|holidays|off|absent|chutti)\b/i.test(text)) {
    const ps = who.length ? who : helpers
    const month = MONTHS[now.getMonth()]
    const lines = ps.map((h) => {
      const b = computeBill(h, s.ledger, now.getFullYear(), now.getMonth(), true)
      const days = h.pay.kind === 'monthly' ? b.leaveDays + b.unpaidLeave : b.pausedDays
      if (!days) return who.length ? `${h.name}: no days off in ${month}.` : ''
      const word = h.pay.kind === 'monthly' ? 'of leave' : 'paused'
      return `${h.name}: ${days} ${days === 1 ? 'day' : 'days'} ${word} in ${month}${b.unpaidLeave ? ` (${b.unpaidLeave} unpaid)` : ''}.`
    }).filter(Boolean)
    return { kind: 'leave', text: lines.length ? lines.join(' ') : `Nobody has taken leave in ${month}.` }
  }

  if (BILL.test(text)) {
    const ps = who.length ? who : helpers
    if (!ps.length) return { kind: 'bill', text: 'You have no one at home yet. Add people first.' }
    const bills = ps.map((h) => ({ h, b: computeBill(h, s.ledger, now.getFullYear(), now.getMonth(), true) }))
    const month = MONTHS[now.getMonth()]
    if (bills.length === 1) {
      const { h, b } = bills[0]
      const why = b.lines.length > 1 ? ` That is ${b.lines.map((l) => (l.amount < 0 ? `minus ${rupees(-l.amount)}${/^\d/.test(l.label) ? ' for' : ''} ${l.label.toLowerCase()}` : `${l.label.toLowerCase()} ${rupees(l.amount)}`)).join(', ')}.` : ''
      if (b.settled && !b.total) return { kind: 'bill', text: `${h.name} is fully paid for ${month}: ${rupees(b.settled + b.advance)} paid, nothing left to give.` }
      return { kind: 'bill', text: `${h.name}'s bill for ${month} is ${rupees(b.total)}${b.settled ? ` still to give` : ''}.${why}` }
    }
    const total = bills.reduce((a, x) => a + x.b.total, 0)
    return { kind: 'bill', text: `${month} bills: ${list(bills.map(({ h, b }) => b.settled && !b.total ? `${h.name} paid` : `${h.name} ${rupees(b.total)}`))}. Total ${rupees(total)}${bills.some((x) => x.b.settled) ? ' still to give' : ''}.` }
  }

  if (DAY_Q.test(text) && /^(?:who|is|are|does|do|which|any)\b/i.test(text.trim())) {
    const found = findDates(text)
    const ps = who.length ? who : helpers
    if (!ps.length) return { kind: 'day', text: 'You have no one at home yet.' }
    // "Is anyone on leave this week?": several days.
    const thisWeek = /\b(?:this week|is hafte|indha vaaram|ee vaara)\b/i.test(text)
    const days = found.length ? found[0].dates : thisWeek ? Array.from({ length: 7 }, (_, k) => iso(addDays(now, k))) : []
    if (days.length > 1) {
      const off = ps.map((h) => ({ h, d: days.filter((d) => statusOn(h, d, s) !== 'coming') })).filter((x) => x.d.length)
      const span = `${dayWord(days[0])} to ${dayWord(days[days.length - 1])}`
      if (!off.length) return { kind: 'day', text: `${span}: everyone is coming as usual.` }
      return { kind: 'day', text: `${span}: ${list(off.map(({ h, d }) => `${h.name} is off on ${list(d.map((x) => dayWord(x)))}`))}. Everyone else comes as usual.` }
    }
    const d = found.length ? found[0].dates[0] : iso(now)
    const day = dayWord(d)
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

  // Asked last, so "the shopping list for Pongal" and "what do I owe before Christmas" are answered as what they are.
  if (FESTIVAL_Q.test(text) && !who.length) {
    const one = festivalAsked(text, helpers, now)
    if (one) return { kind: 'festival', text: one }
    const soon = festivalsSoon(helpers, 120, now)
    return { kind: 'festival', text: soon.length ? soon.slice(0, 4).map(festivalSentence).join(' ') : 'No festival for this home in the next four months that I know of.' }
  }

  return { kind: 'help', text: 'I can answer questions about bills, who is on leave, the shopping list, and who heard your notes. To send a message, start with a name, like "Sunita, make 6 extra rotis tomorrow".' }
}

const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * The home's own numbers: what was really sent, heard and answered. For a trial week ("a pilot"),
 * so what is said about use comes from the records and not from memory. The sample home's ready-made
 * messages and the month-end bills are not counted.
 */
export function useSoFar(s: State): string {
  const notes = s.messages.filter((m) => m.from === 'employer' && m.kind !== 'bill' && m.translated !== 'preset').sort((a, b) => a.createdAt - b.createdAt)
  if (!notes.length) return 'Nothing sent yet. Say a note, like "Sunita, make 6 extra rotis tomorrow", and ask me again.'
  const first = new Date(notes[0].createdAt)
  const days = new Set(notes.map((m) => iso(new Date(m.createdAt)))).size
  const people = new Set(notes.map((m) => m.helperId)).size
  const langs = new Set(notes.map((m) => m.nativeLang)).size
  const heard = notes.filter((m) => m.heard).length
  const wa = notes.filter((m) => m.wa).length
  const replies = s.messages.filter((m) => m.from === 'helper' && m.translated !== 'preset' && m.createdAt >= notes[0].createdAt).length
  const understood = notes.filter((m) => m.understood === 'yes').length
  const parts = [
    `Since ${DAY3[first.getDay()]} ${first.getDate()} ${MON3[first.getMonth()]}, on ${count(days, 'day')}: ${count(notes.length, 'note')} to ${count(people, 'person', 'people')} in ${count(langs, 'language')}.`,
    `${heard} ${heard === 1 ? 'was' : 'were'} played by the person it was for, ${wa} went out on WhatsApp.`,
    `${count(replies, 'reply', 'replies')} came back${understood ? `, and ${count(understood, 'note')} ${understood === 1 ? 'was' : 'were'} marked understood` : ''}.`,
    `The ledger holds ${count(s.ledger.length, 'entry', 'entries')}.`,
  ]
  return parts.join(' ')
}
