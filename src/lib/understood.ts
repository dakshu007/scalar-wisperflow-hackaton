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

const ACK_LATIN = /(?:^|[^a-z])(?:ok|okay|okey|k|yes|yeah|yep|done|sure|fine|understood|got it|will do|noted|alright|seri|sari|sare|haan|haanji|theek|thik|tik|accha|achha|aamam|aama|avunu|houdu|aaytu|aayitu|aagali)(?![a-z])/i
const ACK_NATIVE = /👍|ঠিক আছে|আচ্ছা|হ্যাঁ|ठीक है|ठीक|अच्छा|हाँ|जी|ଠିକ ଅଛି|ଠିକ୍ ଅଛି|ହଁ|ଆଚ୍ଛା|சரி|ஆமா|ஓகே|సరే|అవును|ಸರಿ|ಆಯ್ತು|ಹೌದು/
const NO_LATIN = /(?:^|[^a-z])(?:no|not|can't|cannot|cant|won't|wont|unable|nahi|nahin|illa|illai|mudiyadhu|mudiyathu|mudiyala|ledu|kaadu|agalla|aagalla|parbo na|hobe na)(?![a-z])/i
const NO_NATIVE = /नहीं|না\b|পারব না|ନାହିଁ|முடியாது|இல்ல|లేదు|కుదరదు|ಆಗಲ್ಲ|ಇಲ್ಲ/
const HARMLESS_NO = /no (?:problem|issue|worries|need to worry)/gi

/** Pure: what a reply says about the note it answers. */
export function judgeReply(reply: Pick<Message, 'en' | 'native' | 'chips'>, note: Pick<Message, 'en' | 'actions'>): Verdict | null {
  const text = `${reply.en} ${reply.native}`.replace(HARMLESS_NO, ' ')
  const ack = ACK_LATIN.test(text) || ACK_NATIVE.test(text) || Object.values(UI).some((u) => text.includes(u.ok))
  // A new request (advance, shopping, leave) is not an answer to the note.
  const asks = Boolean(reply.chips?.length)
  const noteDates = [...new Set((note.actions ?? []).flatMap((a) => (a.type === 'advance' ? [] : a.dates)))]
  const said = [...new Set(findDates(reply.en).flatMap((d) => d.dates))]
  if (ack && noteDates.length && said.length && !said.some((d) => noteDates.includes(d))) {
    return { verdict: 'check', soft: true, why: `The reply talks about ${describeDates(said)}. Your note is about ${describeDates(noteDates)}. Read it once.` }
  }
  if (!asks && (NO_LATIN.test(text) || NO_NATIVE.test(text))) return { verdict: 'check', why: 'The reply sounds like a no. Read it once.' }
  if (ack && !asks) return { verdict: 'yes' }
  return null
}

/** The note a reply answers: the newest instruction to that helper in the last three days that has no verdict yet. */
function noteFor(reply: Message): Message | undefined {
  const since = reply.createdAt - 3 * 86_400_000
  return getState().messages
    .filter((m) => m.from === 'employer' && m.helperId === reply.helperId && m.kind !== 'bill' && m.createdAt <= reply.createdAt && m.createdAt >= since)
    .sort((a, b) => b.createdAt - a.createdAt)[0]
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
    const note = noteFor(reply)
    if (!note || note.understood) return
    let v = judgeReply(reply, note)
    const readable = reply.translated !== 'none' && reply.en.trim().length > 1
    if (v?.soft && readable && hasBrain()) v = (await askClaudeOrOther(reply, note)) ?? null
    else if (!v && !reply.chips?.length && readable && hasBrain()) v = await askClaude(reply, note)
    if (!v) return
    if (getState().messages.find((m) => m.id === note.id)?.understood) return
    const mark = { understood: v.verdict, understoodWhy: v.why }
    setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === note.id || m.id === reply.id ? { ...m, ...mark } : m)) }))
  } catch { /* the tick is a nicety */ }
}
