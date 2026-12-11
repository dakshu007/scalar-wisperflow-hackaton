/**
 * The live "try it here" block on the landing page.
 *
 * It runs the same offline engine that ships in the app (the parser, the checked wording,
 * the receipt, Ask your home) against a copy of the sample household that lives only in
 * memory. Nothing is saved, nothing is sent, no key, no network.
 */
import type { Clarification, Draft, Helper, State } from '../../lib/types'
import { demoState } from '../../lib/seed'
import { parseOffline } from '../../lib/parser'
import { answerQuestion } from '../../lib/ask'
import { draftFromNotice, impactOf, noticeAll, type Impact, type Notice } from '../../lib/notice'
import { looksLikeAddPeople, parsePeopleOffline, type NewPerson } from '../../lib/people'
import { factToRemember, readsAsInstruction } from '../../lib/memory'
import { plainRemind, reminderTime, clockText } from '../../lib/reminders'

export interface Card { helper: Helper; draft: Draft; added?: boolean }

export type Outcome =
  | { kind: 'notes'; said: string; cards: Card[]; notices: { notice: Notice; helper: Helper }[]; asks: Clarification[]; impact: Impact; ms: number; remindAt?: string }
  | { kind: 'answer'; said: string; text: string; ms: number }
  | { kind: 'people'; said: string; people: NewPerson[]; ms: number }
  | { kind: 'fact'; said: string; text: string; ms: number }
  | { kind: 'reminder'; said: string; text: string; ms: number }
  | { kind: 'none'; said: string; ms: number }

/** A fresh sample home for every visit: Sunita, Ramesh, Raju, Lakshmi and Manoj, with a believable month so far. */
export const sampleHome = (): State => demoState()

/** What Unisay does with one sentence. Same order of questions as the app asks itself. */
export function understand(text: string, home: State): Outcome {
  const t0 = performance.now()
  let said = text.replace(/\s+/g, ' ').trim()
  const done = () => Math.max(1, Math.round(performance.now() - t0))
  if (!said) return { kind: 'none', said, ms: 0 }
  const helpers = home.helpers

  // "Remind me at 6 pm to pay the milk bill": rings the family's own phone, nobody is messaged.
  const rem = reminderTime(said)
  if (rem?.self) return { kind: 'reminder', said, text: `In the app your phone rings at ${clockText(rem.at)}: ${rem.rest}`, ms: done() }
  let remindAt: string | undefined
  if (rem) { said = rem.rest; remindAt = clockText(rem.at) }
  else said = plainRemind(said)

  // "Remember that Sunita is vegetarian": a fact about the home, not a note.
  const fact = factToRemember(said)
  if (fact !== null) {
    if (readsAsInstruction(fact, helpers)) said = fact
    else return { kind: 'fact', said: text.trim(), text: fact, ms: done() }
  }

  // A question is answered from the records and never sent to anyone.
  const asked = answerQuestion(said, home)
  if (asked) return { kind: 'answer', said: text.trim(), text: asked.text, ms: done() }

  // "Kamala is our new maid, she speaks Kannada": that adds a person.
  if (looksLikeAddPeople(said, helpers)) {
    const people = parsePeopleOffline(said)
    return people.length ? { kind: 'people', said: text.trim(), people, ms: done() } : { kind: 'none', said: text.trim(), ms: done() }
  }

  const { drafts, clarifications } = parseOffline(said, helpers)
  const cards: Card[] = drafts.flatMap((draft) => {
    const helper = helpers.find((h) => h.id === draft.helperId)
    return helper ? [{ helper, draft }] : []
  })
  const notices = noticeAll(said, drafts, home).flatMap((notice) => {
    const helper = helpers.find((h) => h.id === notice.helperId)
    return helper ? [{ notice, helper }] : []
  })
  if (!cards.length && !clarifications.length && !notices.length) return { kind: 'none', said: text.trim(), ms: done() }
  return { kind: 'notes', said: text.trim(), cards, notices, asks: clarifications, impact: impactOf(drafts, helpers), ms: done(), remindAt }
}

/** "Add paid leave" on a suggestion: the same card the app adds, with the receipt worked out again. */
export function accept(o: Extract<Outcome, { kind: 'notes' }>, id: string, home: State): Extract<Outcome, { kind: 'notes' }> {
  const hit = o.notices.find((n) => n.notice.id === id)
  if (!hit || !hit.notice.action) return o
  const cards = [...o.cards, { helper: hit.helper, draft: draftFromNotice(hit.notice, hit.helper), added: true }]
  return { ...o, cards, notices: o.notices.filter((n) => n.notice.id !== id), impact: impactOf(cards.map((c) => c.draft), home.helpers) }
}
