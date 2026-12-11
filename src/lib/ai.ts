/** Household understanding: AI brain when connected, keyless translation fallback otherwise. */
import type { Action, Chip, Clarification, Draft, Helper, Lang } from './types'
import { addDays, iso, today, WEEKDAYS_EN } from './dates'
import { LANGS, composeMessage } from './i18n'
import { getState, uid } from './store'
import { askJSON, hasBrain } from './brain'
import { getPrefs } from './prefs'
import { jobLabel } from './jobs'

const SYSTEM = `You are the brain of Unisay, a voice app a household uses to instruct its daily helpers (cook, maid, milkman, newspaper vendor, press-wala, driver).
The employer speaks casually and often mixes Indian languages with English (Tanglish, Hinglish, Kanglish). Speech recognition may mishear words. Understand the meaning, not the exact words. Keep Indian words like paal, doodh, haalu, roti, akka, didi when natural.
Rules:
- Split the instruction into one entry per helper it concerns. A sentence can concern several helpers.
- Action types: "leave" (helper is off; paid true/false, default true), "pause" (no delivery / don't come), "extra" (qty more than usual, optional item: "roti"), "count" (number of clothes given to press-wala), "advance" (money given; amount required), "note" (anything else; put a clean English instruction in noteText).
- Resolve relative dates ("kal", "naalaiku", "naale" = tomorrow, "parso", "naadiddu" = day after, weekday names = next occurrence on/after today, "next week" = the coming Monday to Sunday, "two days" = consecutive days starting from the dates in context or tomorrow) into ISO dates.
- Normalise spoken numbers ("dhai sau" = 250, "ainooru" = 500).
- NEVER guess a money amount. If an advance has no clear amount, add a clarification of kind "amount".
- If a name is not in the helper list or you are unsure who is meant, set confidence below 0.7 and add a clarification of kind "who" with your best guessId.
- "en" is a short, warm instruction addressed to the helper by name, in simple English.
- "native" is the same message translated naturally into the helper's language, in that language's script, addressed by name, simple spoken style a non-reader would understand when read aloud.
- To answer fast: set "en" and "native" to "" for an entry ONLY when every one of its actions is one of these with complete dates and numbers: leave; pause; advance; count for the press-wala; extra milk for the milkman, extra newspaper, or extra rotis for the cook. The app writes those from its own checked wording. In every other case (any "note", extra of anything else, anything unusual) write both "en" and "native" yourself.
- One entry per helper: put everything for the same helper in one entry.`

export interface AIItem {
  helperId: string
  confidence: number
  actions: Action[]
  en: string
  native: string
}
interface AIClar { kind: 'who' | 'amount'; text: string; helperId?: string; guessId?: string }

export async function parseWithAI(transcript: string, helpers: Helper[]): Promise<{ drafts: Draft[]; clarifications: Clarification[] }> {
  if (!helpers.length) return { drafts: [], clarifications: [] }
  const t = today()
  const helperList = helpers.map((h) => `- id "${h.id}": ${h.name}, ${h.job ? jobLabel(h).toLowerCase() : h.role}, speaks ${LANGS[h.lang].name} (${h.lang})`).join('\n')
  const prompt = `Today is ${WEEKDAYS_EN[t.getDay()]} ${iso(t)}.
Helpers:
${helperList}

${memoryLines()}
Employer said (raw speech transcript): """${transcript}"""`
  const schema = `{"items":[{"helperId":string,"confidence":number,"actions":[{"type":"leave|pause|extra|count|advance|note","dates":[ "YYYY-MM-DD" ],"qty"?:number,"amount"?:number,"paid"?:boolean,"item"?:string,"noteText"?:string}],"en":string,"native":string}],"clarifications":[{"kind":"who|amount","text":string,"helperId"?:string,"guessId"?:string}]}`
  const out = await askJSON<{ items: AIItem[]; clarifications?: AIClar[] }>(SYSTEM, `${prompt}\n\nJSON shape: ${schema}`)
  const who = whoIn(helpers)
  const drafts = draftsFromItems(out.items, helpers)
  const clarifications: Clarification[] = (out.clarifications || []).flatMap((c): Clarification[] => {
    if (c.kind !== 'amount') return [{ id: uid(), kind: 'who', text: c.text, guessId: who(c.guessId)?.id, segment: '', actions: [] }]
    const h = who(c.helperId) ?? helpers.find((x) => x.id === drafts[0]?.helperId) ?? (helpers.length === 1 ? helpers[0] : undefined)
    // An amount question that belongs to nobody cannot be answered: drop it.
    return h ? [{ id: uid(), kind: 'amount', helperId: h.id, text: c.text, dates: [iso(today())] }] : []
  })
  return { drafts, clarifications }
}

