/**
 * Jobs: the six built-in ones plus any job the family makes up, each with its own emoji.
 * "Mani is my gardener" becomes a Gardener with a plant; the form lets you type any job and pick any emoji.
 */
import type { CustomJob, Helper, State } from './types'
import { ROLES } from './i18n'

/** Jobs we already know a good emoji and the usual spoken words for. Order matters: the first match wins. */
const KNOWN: { label: string; emoji: string; words: string }[] = [
  { label: 'Gardener', emoji: '🌱', words: 'gardener|gardening|garden|maali|mali|thottakaran|plants?' },
  { label: 'Watchman', emoji: '💂', words: 'watchman|security guard|security|guard|chowkidar|kaavalkaran' },
  { label: 'Nanny', emoji: '👶', words: 'nanny|baby ?sitter|ayah|aaya|baby' },
  { label: 'Caretaker', emoji: '🧓', words: 'care ?taker|care ?giver|attendant|elder care' },
  { label: 'Nurse', emoji: '🩺', words: 'nurse|nursing' },
  { label: 'Tutor', emoji: '📚', words: 'tutor|tuition(?: teacher| sir| miss)?|teacher' },
  { label: 'Car cleaner', emoji: '🚿', words: 'car ?(?:cleaner|wash(?:er)?|cleaning)' },
  { label: 'Dog walker', emoji: '🐕', words: 'dog ?walker|dog|pet ?sitter' },
  { label: 'Water can', emoji: '💧', words: 'water ?(?:can|man|wala|supplier)|can ?water|water' },
  { label: 'Gas delivery', emoji: '🔥', words: 'gas(?: cylinder| delivery| man| wala)?|cylinder' },
  { label: 'Flower seller', emoji: '🌸', words: 'flower(?: seller| lady| man| wala)?|flowers|poo(?:kaari|kaaran)?' },
  { label: 'Vegetable seller', emoji: '🥬', words: 'vegetable(?: seller| vendor| man| wala)?|vegetables|sabzi ?wala|kaai ?kari' },
  { label: 'Garbage collector', emoji: '🗑️', words: 'garbage(?: collector| man| wala)?|kuppai|kachra(?: wala)?|trash' },
  { label: 'Plumber', emoji: '🔧', words: 'plumber|plumbing' },
  { label: 'Electrician', emoji: '💡', words: 'electrician' },
  { label: 'Tailor', emoji: '🧵', words: 'tailor|darzi' },
  { label: 'Yoga teacher', emoji: '🧘', words: 'yoga(?: teacher| sir| miss)?' },
  { label: 'Physiotherapist', emoji: '💪', words: 'physio(?:therapist)?' },
  { label: 'Priest', emoji: '🙏', words: 'priest|pandit|poojari|pujari|iyer' },
  { label: 'Carpenter', emoji: '🪚', words: 'carpenter' },
  { label: 'Painter', emoji: '🎨', words: 'painter' },
  { label: 'Helper', emoji: '🙂', words: 'helper' },
]

/** Emoji offered in the picker; any other emoji can be typed or pasted. */
export const EMOJI_CHOICES = ['🌱', '💂', '👶', '🧓', '🩺', '📚', '🚿', '🐕', '💧', '🔥', '🌸', '🥬', '🗑️', '🔧', '💡', '🧵', '🧘', '💪', '🙏', '🪚', '🎨', '🛒', '🧺', '🍼', '🚲', '🛵', '📦', '🏠', '🐄', '🥚', '🍞', '🧽', '🪴', '🎹', '⚽', '⭐']

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const known = (label: string) => KNOWN.find((k) => k.label.toLowerCase() === label.trim().toLowerCase() || new RegExp(`^(?:${k.words})$`, 'i').test(label.trim()))

