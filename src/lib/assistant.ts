/**
 * Unisay AI (the Ask tab): a chat with the AI that knows this home.
 *
 * It answers from the home's records, plans an event into one note per helper ("10 guests on Saturday"),
 * remembers facts, adds to the shopping list, and researches anything else (with web search when the key allows).
 * Notes are only ever prepared: the employer reviews the cards and taps Send, as with a spoken instruction.
 *
 * With no key, questions about the home are still answered on this phone (src/lib/ask.ts).
 */
import { useSyncExternalStore } from 'react'
import { PHOTO_ASK, type Photo } from './photo'
import type { Draft, State } from './types'
import { getState, onHouseholdReset, setState, uid } from './store'
import { answerQuestion } from './ask'
import { draftsFromItems, type AIItem } from './ai'
import { askText, brainProvider, chatClaude, hasBrain, modelName, type ChatBlock, type ChatMsg, type ChatStatus, type ChatTool } from './brain'
import { computeBill, todayStatus } from './ledger'
import { addDays, iso, today, WEEKDAYS_EN } from './dates'
import { LANGS } from './i18n'
import { jobLabel } from './jobs'
import { remember } from './memory'
import { paymentSaid, recordPayment } from './payment'

export type ChatCard =
  | { kind: 'notes'; about: string; drafts: Draft[]; sent?: boolean }
  | { kind: 'shopping'; items: string[] }
  | { kind: 'memory'; fact: string }

export interface ChatItem {
  id: string
  role: 'user' | 'assistant'
  text: string
  at: number
  cards?: ChatCard[]
  sources?: { url: string; title: string }[]
  /** Who answered: "Claude Opus 5.5", "this phone". */
  by?: string
  failed?: boolean
}

interface Live { busy: boolean; status: ChatStatus | 'idle'; text: string }

const STORE = 'unisay:chat'
const KEEP = 60
let items: ChatItem[] = load()
let live: Live = { busy: false, status: 'idle', text: '' }
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function load(): ChatItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(items.slice(-KEEP))) } catch { /* storage full: the chat simply is not kept */ }
}
function push(item: ChatItem) {
  items = [...items, item].slice(-KEEP)
  save()
  emit()
}
function setLive(patch: Partial<Live>) {
  live = { ...live, ...patch }
  emit()
}
const sub = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }
export const useChat = () => useSyncExternalStore(sub, () => items)
export const useChatLive = () => useSyncExternalStore(sub, () => live)

// Goes up whenever the chat is emptied: an answer that was still on its way then has nowhere to land.
let era = 0

export function clearChat() {
  era++
  stopAsking()
  items = []
  live = { busy: false, status: 'idle', text: '' }
  save()
  emit()
}

// A new household (sample loaded, start fresh, the stage's reset) starts with an empty chat,
// here and in every other open tab or stage phone.
onHouseholdReset(clearChat)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE) return
    items = load()
    // Another tab or the stage emptied the chat (a reset): an answer still being written here is dropped too.
    if (!items.length) { era++; stopAsking(); live = { busy: false, status: 'idle', text: '' } }
    emit()
  })
}

/** A notes card was sent from the review sheet: show it as done. */
export function markCardSent(itemId: string, cardIndex: number) {
  items = items.map((it) => (it.id === itemId && it.cards ? { ...it, cards: it.cards.map((c, i) => (i === cardIndex && c.kind === 'notes' ? { ...c, sent: true } : c)) } : it))
  save()
  emit()
}

/* ---------------- What the assistant is told ---------------- */

