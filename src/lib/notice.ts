/**
 * Thinking past the sentence.
 *
 * 1. noticeForgotten: "We're away Friday to Sunday" names four helpers, but the
 *    household has five. The fifth one is offered as a suggestion, never added
 *    on its own: milk / paper / ironing are paused, monthly staff get paid leave.
 * 2. impactOf: what one sentence changed, in plain numbers - people, languages,
 *    and how much the month's bills go down (or up) because of it.
 *
 * Both are pure functions over the cards, so they work the same for the offline
 * parser and for Claude, and they are tested in scripts/test-parser.mjs.
 */
import type { Action, Draft, Helper } from './types'
import { addDays, daysInMonth, findDates, fromIso, iso } from './dates'
import { composeMessage, enDates } from './i18n'

/** "We" (or the Tamil, Hindi, Kannada "we") plus being away. A thing kept "away from the sun" is not the family leaving. */
const WE_AWAY = new RegExp(
  [
    String.raw`\b(?:we|we're|we are|we'll|we will|we'll be|we will be|naanga|naama|naam|hum|ham|naavu|family)\b[^.?!]{0,40}?\b(?:away|out of (?:town|station|city)|not (?:at )?home|travell?ing|on (?:a )?(?:trip|vacation|holiday)|going (?:to|out of)|leaving (?:for|town))\b`,
    String.raw`\bout of (?:town|station)\b`,
    String.raw`\booru\s*(?:la|ku|kku)\s*(?:irukka\s*maatom|illa|poroam|porom|pogirom|porohm)\b`,
    String.raw`\bveet(?:t)?(?:la|il)\s*(?:irukka\s*maatom|illa)\b`,
    String.raw`\bghar\s*(?:pe|par|mein)\s*(?:nahi|nahin)\b`,
    String.raw`\b(?:bahar|gaon|village)\s*(?:ja\s*rahe|jaa\s*rahe|jayenge|jaenge)\b`,
    String.raw`\b(?:oorige|ooralli)\s*(?:hogtha|hogta|hogthivi|hogtivi|illa|iralla|irolla)\w*\b`,
    String.raw`\bmane(?:yalli|alli|le)?\s*(?:irolla|iralla|illa)\b`,
  ].join('|'),
  'i',
)

export interface Notice {
  id: string
  helperId: string
  action: Action
  /** "You're away from Friday to Sunday. Lakshmi wasn't mentioned." */
  text: string
  /** What tapping Yes adds, short: "paid leave", "no milk". */
  offer: string
}

/** The dates the household is away: the date said closest to the "we're away" words. */
function awayDates(said: string): string[] | null {
  const m = WE_AWAY.exec(said)
  if (!m) return null
  const found = findDates(said)
  if (!found.length) return null
  const at = m.index
  const near = [...found].sort((a, b) => Math.abs(a.index - at) - Math.abs(b.index - at))[0]
  // "From the 20th we are on vacation till the 27th": the two days said apart make one stretch.
  const i = found.indexOf(near)
  const isEnd = (k: number) => k > 0 && k < found.length && /\b(?:till|until|upto|up to|to|varai|tak)\s*$/i.test(said.slice(Math.max(0, found[k].index - 8), found[k].index))
  const [from, to] = isEnd(i) ? [found[i - 1], near] : isEnd(i + 1) ? [near, found[i + 1]] : [near, near]
  if (from !== to && from.dates.length && to.dates.length) {
    const out: string[] = []
    for (let d = fromIso(from.dates[0]); iso(d) <= to.dates[to.dates.length - 1] && out.length < 62; d = addDays(d, 1)) out.push(iso(d))
    if (out.length) return out
  }
  return near.dates.length ? near.dates : null
}

function offerFor(h: Helper): { action: Omit<Action, 'dates'>; offer: string } {
  if (h.pay.kind === 'monthly') return { action: { type: 'leave', paid: true }, offer: 'paid leave' }
  if (h.role === 'milkman') return { action: { type: 'pause' }, offer: 'no milk' }
  if (h.role === 'paper') return { action: { type: 'pause' }, offer: 'no paper' }
  if (h.role === 'press') return { action: { type: 'pause' }, offer: 'no clothes' }
  return { action: { type: 'pause' }, offer: 'no need to come' }
}

/**
 * Helpers the sentence did not cover while the family is away.
 * `skip` holds helpers the user already answered for (removed a card, or said No).
 */
export function noticeForgotten(said: string, drafts: Draft[], helpers: Helper[], skip: Iterable<string> = []): Notice[] {
  const dates = awayDates(said)
  if (!dates) return []
  const covered = new Set([...drafts.map((d) => d.helperId), ...skip])
  const when = enDates(dates)
  return helpers
    .filter((h) => !covered.has(h.id))
    .map((h) => {
      const o = offerFor(h)
      return {
        id: `notice-${h.id}-${dates[0]}`,
        helperId: h.id,
        action: { ...o.action, dates },
        text: `You're away ${when}. ${h.name} wasn't mentioned.`,
        offer: o.offer,
      }
    })
}

/** The card a suggestion becomes when the user says yes: verified wording in both languages. */
export function draftFromNotice(n: Notice, h: Helper): Draft {
  return { helperId: h.id, actions: [n.action], en: composeMessage(h, [n.action], 'en'), native: composeMessage(h, [n.action], h.lang), confidence: 0.9, translated: 'template' }
}

export interface Impact {
  people: number
  languages: number
  /** Rupees off the bills (pauses and unpaid leave). */
  saved: number
  /** Rupees added (extra packets). */
  added: number
  /** Advances recorded. */
  advance: number
  /** Helper-days that changed: paused, on leave, or with extras. */
  days: number
}

/** What one sentence changes, from the cards about to be sent (or just sent). */
export function impactOf(cards: { helperId: string; actions?: Action[] }[], helpers: Helper[]): Impact {
  const H = new Map(helpers.map((h) => [h.id, h]))
  const people = new Set(cards.map((c) => c.helperId).filter((id) => H.has(id)))
  const langs = new Set([...people].map((id) => H.get(id)!.lang))
  let saved = 0, added = 0, advance = 0, days = 0
  for (const c of cards) {
    const h = H.get(c.helperId)
    if (!h) continue
    for (const a of c.actions ?? []) {
      const n = a.dates.length
      if (a.type === 'advance') { advance += a.amount ?? 0; continue }
      // A monthly salary is paid for a day off unless it is unpaid leave, so only those change the bill.
      if (h.pay.kind !== 'monthly' && (a.type === 'pause' || a.type === 'leave')) {
        days += n
        // Fewer packets delivered. (Ironing is paid per piece, so a pause has no fixed saving.)
        if (h.pay.kind === 'perUnit') saved += h.pay.unitPrice * h.pay.defaultQty * n
      } else if (a.type === 'leave' || a.type === 'pause') {
        days += n
        if (a.paid === false && h.pay.kind === 'monthly') {
          for (const d of a.dates) {
            const x = fromIso(d)
            saved += h.pay.amount / daysInMonth(x.getFullYear(), x.getMonth())
          }
        }
      } else if (a.type === 'extra') {
        days += Math.max(1, n)
        if (h.pay.kind === 'perUnit') added += h.pay.unitPrice * (a.qty ?? 0) * Math.max(1, n)
      }
    }
  }
  return { people: people.size, languages: langs.size, saved: Math.round(saved), added: Math.round(added), advance, days }
}

/** "₹1,204" in Indian grouping. */
export const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`