/** Person words safe to read as a job in "Mani is my gardener" (never thing words like water, gas or flowers). */
export const JOB_NOUNS = 'gardener|maali|mali|watchman|security guard|guard|chowkidar|nanny|baby ?sitter|ayah|aaya|care ?taker|care ?giver|attendant|nurse|tutor|tuition (?:teacher|sir|miss)|teacher|car ?(?:cleaner|washer)|dog ?walker|pet ?sitter|water ?(?:can|man|wala|supplier)|gas ?(?:man|wala)|flower ?(?:seller|lady|man|wala)|vegetable ?(?:seller|vendor|man|wala)|sabzi ?wala|garbage ?(?:collector|man|wala)|kachra ?wala|plumber|electrician|tailor|darzi|yoga (?:teacher|sir|miss)|physio(?:therapist)?|priest|pandit|poojari|pujari|carpenter|painter|helper'

/** A good emoji for a job name, or a plain star when we have no idea. */
export const guessEmoji = (label: string) => known(label)?.emoji ?? KNOWN.find((k) => new RegExp(`\\b(?:${k.words})\\b`, 'i').test(label))?.emoji ?? '⭐'

/** The first emoji (one visible character) in whatever was typed or pasted. */
export function firstEmoji(text: string): string {
  type Seg = new (l?: string, o?: { granularity: 'grapheme' }) => { segment: (t: string) => Iterable<{ segment: string }> }
  const S = (Intl as unknown as { Segmenter?: Seg }).Segmenter
  const seg = S ? [...new S(undefined, { granularity: 'grapheme' }).segment(text.trim())].map((s) => s.segment) : [...text.trim()]
  return seg.find((g) => /\p{Extended_Pictographic}/u.test(g)) ?? ''
}

/** "gardener" as it was said -> a tidy custom job. Plain "helper" stays the built-in Helper (no custom job). */
export function jobFromWord(word: string): CustomJob | undefined {
  const w = word.trim().replace(/\s+/g, ' ')
  if (!w) return undefined
  const k = known(w) ?? KNOWN.find((x) => new RegExp(`^(?:${x.words})$`, 'i').test(w))
  if (k?.label === 'Helper') return undefined
  if (k) return { label: k.label, emoji: k.emoji }
  return { label: w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(), emoji: guessEmoji(w) }
}

export const cleanJob = (label: string, emoji: string): CustomJob => ({ label: label.trim().replace(/\s+/g, ' ').slice(0, 24), emoji: firstEmoji(emoji) || guessEmoji(label) })

/** What to call this person's job on screen. */
export const jobLabel = (h: Pick<Helper, 'role' | 'job'>) => (h.job?.label.trim() ? h.job.label : ROLES[h.role].label)
export const jobEmoji = (h: Pick<Helper, 'role' | 'job'>) => (h.job?.emoji ? h.job.emoji : ROLES[h.role].emoji)

/** Words that point at a person with a custom job when their name is not said: "gardener, come on Sunday". */
export function customJobWords(job: CustomJob): string {
  const label = job.label.trim().toLowerCase()
  const k = known(label)
  const own = label.split(/\s+/).filter((w) => w.length > 2).map(esc)
  return [...(k ? [k.words] : []), esc(label), ...(own.length === 1 ? [`${own[0]}s?`] : [])].join('|')
}

/** Custom jobs this home has used: saved ones first, then any on a person. */
export function homeJobs(helpers: Helper[], jobs: CustomJob[] = []): CustomJob[] {
  const out: CustomJob[] = []
  for (const j of [...jobs, ...helpers.map((h) => h.job)]) {
    if (j?.label.trim() && !out.some((o) => o.label.toLowerCase() === j.label.trim().toLowerCase())) out.push(j)
  }
  return out
}

/** Keep a custom job in the home's list so it is offered next time. */
export function rememberJob(s: State, job?: CustomJob): State {
  if (!job?.label.trim() || (s.settings.jobs ?? []).some((j) => j.label.toLowerCase() === job.label.toLowerCase())) return s
  return { ...s, settings: { ...s.settings, jobs: [...(s.settings.jobs ?? []), job] } }
}