/** What the family asked Unisay to remember, for the AI to take into account. */
export function memoryLines(): string {
  const m = (getState().settings.memory ?? []).filter((x) => x.trim())
  return m.length ? `Things this family asked you to remember about their home:\n${m.map((x) => `- ${x}`).join('\n')}\n` : ''
}

// The helper the AI means, whether it answered with our id or with the name.
const whoIn = (helpers: Helper[]) => (ref?: string) => helpers.find((h) => h.id === ref) ?? helpers.find((h) => h.name.toLowerCase() === (ref ?? '').trim().toLowerCase())

/** Turn whatever the AI proposed into checked cards: one per helper, real dates, real numbers, verified wording where it exists. */
export function draftsFromItems(items: AIItem[] | undefined, helpers: Helper[]): Draft[] {
  const t = today()
  const who = whoIn(helpers)
  // One card per helper, even if the AI split them.
  const byHelper = new Map<string, AIItem>()
  for (const i of Array.isArray(items) ? items : []) {
    const h = who(i?.helperId)
    if (!h) continue
    const cur = byHelper.get(h.id)
    if (cur) {
      cur.actions = [...(cur.actions || []), ...(i.actions || [])]
      cur.en = [cur.en, i.en].filter(Boolean).join(' ')
      cur.native = cur.native && i.native ? `${cur.native} ${i.native}` : ''
      cur.confidence = Math.min(cur.confidence ?? 0.9, i.confidence ?? 0.9)
    } else byHelper.set(h.id, { ...i, helperId: h.id })
  }
  const drafts: Draft[] = [...byHelper.values()].map((i) => {
    if (typeof i.en !== 'string') i.en = ''
    if (typeof i.native !== 'string') i.native = ''
    const h = helpers.find((x) => x.id === i.helperId)!
    let confidence = typeof i.confidence === 'number' ? i.confidence : 0.9
    const actions = (i.actions || []).map((raw) => {
      const a = cleanAction(raw, i.en)
      // A day was needed but not given: tomorrow is the usual meaning, and the card is marked unsure.
      if (['leave', 'pause', 'extra'].includes(a.type) && !a.dates.length) {
        a.dates = [iso(addDays(t, 1))]
        confidence = Math.min(confidence, 0.6)
      }
      return a
    })
    // Clean structured actions get our verified wording (what is said is exactly what is
    // recorded); anything freer keeps the AI's own sentence and translation.
    const templ = templatable(actions, h)
    return {
      helperId: i.helperId,
      actions,
      en: templ ? composeMessage(h, actions, 'en') : i.en || composeMessage(h, actions, 'en'),
      native: templ ? composeMessage(h, actions, h.lang) : i.native || '',
      confidence,
      translated: templ ? ('template' as const) : ('ai' as const),
    }
  }).filter((d) => d.actions.length > 0 && d.en.replace(/^[^,]*,\s*/, '').trim().length > 0)
  return drafts
}

const ACTION_TYPES = ['leave', 'pause', 'extra', 'count', 'advance', 'note']
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(v) ? Number(v) : undefined)

