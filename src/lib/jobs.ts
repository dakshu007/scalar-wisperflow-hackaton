/**
 * Jobs: the six built-in ones plus any job the family makes up, each with its own emoji.
 * "Mani is my gardener" becomes a Gardener with a plant; the form lets you type any job and pick any emoji.
 */
import type { CustomJob, Helper, State } from './types'
import { ROLES } from './i18n'

/**
 * Jobs we already know a good emoji for. Order matters: the first match wins.
 * `words` is everything that suggests the job (used to name it and to pick the emoji).
 * `who` is only the words that mean the person ("gardener", never "garden" or "plants"): these alone may point a
 * spoken sentence at them, so "Lakshmi, water the plants" stays Lakshmi's note when the home also has a gardener.
 */
const KNOWN: { label: string; emoji: string; words: string; who: string }[] = [
  { label: 'Gardener', emoji: '🌱', words: 'gardener|gardening|garden|maali|mali|thottakaran|plants?', who: 'gardener|maali|mali|thottakaran' },
  { label: 'Watchman', emoji: '💂', words: 'watchman|security guard|security|guard|chowkidar|kaavalkaran', who: 'watchman|security guard|security|guard|chowkidar|kaavalkaran' },
  { label: 'Nanny', emoji: '👶', words: 'nanny|baby ?sitter|ayah|aaya|baby', who: 'nanny|baby ?sitter|ayah|aaya' },
  { label: 'Caretaker', emoji: '🧓', words: 'care ?taker|care ?giver|attendant|elder care', who: 'care ?taker|care ?giver|attendant' },
  { label: 'Nurse', emoji: '🩺', words: 'nurse|nursing', who: 'nurse' },
  { label: 'Tutor', emoji: '📚', words: 'tutor|tuition(?: teacher| sir| miss)?|teacher', who: 'tutor|tuition (?:teacher|sir|miss)' },
  { label: 'Car cleaner', emoji: '🚿', words: 'car ?(?:cleaner|wash(?:er)?|cleaning)', who: 'car ?(?:cleaner|washer)' },
  { label: 'Dog walker', emoji: '🐕', words: 'dog ?walker|dog|pet ?sitter', who: 'dog ?walker|pet ?sitter' },
  { label: 'Water can', emoji: '💧', words: 'water ?(?:can|man|wala|supplier)|can ?water|water', who: 'water ?(?:can|man|wala|supplier)|can ?water' },
  { label: 'Gas delivery', emoji: '🔥', words: 'gas(?: cylinder| delivery| man| wala)?|cylinder', who: 'gas ?(?:cylinder|delivery|man|wala)' },
  { label: 'Flower seller', emoji: '🌸', words: 'flower(?: seller| lady| man| wala)?|flowers|poo(?:kaari|kaaran)?', who: 'flower ?(?:seller|lady|man|wala)|poo(?:kaari|kaaran)' },
  { label: 'Vegetable seller', emoji: '🥬', words: 'vegetable(?: seller| vendor| man| wala)?|vegetables|sabzi ?wala|kaai ?kari', who: 'vegetable ?(?:seller|vendor|man|wala)|sabzi ?wala' },
  { label: 'Garbage collector', emoji: '🗑️', words: 'garbage(?: collector| man| wala)?|kuppai|kachra(?: wala)?|trash', who: 'garbage ?(?:collector|man|wala)|kachra ?wala' },
  { label: 'Plumber', emoji: '🔧', words: 'plumber|plumbing', who: 'plumber' },
  { label: 'Electrician', emoji: '💡', words: 'electrician', who: 'electrician' },
  { label: 'Tailor', emoji: '🧵', words: 'tailor|darzi', who: 'tailor|darzi' },
  { label: 'Yoga teacher', emoji: '🧘', words: 'yoga(?: teacher| sir| miss)?', who: 'yoga (?:teacher|sir|miss)' },
  { label: 'Physiotherapist', emoji: '💪', words: 'physio(?:therapist)?', who: 'physio(?:therapist)?' },
  { label: 'Priest', emoji: '🙏', words: 'priest|pandit|poojari|pujari|iyer', who: 'priest|pandit|poojari|pujari' },
  { label: 'Carpenter', emoji: '🪚', words: 'carpenter', who: 'carpenter' },
  { label: 'Painter', emoji: '🎨', words: 'painter', who: 'painter' },
  { label: 'Helper', emoji: '🙂', words: 'helper', who: 'helper' },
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

// Words that already mean one of the six built-in jobs, or are too common to be a way of calling someone.
const NOT_A_CALL = /^(?:cook|cooking|maid|bai|driver|car|milk|milkman|paper|newspaper|press|iron|ironing|clothes|help|home|house|work|job|the|and|for|man|boy|girl|lady|sir|day|one|all|new|old)$/

/** Words that point at a person with a custom job when their name is not said: "gardener, come on Sunday". */
export function customJobWords(job: CustomJob): string {
  const label = job.label.trim().toLowerCase().replace(/\s+/g, ' ')
  const k = known(label)
  // The job's own name counts when it is a real word of its own: not one letter, and not a built-in job's word.
  const own = label.length >= 3 && !NOT_A_CALL.test(label) ? [/^[a-z]+$/.test(label) ? `${esc(label)}s?` : esc(label)] : []
  const all = [...(k ? [k.who] : []), ...own]
  return all.length ? all.join('|') : '(?!)'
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
