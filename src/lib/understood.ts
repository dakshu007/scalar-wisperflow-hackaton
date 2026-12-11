/**
 * Sent, heard, understood. "Heard" only means the helper pressed play. When she replies,
 * her reply is held against the note she is answering:
 *   'yes'   - she acknowledged it ("okay", "ठीक है", 👍) and nothing in her reply disagrees;
 *   'check' - her reply names a different day, or sounds like a no. The employer is told to read it.
 * A reply about something else (a request, a question) says nothing about the note, so nothing is marked.
 * The quick rules run on the phone; only a reply they cannot place goes to Claude, when one is connected.
 */
import type { Message } from './types'
import { UI } from './i18n'
import { describeDates, findDates } from './dates'
import { askText, hasBrain } from './brain'
import { getState, setState } from './store'

/** `soft`: a guess from the days alone; Claude is asked first when it is connected. */
export interface Verdict { verdict: 'yes' | 'check'; why?: string; soft?: boolean }

const ACK_LATIN = /(?:^|[^a-z])(?:ok|okay|okey|yes|yeah|yep|sure|fine|understood|got it|will do|noted|alright|seri|sari|haan|haanji|theek|thik|tik|accha|achha|aamam|aama|avunu|houdu|aaytu|aayitu|aagali)(?![a-z])/i
const ACK_NATIVE = /👍|ঠিক আছে|আচ্ছা|হ্যাঁ|ठीक है|ठीक|अच्छा|हाँ|ଠିକ ଅଛି|ଠିକ୍ ଅଛି|ହଁ|ଆଚ୍ଛା|சரி|ஆமா|ஓகே|సరే|అవును|ಸರಿ|ಆಯ್ತು|ಹೌದು/
// சரி / ಸರಿ mean "okay", but சரியில்ல / ಸರಿಯಿಲ್ಲ mean "not right": taken out before the okay words are looked for.
const NOT_RIGHT = /சரி\s?யில்ல\S*|சரி\s?இல்ல\S*|ಸರಿ\s?ಯಿಲ್ಲ\S*|ಸರಿ\s?ಇಲ್ಲ\S*/g
/** Sounds that are an okay only when they are nearly the whole reply: "k", "ji", "done". Inside a sentence they are other words. */
const ACK_SHORT = new Set(['k', 'kk', 'ji', 'जी', 'sare', 'done', 'hmm', 'hm'])
const NO_LATIN = /(?:^|[^a-z])(?:no|not|can't|cannot|cant|won't|wont|unable|nahi|nahin|illa|illai|mudiyadhu|mudiyathu|mudiyala|ledu|kaadu|agalla|aagalla|parbo na|hobe na)(?![a-z])/i
// The Bengali "না" only as a word of its own: it is also the end of "রান্না" (cooking).
const NO_NATIVE = /नहीं|(?:^|[^ঀ-৿])না(?![ঀ-৿])|পারব না|ନାହିଁ|முடியாது|இல்ல|లేదు|కుదరదు|ಆಗಲ್ಲ|ಇಲ್ಲ/
const HARMLESS_NO = /no (?:problem|issue|worries|need to worry)|not a problem/gi

/** Pure: what a reply says about the note it answers. */
export function judgeReply(reply: Pick<Message, 'en' | 'native' | 'chips'>, note: Pick<Message, 'en' | 'actions'>): Verdict | null {
  const all = `${reply.en} ${reply.native}`
  const notRight = new RegExp(NOT_RIGHT.source).test(all)
  const raw = all.replace(NOT_RIGHT, ' ')
  const text = raw.replace(HARMLESS_NO, ' ')
  const words = raw.trim().split(/\s+/).filter(Boolean).map((w) => w.toLowerCase().replace(/[.,!।]+$/, ''))
  const ack = ACK_LATIN.test(raw) || ACK_NATIVE.test(raw) || Object.values(UI).some((u) => raw.includes(u.ok)) || (words.length <= 3 && words.some((w) => ACK_SHORT.has(w)))
  // A new request (advance, shopping, leave) is not an answer to the note.
  if (reply.chips?.length) return null
  const noteDates = [...new Set((note.actions ?? []).flatMap((a) => (a.type === 'advance' ? [] : a.dates)))]
  const said = [...new Set(findDates(reply.en).flatMap((d) => d.dates))]
  if (ack && noteDates.length && said.length && !said.some((d) => noteDates.includes(d))) {
    return { verdict: 'check', soft: true, why: `The reply talks about ${describeDates(said)}. Your note is about ${describeDates(noteDates)}. Read it once.` }
  }
  if (notRight || NO_LATIN.test(text) || NO_NATIVE.test(text)) {
    // "Okay, no milk tomorrow" repeats a note that itself says no. That is an okay, not a refusal.
    const noteSaysNo = NO_LATIN.test(note.en ?? '') || (note.actions ?? []).some((a) => a.type === 'pause')
    if (ack && noteSaysNo) return { verdict: 'yes', soft: true }
    return { verdict: 'check', why: 'The reply sounds like a no. Read it once.' }
  }
  if (ack) return { verdict: 'yes' }
  return null
}