/** Whatever the AI returned, make it a well-formed action: real dates from today on, numbers as numbers, a known type. */
function cleanAction(raw: Action, en: string): Action {
  const floor = iso(addDays(today(), -1))
  const type = ACTION_TYPES.includes(raw?.type) ? raw.type : 'note'
  const dates = [...new Set((Array.isArray(raw?.dates) ? raw.dates : []).filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= floor))].sort()
  const a: Action = { type, dates: type === 'note' ? [] : dates }
  const qty = num(raw?.qty)
  const amount = num(raw?.amount)
  if (qty !== undefined && qty > 0) a.qty = qty
  if (amount !== undefined && amount > 0) a.amount = amount
  if (typeof raw?.paid === 'boolean') a.paid = raw.paid
  const item = knownItem(typeof raw?.item === 'string' ? raw.item : undefined)
  if (item) a.item = item
  if (type === 'note') a.noteText = (typeof raw?.noteText === 'string' && raw.noteText.trim()) || en.replace(/^[^,]*,\s*/, '') || ''
  return a
}

/** Map the AI's free item word onto the few items the verified wording knows. */
function knownItem(item?: string) {
  if (!item) return undefined
  if (/roti|chapat/i.test(item)) return 'roti'
  if (/milk|doodh|paal|haalu/i.test(item)) return 'milk'
  if (/paper/i.test(item)) return 'paper'
  return item
}

/** Every action has all its verified sentence needs: dates, numbers and an item the wording knows. */
function templatable(actions: Action[], h: Helper) {
  return actions.length > 0 && actions.every((a) => {
    if (a.type === 'note') return false
    if (a.type === 'advance') return (a.amount ?? 0) > 0
    if (!a.dates.length) return false
    if (a.type === 'count') return h.role === 'press' && (a.qty ?? 0) > 0
    if (a.type === 'extra') {
      if (!((a.qty ?? 0) > 0)) return false
      if (a.item) return ['roti', 'milk', 'paper'].includes(a.item)
      return h.role === 'milkman' || h.role === 'paper'
    }
    return true
  })
}

export async function understandReply(text: string, helper: Helper): Promise<{ en: string; chips: Chip[] }> {
  const prompt = `A ${helper.job ? jobLabel(helper).toLowerCase() : helper.role} named ${helper.name} replied by voice in ${LANGS[helper.lang].name}. Transcript: """${text}"""
Translate it to natural English for the employer and extract any requests:
- shopping: something in the house is finished/needed (item = short English name)
- advance: they ask for money in advance (amount if stated, else 0)
- leave: they can't come (dates as ISO; today is ${iso(today())})
- count: number of clothes taken for ironing (qty)
- rate: new price per unit (amount)`
  const schema = `{"en":string,"chips":[{"kind":"shopping|advance|leave|count|rate","label":string,"item"?:string,"amount"?:number,"qty"?:number,"dates"?:string[]}]}`
  const out = await askJSON<{ en: string; chips?: Chip[] }>(SYSTEM, `${prompt}\n\nJSON shape: ${schema}`)
  return { en: out.en, chips: (out.chips || []).map((c: Chip) => ({ ...c, id: uid() })) }
}

/** Free, keyless translation fallback for short phrases. */
export async function freeTranslate(text: string, from: Lang, to: Lang): Promise<string | null> {
  if (getPrefs().localOnly) return null
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`, { signal: AbortSignal.timeout(7000) })
    if (!res.ok) return null
    const data = await res.json()
    const out: string | undefined = data?.responseData?.translatedText
    if (!out || /MYMEMORY WARNING|INVALID/i.test(out)) return null
    return out
  } catch {
    return null
  }
}

export const hasAI = () => hasBrain()

/** Translate a short English instruction into the helper's language (AI if available, else free API). */
export async function translateText(text: string, to: Lang, skipAI = false): Promise<{ text: string; via: 'ai' | 'free' } | null> {
  if (to === 'en') return { text, via: 'free' }
  if (hasAI() && !skipAI) {
    try {
      const out = await askJSON<{ text: string }>(SYSTEM, `Translate this instruction for a household helper into ${LANGS[to].name}, in its native script, simple spoken style: """${text}"""\n\nJSON shape: {"text":string}`, 10_000)
      if (out?.text) return { text: out.text, via: 'ai' }
    } catch {
      /* fall back */
    }
  }
  const free = await freeTranslate(text, 'en', to)
  return free ? { text: free, via: 'free' } : null
}