const SYSTEM = `You are Unisay, the assistant inside a voice-first household app used by Indian families.
With this app a family speaks once and each daily helper (cook, house help, milkman, newspaper, press-wala, driver and others) gets a short note in their own language on WhatsApp, read aloud for those who cannot read. A monthly ledger keeps leave, extras, advances and bills that both sides can hear.

In this chat the employer talks to you directly. They speak or type in English, Tamil, Hindi, Kannada or a mix (Tanglish, Hinglish, Kanglish); speech recognition may mishear a word, so go by the meaning. Your answer is shown on a phone and often read aloud, so:
- Answer in the language they used. Use simple words and short sentences.
- Start with the answer. Most replies are a few short sentences. For a list use at most 6 short lines that each start with "- ". No headings, tables, bold, links or other markdown.
- Money is in rupees, written like ₹5,500.

What you do here:
1. Answer questions about this home from the records given below (bills, leave, advances, shopping, what was said to whom). For such facts use only the records; when they do not say, say so plainly.
2. Plan. When the employer describes something that is happening ("10 guests for lunch on Saturday", "Amma is coming to stay for a week, she is diabetic", "we are away from the 20th to the 27th"), work out what each helper should be told and what needs buying, then call draft_notes (and add_shopping when things need buying). Only write to a helper who has something to do differently. Then say in a sentence or two what you prepared and why.
3. Instruct. When they want something told to a helper, call draft_notes.
4. Remember. When they tell you a lasting fact about the home or the people in it (a diet, a rule, a habit, a preference), call remember with one short sentence.
5. Payments. When the employer says money was already handed to a helper (the salary, part of it, or the whole month: "I paid Kumar 7000", "Sunita's salary is done"), call record_payment. It writes the payment in that person's ledger for this month; nobody is messaged. An advance the helper asked for is not this: that is draft_notes with an "advance" action. Never guess an amount: with no amount and no clear "whole month", ask how much.
6. Help with anything else a person running a home asks: recipes, fair pay, festival customs, prices, laws that protect domestic workers, health basics, travel, school, anything. If a web_search tool is available and the answer depends on current or local facts, search first, and say in plain words where the answer comes from.

Rules for notes:
- draft_notes only prepares cards. The employer checks them and taps Send. Never say a note was sent.
- Never invent a money amount, a date they did not imply, or a person who is not in the list. If something needed is missing (how much advance, which day), ask one short question instead of calling the tool.
- Dates are ISO (YYYY-MM-DD), from today on.
- "en" is a short, warm instruction addressed to the helper by name. "native" is the same in the helper's own language and script, in simple spoken style.
- Action types: "leave" (the helper is off; paid is true unless told otherwise), "pause" (no delivery, or do not come), "extra" (qty more than usual; item such as "roti" for a cook), "count" (clothes given to the press-wala), "advance" (money given now; amount required), "note" (anything else; put the instruction in noteText).
- Be fair to helpers: when the family is away, monthly helpers get paid leave unless the employer says otherwise.`

const TOOLS: ChatTool[] = [
  {
    name: 'draft_notes',
    description: 'Prepare one note per helper for the employer to review and send. Use it whenever helpers need to be told something, including when you plan an event. It sends nothing by itself.',
    input_schema: {
      type: 'object',
      properties: {
        about: { type: 'string', description: 'A few words on what these notes are for, e.g. "Guests on Saturday".' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              helperId: { type: 'string', description: 'The id of the helper, from the list of people.' },
              actions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    type: { type: 'string', enum: ['leave', 'pause', 'extra', 'count', 'advance', 'note'] },
                    dates: { type: 'array', items: { type: 'string' }, description: 'ISO dates this applies to. Empty for a note or an advance.' },
                    qty: { type: 'number' },
                    amount: { type: 'number' },
                    paid: { type: 'boolean' },
                    item: { type: 'string' },
                    noteText: { type: 'string' },
                  },
                  required: ['type', 'dates'],
                },
              },
              en: { type: 'string', description: 'The note in simple English, addressed to the helper by name.' },
              native: { type: 'string', description: "The same note in the helper's own language and script." },
            },
            required: ['helperId', 'actions', 'en', 'native'],
          },
        },
      },
      required: ['about', 'items'],
    },
  },
  {
    name: 'add_shopping',
    description: "Add things to the home's shopping list. Use short names with a quantity when it matters, e.g. \"Paneer 500 g\".",
    input_schema: { type: 'object', properties: { items: { type: 'array', items: { type: 'string' } } }, required: ['items'] },
  },
  {
    name: 'record_payment',
    description: "Write money already paid to a helper into this month's ledger (salary paid, part of it, or the whole month). The bill goes down by that much. Nobody is messaged.",
    input_schema: { type: 'object', properties: { helperId: { type: 'string' }, amount: { type: 'number', description: 'Rupees paid. Leave out with whole_month true to pay what is left this month.' }, whole_month: { type: 'boolean' } }, required: ['helperId'] },
  },
  {
    name: 'remember',
    description: 'Keep one lasting fact about this home or its people, so it never has to be said again. One short sentence.',
    input_schema: { type: 'object', properties: { fact: { type: 'string' } }, required: ['fact'] },
  },
]

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

