/** Household understanding: AI brain when connected, keyless translation fallback otherwise. */
import type { Action, Chip, Clarification, Draft, Helper, Lang } from './types'
import { iso, today, WEEKDAYS_EN } from './dates'
import { LANGS, composeMessage } from './i18n'
import { uid } from './store'
import { askJSON, hasBrain } from './brain'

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
- To answer fast: when every action of an entry is leave, pause, extra, count or advance with complete dates and numbers, set "en" and "native" to "" for that entry. The app writes those from its own checked wording. Always write both when any action is a "note".`

interface AIItem {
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
  const helperList = helpers.map((h) => `- id "${h.id}": ${h.name}, ${h.role}, speaks ${LANGS[h.lang].name} (${h.lang})`).join('\n')
  const prompt = `Today is ${WEEKDAYS_EN[t.getDay()]} ${iso(t)}.
Helpers:
${helperList}

Employer said (raw speech transcript): """${transcript}"""`
  const schema = `{"items":[{"helperId":string,"confidence":number,"actions":[{"type":"leave|pause|extra|count|advance|note","dates":[ "YYYY-MM-DD" ],"qty"?:number,"amount"?:number,"paid"?:boolean,"item"?:string,"noteText"?:string}],"en":string,"native":string}],"clarifications":[{"kind":"who|amount","text":string,"helperId"?:string,"guessId"?:string}]}`
  const out = await askJSON<{ items: AIItem[]; clarifications?: AIClar[] }>(SYSTEM, `${prompt}\n\nJSON shape: ${schema}`)
  const drafts: Draft[] = (out.items || [])
    .filter((i) => helpers.some((h) => h.id === i.helperId))
    .map((i) => {
      const h = helpers.find((x) => x.id === i.helperId)!
      const actions = (i.actions || []).map((a) => ({ ...a, dates: a.dates || [], item: knownItem(a.item) }))
      // Clean structured actions get our verified wording (what is said is exactly what is
      // recorded); anything freer keeps the AI's own sentence and translation.
      const templ = templatable(actions, h)
      return {
        helperId: i.helperId,
        actions,
        en: templ ? composeMessage(h, actions, 'en') : i.en || composeMessage(h, actions, 'en'),
        native: templ ? composeMessage(h, actions, h.lang) : i.native || '',
        confidence: typeof i.confidence === 'number' ? i.confidence : 0.9,
        translated: templ ? ('template' as const) : ('ai' as const),
      }
    })
  const clarifications: Clarification[] = (out.clarifications || []).map((c) =>
    c.kind === 'amount'
      ? { id: uid(), kind: 'amount', helperId: c.helperId || drafts[0]?.helperId || helpers[0].id, text: c.text, dates: [iso(t)] }
      : { id: uid(), kind: 'who', text: c.text, guessId: c.guessId, segment: '', actions: [] },
  )
  return { drafts, clarifications }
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
  const prompt = `A ${helper.role} named ${helper.name} replied by voice in ${LANGS[helper.lang].name}. Transcript: """${text}"""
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
export async function translateText(text: string, to: Lang): Promise<{ text: string; via: 'ai' | 'free' } | null> {
  if (to === 'en') return { text, via: 'free' }
  if (hasAI()) {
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
