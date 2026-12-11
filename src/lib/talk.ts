/**
 * Talk together: the employer and the helper stand in the same room with one phone between them.
 * Each speaks in their own language; Unisay says it aloud in the other's. At the end, what was
 * agreed becomes a normal note (review, send, the ledger), so a spoken promise is not lost.
 */
import type { Helper, Lang } from './types'
import { LANGS } from './i18n'
import { askJSON, askText, hasBrain } from './brain'
import { freeTranslate } from './ai'

export interface TalkLine { id: string; by: 'you' | 'her'; said: string; lang: Lang; heard: string; heardLang: Lang; /** no translation was possible: `heard` repeats `said` */ plain?: boolean }

const SYSTEM = 'You interpret between an employer and a domestic helper in an Indian home. Translate faithfully into simple spoken language. Never add or remove meaning. JSON only.'

/** One sentence into the other person's language: Claude when connected, else the free service, else nothing. */
export async function interpret(text: string, from: Lang, to: Lang): Promise<string | null> {
  const clean = text.trim()
  if (!clean) return null
  if (from === to) return clean
  if (hasBrain()) {
    try {
      const out = await askJSON<{ text: string }>(SYSTEM, `Translate from ${LANGS[from].name} (it may be mixed with English) into ${LANGS[to].name}${to === 'en' ? '' : ', in its own script'}: """${clean}"""\n\nJSON shape: {"text":string}`, 10_000)
      if (out?.text?.trim()) return out.text.trim()
    } catch { /* fall back to the free service */ }
  }
  return freeTranslate(clean, from, to)
}

/** The English side of every line, in order, as "You: ..." / "Sunita: ...". */
export function talkScript(lines: TalkLine[], helper: Helper): string {
  return lines.map((l) => `${l.by === 'you' ? 'You' : helper.name}: ${l.by === 'you' ? (l.lang === 'en' ? l.said : l.heardLang === 'en' ? l.heard : l.said) : l.heardLang === 'en' && !l.plain ? l.heard : l.said}`).join('\n')
}

/**
 * With no AI: the employer's own statements (a question is not an agreement), each addressed to her by name,
 * so the usual understanding knows who every sentence is for.
 */
export function plainAgreement(lines: TalkLine[], helper: Helper): string {
  const named = new RegExp(`^${helper.name.replace(/[^\p{L}\s]/gu, '')}\\b`, 'iu')
  return lines
    .filter((l) => l.by === 'you' && !/\?\s*$/.test(l.said.trim()))
    .map((l) => l.said.trim().replace(/[.!]+$/, ''))
    .filter(Boolean)
    .map((t) => (named.test(t) ? t : `${helper.name}, ${t.charAt(0).toLowerCase()}${t.slice(1)}`))
    .join('. ')
}

/**
 * What was agreed, as one instruction to her in English ("Sunita, paid leave on Friday. Advance of 500 rupees.").
 * Claude reads the whole conversation; with no AI it is the employer's own sentences. Empty when nothing was agreed.
 */
export async function agreement(lines: TalkLine[], helper: Helper): Promise<string> {
  if (!lines.length) return ''
  if (hasBrain()) {
    try {
      const out = (await askText(
        `You read a short conversation between an employer ("You") and their helper ${helper.name}. Write what was AGREED as one short instruction from the employer to ${helper.name}, in plain English, starting with "${helper.name}, ". Include days, amounts and tasks exactly as agreed. If nothing was agreed, answer with the single word NONE. No other text.`,
        talkScript(lines, helper), 15_000)).trim().replace(/^["']|["']$/g, '')
      if (/^none\b/i.test(out)) return ''
      if (out.length > 3 && out.length < 400) return out
    } catch { /* fall back */ }
  }
  return plainAgreement(lines, helper)
}