/** The home as the assistant sees it: people, this month's money, coming days off, shopping, memory, recent notes. */
export function homeSnapshot(s: State): string {
  const t = today()
  const todayIso = iso(t)
  const lines: string[] = [`Today is ${WEEKDAYS_EN[t.getDay()]} ${todayIso}.`, `Employer: ${s.settings.employerName.trim() || 'not named'}.`]
  if (!s.helpers.length) lines.push('Nobody has been added to the household yet. To add people, the employer says who helps at home on the Home tab.')
  else {
    lines.push('People who help at home (use the id in tools):')
    for (const h of s.helpers) {
      const pay = h.pay.kind === 'monthly' ? `${inr(h.pay.amount)} a month` : h.pay.kind === 'perUnit' ? `${h.pay.defaultQty} ${h.pay.unit} a day at ${inr(h.pay.unitPrice)} each` : `${inr(h.pay.rate)} per ${h.pay.unit.replace(/s$/, '')}`
      const soFar = computeBill(h, s.ledger, t.getFullYear(), t.getMonth(), false)
      const month = computeBill(h, s.ledger, t.getFullYear(), t.getMonth(), true)
      lines.push(`- id "${h.id}": ${h.name}, ${jobLabel(h).toLowerCase()}, hears ${LANGS[h.lang].name} (${h.lang}), pay ${pay}. Today: ${todayStatus(h, s.ledger).label}. This month: bill so far ${inr(soFar.total)}, expected at month end ${inr(month.total)}${month.advance ? ` after ${inr(month.advance)} advance` : ''}${month.settled ? `, salary already paid this month ${inr(month.settled)}${month.total ? '' : ' (fully paid, nothing left to give)'}` : ''}, leave ${month.leaveDays} paid + ${month.unpaidLeave} unpaid days${month.pausedDays ? `, paused ${month.pausedDays} days` : ''}${h.phone ? '' : ', no WhatsApp number saved'}.`)
    }
    const coming = s.ledger.filter((e) => e.date >= todayIso && (e.type === 'leave' || e.type === 'pause')).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 30)
    if (coming.length) lines.push('Days off from today: ' + coming.map((e) => `${s.helpers.find((h) => h.id === e.helperId)?.name ?? e.helperId} ${e.type === 'leave' ? (e.paid === false ? 'unpaid leave' : 'paid leave') : 'paused'} ${e.date}`).join('; ') + '.')
  }
  const buy = s.shopping.filter((x) => !x.done).map((x) => x.name)
  lines.push(buy.length ? `Shopping list: ${buy.join(', ')}.` : 'Shopping list: empty.')
  const mem = (s.settings.memory ?? []).filter((x) => x.trim())
  if (mem.length) lines.push('Remembered about this home:', ...mem.map((m) => `- ${m}`))
  const since = addDays(t, -7).getTime()
  const recent = s.messages.filter((m) => m.createdAt >= since).sort((a, b) => b.createdAt - a.createdAt).slice(0, 14)
  if (recent.length) {
    lines.push('Notes and replies in the last week (newest first):')
    for (const m of recent) {
      const who = s.helpers.find((h) => h.id === m.helperId)?.name ?? m.helperId
      const day = new Date(m.createdAt).toISOString().slice(0, 10)
      lines.push(m.from === 'helper' ? `- ${day} ${who} replied: "${m.en}"` : `- ${day} to ${who}: "${m.en}"${m.heard ? ' (heard)' : m.wa ? ' (on WhatsApp)' : ' (not sent on WhatsApp yet)'}`)
    }
  }
  return lines.join('\n')
}