/**
 * Pure: the note a reply answers. It is the newest thing the employer sent that helper in the last three days.
 * When that newest thing is a bill, the reply is about the bill, and no older note is judged by it.
 */
export function noteAnswered(messages: Message[], reply: Pick<Message, 'helperId' | 'createdAt'>): Message | undefined {
  const since = reply.createdAt - 3 * 86_400_000
  const last = messages
    .filter((m) => m.from === 'employer' && m.helperId === reply.helperId && m.createdAt <= reply.createdAt && m.createdAt >= since)
    .sort((a, b) => b.createdAt - a.createdAt)[0]
  return last && last.kind !== 'bill' ? last : undefined
}

const SYSTEM = `You check whether a domestic helper's reply shows that she understood a note from her employer.
Answer with JSON only: {"verdict":"yes"|"check"|"other","why":"one short plain English sentence for the employer"}
yes = she acknowledges the note, or repeats it correctly.
check = her reply contradicts the note (a different day, amount or task) or refuses it. Say what differs in "why".
other = her reply is about something else, is a question, or you cannot tell.`

/** For a guess: Claude's "other" clears it, no answer from Claude keeps the guess. */
async function askClaudeOrOther(reply: Message, note: Message): Promise<Verdict | null | undefined> {
  const guess = judgeReply(reply, note)
  const said = await askClaude(reply, note, true)
  return said === 'other' ? null : said ?? guess
}

async function askClaude(reply: Message, note: Message): Promise<Verdict | null>
async function askClaude(reply: Message, note: Message, tellOther: true): Promise<Verdict | 'other' | null>
async function askClaude(reply: Message, note: Message, tellOther?: boolean): Promise<Verdict | 'other' | null> {
  try {
    const raw = await askText(SYSTEM, `Note to her (English): ${note.en}\nNote as she heard it: ${note.native}\nHer reply (English): ${reply.en}\nHer reply (her words): ${reply.native}`, 12_000)
    const j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)) as { verdict?: unknown; why?: unknown }
    if (j.verdict === 'yes') return { verdict: 'yes' }
    if (j.verdict === 'other' && tellOther) return 'other'
    if (j.verdict === 'check') return { verdict: 'check', why: typeof j.why === 'string' ? j.why.slice(0, 160) : 'The reply does not match the note. Read it once.' }
  } catch { /* no verdict is a fine outcome */ }
  return null
}

/** Called for every reply that arrives. Never throws; marks the note and the reply when there is a verdict. */
export async function settleUnderstood(reply: Message) {
  try {
    const note = noteAnswered(getState().messages, reply)
    if (!note || note.understood === 'check') return
    let v = judgeReply(reply, note)
    // After an okay, only a clear no changes the mark: "ok" and then "sorry, I cannot do it".
    if (note.understood === 'yes') {
      if (!v || v.verdict !== 'check' || v.soft) return
    } else {
      const readable = reply.translated !== 'none' && reply.en.trim().length > 1
      if (v?.soft && readable && hasBrain()) v = (await askClaudeOrOther(reply, note)) ?? null
      else if (!v && !reply.chips?.length && readable && hasBrain()) v = await askClaude(reply, note)
    }
    if (!v) return
    const before = note.understood
    if (getState().messages.find((m) => m.id === note.id)?.understood !== before) return
    const mark = { understood: v.verdict, understoodWhy: v.why }
    setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === note.id || m.id === reply.id ? { ...m, ...mark } : m)) }))
  } catch { /* the tick is a nicety */ }
}
