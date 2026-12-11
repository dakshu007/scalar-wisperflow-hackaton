/**
 * What Unisay remembers about this home: short facts the family said once
 * ("Sunita is vegetarian", "Amma is diabetic", "the gate code is 4521").
 * They stay on this phone and are given to the AI with every request, so nothing has to be said twice.
 */
import { getState, setState } from './store'
import { parseOffline } from './parser'
import { findDates } from './dates'
import type { Helper } from './types'
import { jobLabel } from './jobs'

const MAX = 40

/** "Remember that Sunita is vegetarian" -> "Sunita is vegetarian". Null when the sentence is not a thing to remember. */
export function factToRemember(text: string): string | null {
  const t = text.trim().replace(/\s+/g, ' ')
  // "Remember to tell Sunita ..." is an instruction, not a fact: only "remember that ..." and "note that ..." count.
  const m = t.match(/^(?:please\s+|hey unisay,?\s+|unisay,?\s+)?(?:remember|note|keep in mind|don'?t forget)\s+that\s+(.{4,200})$/i) ?? t.match(/^(?:please\s+)?remember\s*[:,-]\s*(.{4,200})$/i)
  if (!m) return null
  const fact = m[1].trim().replace(/[.!]+$/, '')
  return fact ? fact.charAt(0).toUpperCase() + fact.slice(1) : null
}

/**
 * "Don't forget that Lakshmi has leave on Friday", "Remember, tomorrow no milk": said like a fact, but it is something
 * a helper must be told. It reads as an instruction when it names a helper and either changes the books
 * (leave, no delivery, extra, advance, clothes count) or is about a particular day.
 */
export function readsAsInstruction(fact: string, helpers: Helper[]): boolean {
  if (!helpers.length) return false
  try {
    const drafts = parseOffline(fact, helpers).drafts
    if (!drafts.length) return false
    if (drafts.some((d) => d.actions.some((a) => a.type !== 'note'))) return true
    return findDates(fact).length > 0
  } catch {
    return false
  }
}

export function remember(fact: string): boolean {
  const f = fact.trim().replace(/\s+/g, ' ').slice(0, 200)
  if (!f) return false
  const have = getState().settings.memory ?? []
  if (have.some((x) => x.toLowerCase() === f.toLowerCase())) return false
  setState((s) => ({ ...s, settings: { ...s.settings, memory: [...(s.settings.memory ?? []), f].slice(-MAX) } }))
  return true
}

export function forgetFact(fact: string) {
  setState((s) => ({ ...s, settings: { ...s.settings, memory: (s.settings.memory ?? []).filter((x) => x !== fact) } }))
}

/**
 * The house manual: what a new helper should know on day one, built from what the home asked Unisay to remember.
 * Facts about another helper stay private, and so do codes and passwords. Empty when there is nothing to tell.
 */
export function houseGuide(helper: Helper, facts: string[], helpers: Helper[]): string {
  // Whole words only, in any script ("\b" knows only English letters). A name with no letters in it matches nothing.
  const word = (w: string) => new RegExp(`(?:^|[^\\p{L}\\p{M}])${w}(?![\\p{L}\\p{M}])`, 'iu')
  const letters = (x: string) => x.trim().toLowerCase().replace(/[^\p{L}\p{M}\s]/gu, '').trim()
  const mine = new Set([letters(jobLabel(helper)), helper.role])
  const others = helpers.filter((h) => h.id !== helper.id)
    .flatMap((h) => [letters(h.name), letters(jobLabel(h)), /^(?:cook|maid|milkman|driver)$/.test(h.role) ? h.role : ''])
    .filter((w) => w.length > 1 && !mine.has(w))
    .map(word)
  const usable = facts
    .map((f) => f.trim().replace(/[.!]+$/, ''))
    .filter((f) => f.length > 3)
    // Codes, keys, money and anything with a long number are for the family, not for a message.
    .filter((f) => !/\b(?:code|password|passcode|pin|otp|locker|upi|keys?|wi-?fi|alarm|safe|salary|salaries|pay|pays|paid|rupees|rs|bank|account)\b|₹|\d{4,}|[a-z]+\d{3,}/i.test(f))
    .filter((f) => !others.some((re) => re.test(f)))
    .slice(0, 8)
  if (!usable.length) return ''
  return `${helper.name}, welcome. This is how our home works. ${usable.join('. ')}.`
}