/* ---------------- Tools ---------------- */

interface ToolOut { text: string; card?: ChatCard; error?: boolean }

function runTool(name: string, input: Record<string, unknown>): ToolOut {
  const s = getState()
  if (name === 'draft_notes') {
    if (!s.helpers.length) return { text: 'There is nobody in the household yet, so there is no one to write to.', error: true }
    const drafts = draftsFromItems(input.items as AIItem[] | undefined, s.helpers)
    if (!drafts.length) return { text: `No usable note. Each item needs a helperId from this list: ${s.helpers.map((h) => h.id).join(', ')}, at least one action, and the note text.`, error: true }
    const about = typeof input.about === 'string' && input.about.trim() ? input.about.trim().slice(0, 60) : 'Notes'
    return { text: `${drafts.length} ${drafts.length === 1 ? 'card is' : 'cards are'} on the employer's screen to review. Nothing is sent until they tap Send.`, card: { kind: 'notes', about, drafts } }
  }
  if (name === 'add_shopping') {
    const names = (Array.isArray(input.items) ? input.items : []).filter((x): x is string => typeof x === 'string' && Boolean(x.trim())).map((x) => x.trim().slice(0, 60)).slice(0, 30)
    const have = new Set(s.shopping.filter((x) => !x.done).map((x) => x.name.toLowerCase()))
    const fresh = names.filter((n) => !have.has(n.toLowerCase()))
    if (!names.length) return { text: 'No items were given.', error: true }
    if (fresh.length) setState((st) => ({ ...st, shopping: [...st.shopping, ...fresh.map((n) => ({ id: uid(), name: n, addedBy: 'Unisay', createdAt: Date.now(), done: false }))] }))
    return { text: fresh.length ? `Added to the shopping list: ${fresh.join(', ')}.` : 'Those were already on the list.', ...(fresh.length ? { card: { kind: 'shopping', items: fresh } } : {}) }
  }
  if (name === 'record_payment') {
    const h = s.helpers.find((x) => x.id === input.helperId)
    if (!h) return { text: 'There is nobody with that id in the household.', error: true }
    const amt = typeof input.amount === 'number' && Number.isFinite(input.amount) ? Math.round(input.amount) : 0
    if (amt && (amt < 1 || amt > 500000)) return { text: 'That amount does not look right. Ask the employer how much.', error: true }
    if (!amt && input.whole_month !== true) return { text: 'No amount was given. Ask the employer how much was paid.', error: true }
    return { text: recordPayment({ helper: h, amount: amt || 'month' }).text }
  }
  if (name === 'remember') {
    const fact = typeof input.fact === 'string' ? input.fact.trim() : ''
    if (!fact) return { text: 'No fact was given.', error: true }
    const added = remember(fact)
    return { text: added ? 'Remembered.' : 'That was already remembered.', ...(added ? { card: { kind: 'memory', fact } } : {}) }
  }
  return { text: `There is no tool called ${name}.`, error: true }
}

/* ---------------- Asking ---------------- */

let stopper: AbortController | null = null
export function stopAsking() {
  stopper?.abort()
  stopper = null
}

