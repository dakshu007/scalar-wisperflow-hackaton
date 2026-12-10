/**
 * What Unisay remembers about this home: short facts the family said once
 * ("Sunita is vegetarian", "Amma is diabetic", "the gate code is 4521").
 * They stay on this phone and are given to the AI with every request, so nothing has to be said twice.
 */
import { getState, setState } from './store'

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