/** Earlier turns as plain text. Nothing but text is replayed across turns, which keeps every request valid on its own. */
function history(): ChatMsg[] {
  const out: ChatMsg[] = []
  const recent = items.slice(-16)
  for (let i = 0; i < recent.length; i++) {
    const it = recent[i]
    // A question that got no answer (refused, or the network failed) is left out together with its failure:
    // sending it again inside the next question could only make that one fail too.
    // The same goes for a question whose answer never arrived (the app was closed while it was thinking).
    if (it.failed || (it.role === 'user' && (recent[i + 1]?.failed || recent[i + 1]?.role === 'user'))) continue
    const cards = (it.cards ?? []).map((c) => (c.kind === 'notes' ? `[Prepared ${c.drafts.length} note${c.drafts.length === 1 ? '' : 's'} (${c.about}): ${c.drafts.map((d) => d.en).join(' | ')}${c.sent ? ' - sent by the employer' : ' - waiting for the employer to review'}]` : c.kind === 'shopping' ? `[Added to shopping: ${c.items.join(', ')}]` : `[Remembered: ${c.fact}]`))
    const text = [it.text.trim(), ...cards].filter(Boolean).join('\n')
    if (!text) continue
    const last = out[out.length - 1]
    if (last && last.role === it.role) last.content = `${last.content as string}\n${text}`
    else out.push({ role: it.role, content: text })
  }
  while (out.length && out[0].role !== 'user') out.shift()
  return out
}

/** After a fallback model took over mid-answer, the blocks the first model left unfinished are not sent back. */
function echoable(blocks: ChatBlock[]): ChatBlock[] {
  const cut = blocks.map((b) => b.type).lastIndexOf('fallback')
  if (cut < 0) return blocks
  const results = new Set(blocks.filter((b) => typeof b.tool_use_id === 'string').map((b) => b.tool_use_id as string))
  return blocks.filter((b, i) => i >= cut || !(['thinking', 'redacted_thinking', 'tool_use'].includes(b.type) || (b.type === 'server_tool_use' && !results.has(b.id as string))))
}

function sourcesOf(blocks: ChatBlock[]) {
  const out: { url: string; title: string }[] = []
  const add = (url?: unknown, title?: unknown) => {
    if (typeof url !== 'string' || !/^https?:\/\//.test(url) || out.some((o) => o.url === url)) return
    let host = url
    try { host = new URL(url).hostname } catch { return }
    out.push({ url, title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 80) : host })
  }
  // What the answer actually cites first; otherwise the top results it read.
  for (const b of blocks) if (b.type === 'text') for (const c of (b.citations as { url?: string; title?: string }[] | undefined) ?? []) add(c?.url, c?.title)
  if (!out.length) for (const b of blocks) if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const r of (b.content as { url?: string; title?: string }[]).slice(0, 2)) add(r?.url, r?.title)
  return out.slice(0, 4)
}

/** "What is a fair salary for a cook?", "How many days of leave by law?": about the world, not about this home's books. */
function aboutTheWorld(said: string, s: State): boolean {
  if (/\b(?:fair|average|usual(?:ly)?|typical(?:ly)?|market|normal(?:ly)?|recipe|law|legal(?:ly)?|rules?|entitled|minimum wage|in (?:india|bengaluru|bangalore|chennai|mumbai|delhi|hyderabad|kolkata|pune))\b/i.test(said)) return true
  // "How much should I pay a maid?" is about the world; "How much should I pay Sunita?" is about this home.
  return /\bshould\b/i.test(said) && !s.helpers.some((h) => h.name.trim() && said.toLowerCase().includes(h.name.trim().toLowerCase()))
}

const OFFLINE_HELP = 'On this phone I can answer questions about your home: bills, who is on leave, the shopping list, what you told someone. To plan a day, remember things, or ask about anything else, connect Claude in Settings.'

/** Ask the assistant. The answer streams into the chat; nothing is thrown. */
export async function ask(text: string, photo?: Photo): Promise<ChatItem | null> {
  const said = text.trim() || (photo ? PHOTO_ASK : '')
  if (!said || live.busy) return null
  // The chat keeps the words, never the photo: it is sent with this one question only.
  push({ id: uid(), role: 'user', text: photo ? `📷 ${text.trim() || 'Photo'}` : said, at: Date.now() })
  setLive({ busy: true, status: 'thinking', text: '' })
  const born = era
  const finish = (it: Omit<ChatItem, 'id' | 'role' | 'at'>) => {
    const item: ChatItem = { id: uid(), role: 'assistant', at: Date.now(), ...it }
    // "New chat" or a reset while this was being answered: the chat is empty now and stays empty.
    if (born !== era) return null
    live = { busy: false, status: 'idle', text: '' }
    push(item)
    return item
  }
  const state = getState()
  // "I paid Kumar 7000": written in the ledger on this phone at once, with or without a key. Nobody is messaged.
  try {
    const paid = photo ? null : paymentSaid(said, state.helpers)
    if (paid) {
      await new Promise((r) => setTimeout(r, 250))
      return finish({ text: recordPayment(paid).text, by: 'this phone' })
    }
  } catch (e) { console.warn(e) }
  // Facts about the home come from the records, worked out on this phone: exact, instant, and they work with no key.
  // A question about the world ("What is a fair salary for a cook?") never gets this home's numbers as its answer.
  let home: string | null = null
  try {
    // With a photo, the question is about the photo ("what is this bill?"), not about the home's ledger.
    const local = photo ? null : answerQuestion(said, state)
    if (local && local.kind !== 'help' && !aboutTheWorld(said, state)) home = local.text
  } catch (e) { console.warn(e) }
  if (photo && (!hasBrain() || brainProvider() !== 'claude')) {
    await new Promise((r) => setTimeout(r, 350))
    return finish({ text: 'Reading a photo needs Claude. Connect it in Settings, then send the photo again.', by: 'this phone', failed: true })
  }
  if (!hasBrain()) {
    await new Promise((r) => setTimeout(r, 350))
    return finish({ text: home ?? OFFLINE_HELP, by: 'this phone' })
  }
  stopper = new AbortController()
  const signal = stopper.signal
  // A question about the home already has its answer from the records. Claude gets ten seconds to start a fuller one;
  // after that the answer from the records is shown, not a minute of "Thinking...". Once Claude has started on anything
  // (thinking, a tool call, a search) it is left to finish: stopping it there would drop work it is in the middle of.
  const mine = stopper
  let heard = false
  const slow = home ? setTimeout(() => { if (!heard && !live.text.trim()) mine.abort() }, 10_000) : undefined
  // What the tools already did in this answer (cards prepared, shopping added, facts kept) is shown even if the answer then fails.
  const cards: ChatCard[] = []
  try {
    const system = `${SYSTEM}\n\n--- This home's records ---\n${homeSnapshot(state)}`
    if (brainProvider() !== 'claude') {
      const convo = history().map((m) => `${m.role === 'user' ? 'Employer' : 'You'}: ${m.content as string}`).join('\n')
      const out = await Promise.race([
        askText(`${SYSTEM}\nYou have no tools in this chat: to send a note, tell the employer to say it on the Home tab.\n\n--- This home's records ---\n${homeSnapshot(state)}`, convo),
        new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('Stopped.', 'AbortError')))),
      ])
      return finish({ text: out.trim() || 'I have no answer for that one.', by: 'your AI' })
    }
    const turns: ChatMsg[] = history()
    // Money and dates must be exact: when the app can work the answer out itself, Claude is handed that result to use.
    const asked = turns[turns.length - 1]
    if (home && asked?.role === 'user' && typeof asked.content === 'string') {
      asked.content = `${asked.content}\n\n(Worked out by the app from this home's ledger, exact: "${home}" If this is what was asked, answer with these numbers.)`
    }
    // A photo rides on this one question: the picture first, then the words.
    if (photo && asked?.role === 'user' && typeof asked.content === 'string') {
      const words = asked.content.replace(/📷 Photo\s*$/m, '').replace(/📷 /g, '').trim()
      asked.content = [
        { type: 'image', source: { type: 'base64', media_type: photo.type, data: photo.data } },
        { type: 'text', text: words ? `${words}\n\n(${PHOTO_ASK})` : PHOTO_ASK },
      ]
    }
    const all: ChatBlock[] = []
    let written = ''
    let model = ''
    let refused = false
    for (let round = 0; round < 6; round++) {
      const turn = await chatClaude({
        system,
        messages: turns,
        tools: TOOLS,
        signal,
        onStatus: (status) => { heard = true; setLive({ status }) },
        onText: (d) => { written += d; setLive({ text: written, status: 'writing' }) },
      })
      model = turn.model
      all.push(...turn.blocks)
      if (turn.stop === 'refusal') { refused = true; break }
      const echoed = echoable(turn.blocks)
      turns.push({ role: 'assistant', content: echoed })
      // The server paused a long search: the same request again continues it.
      if (turn.stop === 'pause_turn') continue
      if (turn.stop !== 'tool_use') break
      const results: ChatBlock[] = []
      // Only the tool calls that are sent back get a result: every result must have its call in the turn before it.
      for (const b of echoed) {
        if (b.type !== 'tool_use') continue
        let out: ToolOut
        try {
          out = runTool(String(b.name), (b.input && typeof b.input === 'object' && !Array.isArray(b.input) ? b.input : {}) as Record<string, unknown>)
        } catch (e) {
          // A tool input in a shape we did not expect: Claude is told, and can send it again properly.
          console.warn(e)
          out = { text: 'That input could not be read. Send it again exactly as the tool describes.', error: true }
        }
        if (out.card) cards.push(out.card)
        results.push({ type: 'tool_result', tool_use_id: b.id, content: out.text, ...(out.error ? { is_error: true } : {}) })
      }
      if (!results.length) break
      turns.push({ role: 'user', content: results })
      if (written && !/\n$/.test(written)) written += '\n\n'
    }
    const answer = written.trim()
    if (refused && !answer) return finish({ text: 'I can’t help with that one. Ask me another way, or something else.', by: `Claude ${modelName(model)}`, failed: true })
    return finish({
      text: answer || (cards.length ? 'Here is what I prepared.' : 'I have no answer for that one.'),
      cards: cards.length ? cards : undefined,
      sources: sourcesOf(all),
      by: `Claude ${modelName(model)}`,
    })
  } catch (e) {
    const done = cards.length ? cards : undefined
    // Stopped (by a tap, or by the ten-second wait above) before Claude wrote a word: the records still answer.
    if (signal.aborted && home && !live.text.trim() && !done) return finish({ text: home, by: 'this phone (Claude did not answer)' })
    if (signal.aborted) return finish({ text: live.text.trim() || (done ? 'Stopped. This much was done:' : 'Stopped.'), by: 'Claude', cards: done, failed: !live.text.trim() && !done })
    console.warn(e)
    // The AI did not answer: a question about the home still gets its answer from the records.
    if (home && !done) return finish({ text: home, by: 'this phone (Claude did not answer)' })
    const why = e instanceof Error && e.message && !/fetch|network|abort|timeout|load failed/i.test(e.message) ? e.message : 'I could not reach Claude. Check the internet and try again.'
    if (done) return finish({ text: `${live.text.trim() ? `${live.text.trim()}\n\n` : ''}The answer stopped half way (${why.replace(/\.$/, '')}). This much was done:`, by: 'Claude', cards: done })
    return finish({ text: why, by: 'this phone', failed: true })
  } finally {
    clearTimeout(slow)
    if (stopper?.signal === signal) stopper = null
    if (born === era && live.busy) setLive({ busy: false, status: 'idle', text: '' })
  }
}
