/**
 * The core loop, available from every screen:
 *   speak or type → understand (AI or offline) → review per person → send.
 */
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Clarification, Draft, Helper } from '../../lib/types'
import { getState, setState, uid, useStore } from '../../lib/store'
import { answerQuestion, type Answer } from '../../lib/ask'
import { looksLikeAddPeople, understandPeople, type NewPerson } from '../../lib/people'
import { HELPER_COLORS } from '../../lib/seed'
import { cleanJob, rememberJob } from '../../lib/jobs'
import { parseOffline } from '../../lib/parser'
import { hasAI, parseWithAI, translateText } from '../../lib/ai'
import { brainLabel } from '../../lib/brain'
import { chime, useVoice } from '../../lib/speech'
import { sendDrafts, undoSend } from '../../lib/actions'
import { factToRemember, readsAsInstruction, remember } from '../../lib/memory'
import { paymentSaid, recordPayment, undoPayment } from '../../lib/payment'
import { clockText, plainRemind, reminderTime, scheduleReminder } from '../../lib/reminders'
import { haptic } from '../../lib/native'
import { play, recordVoices, stopPlayback } from '../../lib/voice'
import { useToast } from '../ui/kit'
import { VoiceOverlay } from './VoiceOverlay'
import { ReviewSheet, type Understood } from './ReviewSheet'
import { AddPeopleSheet } from './AddPeopleSheet'
import { AnswerSheet } from './AnswerSheet'
import { HoldLayer } from './HoldLayer'

export type Phase = 'idle' | 'listening' | 'thinking' | 'error'

/**
 * 'people' = the next thing said names who helps at home, even when the household already has people.
 * 'ask' = the next thing said is a question for the Ask tab (the chat), not a note.
 */
export type Mode = 'auto' | 'people' | 'ask'

/** How long a pause after words ends a hands-free listen: naming people takes thinking (whose pay was it?). */
const GAP: Record<Mode, number> = { auto: 2500, people: 4000, ask: 2500 }

interface FlowApi {
  talk: (mode?: Mode) => void
  /** Hold the talk button: the choices appear. Nothing listens yet. */
  holdStart: () => void
  /** The finger came off: on a choice, listening starts for that choice; on nothing, nothing happens. */
  holdEnd: (onto: Mode | null) => void
  /** While held: the choice under the finger, for its highlight. */
  holdHover: (m: Mode | null) => void
  /** What the live listen is for. */
  listenMode: Mode
  /** The talk button is held and the choices are showing (the microphone is off). */
  holding: boolean
  understand: (text: string, mode?: Mode) => Promise<void>
  /** Open the review sheet with notes prepared elsewhere (the Ask chat). Nothing is sent until Send is tapped. */
  review: (drafts: Draft[], said: string, onSent?: () => void) => void
  /** Called with the manual "add a person" form opener by screens that have one. */
  onManualAdd: (fn: (() => void) | null) => void
  phase: Phase
}

const FlowCtx = createContext<FlowApi>({ talk: () => {}, holdStart: () => {}, holdEnd: () => {}, holdHover: () => {}, listenMode: 'auto', holding: false, understand: async () => {}, review: () => {}, onManualAdd: () => {}, phase: 'idle' })
export const useFlow = () => useContext(FlowCtx)

const HEARING_TROUBLE = 'Sorry, I couldn’t hear that. Come a little closer to the phone and try again.'

export function FlowProvider({ children }: { children: ReactNode }) {
  const helpers = useStore((s) => s.helpers)
  const lang = useStore((s) => s.settings.recogLang)
  const voice = useVoice({ lang })
  // The listener changes on every sound level; the actions below read it through this, so they (and every screen that uses them) stay the same.
  const vr = useRef(voice)
  vr.current = voice
  /** While the talk button is held: the choice under the finger. */
  const [hot, setHot] = useState<Mode | null>(null)
  const toast = useToast()

  const [phase, setPhase] = useState<Phase>('idle')
  const [overlay, setOverlay] = useState(false)
  const [error, setError] = useState('')
  const [said, setSaid] = useState('')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [clar, setClar] = useState<Clarification[]>([])
  const [review, setReview] = useState(false)
  const [via, setVia] = useState<Understood | null>(null)
  const [people, setPeople] = useState<NewPerson[]>([])
  const [adding, setAdding] = useState(false)
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [asking, setAsking] = useState(false)
  const mode = useRef<Mode>('auto')
  const [listenMode, setListenMode] = useState<Mode>('auto')
  const [holding, setHolding] = useState(false)
  const nav = useNavigate()
  const manualAdd = useRef<(() => void) | null>(null)
  const busy = useRef(false)
  /** Which "understand" is the live one. Cancel moves it on, so a slow answer to a cancelled sentence opens nothing. */
  const run = useRef(0)
  /** Which listen is the live one. Cancel and "Type instead" move it on, so the listen they ended reports nothing. */
  const hearing = useRef(0)
  const afterSend = useRef<(() => void) | null>(null)
  /** "Remind Sunita at 5 pm ...": the time the phone should say "send it now". */
  const [remindAt, setRemindAt] = useState<Date | null>(null)

  const understand = useCallback(async (text: string, as?: Mode) => {
    let clean = text.trim()
    if (!clean || busy.current) return
    busy.current = true
    const mine = ++run.current
    const stale = () => mine !== run.current
    setSaid(clean)
    setPhase('thinking')
    const started = Date.now()
    const how1 = as ?? mode.current
    mode.current = 'auto' // "add people" applies to the one thing said right after asking for it
    setListenMode('auto')
    afterSend.current = null
    setRemindAt(null)
    try {
    // "Remind Sunita at 5 pm to switch on the motor": the note is made now, the phone rings at 5.
    const rem = how1 === 'people' ? null : reminderTime(clean)
    if (rem?.self) {
      const ok = await scheduleReminder(rem.at, 'Unisay reminder', rem.rest)
      setPhase('idle')
      setOverlay(false)
      haptic(ok ? 'success' : 'light')
      toast(ok ? `I will remind you at ${clockText(rem.at)}: ${rem.rest}` : 'Reminders at a set time work in the Android app, with notifications allowed.', { ms: 5200 })
      if (ok) void play(`Okay. I will remind you at ${clockText(rem.at)}.`, 'en')
      return
    }
    if (rem) { clean = rem.rest; setRemindAt(rem.at) }
    else if (how1 !== 'people') clean = plainRemind(clean)
    // "Remember that Sunita is vegetarian": a fact about the home, kept on this phone. Nobody is messaged.
    const fact = how1 === 'people' ? null : factToRemember(clean)
    // "Don't forget that Lakshmi has leave on Friday" is said like a fact, but Lakshmi must be told: it goes on as a note.
    const toSend = fact !== null && readsAsInstruction(fact, helpers)
    if (toSend && fact) clean = fact
    if (fact && !toSend) {
      const isNew = remember(fact)
      setPhase('idle')
      setOverlay(false)
      haptic('success')
      toast(isNew ? `I'll remember: ${fact}` : `I already know: ${fact}`, { ms: 4200 })
      void play(isNew ? `Okay. I will remember that ${fact}.` : `I already know that ${fact}.`, 'en')
      return
    }
    // "I paid Kumar 7000" / "Sunita ku 5k kuduthen": money already handed over. Written in the ledger; nobody is messaged.
    const paid = how1 === 'people' ? null : paymentSaid(clean, helpers)
    if (paid) {
      const done = recordPayment(paid)
      setPhase('idle')
      setOverlay(false)
      haptic('success')
      toast(done.text, { ms: 6000, ...(done.entryId ? { action: { label: 'Undo', run: () => { undoPayment(done.entryId); toast('Payment taken off. The bill is back.') } } } : {}) })
      void play(done.text, 'en')
      return
    }
    // "How much do I owe Sunita?" is a question for Unisay, answered from the home's records - never a note to Sunita.
    const asked = how1 === 'people' ? null : answerQuestion(clean, getState())
    if (asked) {
      await new Promise((res) => setTimeout(res, Math.max(0, 500 - (Date.now() - started))))
      if (stale()) return
      setAnswer(asked)
      setPhase('idle')
      setOverlay(false)
      setAsking(true)
      haptic('medium')
      void play(asked.text, 'en')
      return
    }
    // "Sunita is my cook, she speaks Bengali": that names people, it doesn't instruct them.
    if (how1 === 'people' || looksLikeAddPeople(clean, helpers)) {
      // The name is read before the call: a slow answer flips the label to the faster model for the NEXT call.
      const label = brainLabel()
      const r = await understandPeople(clean)
      await new Promise((res) => setTimeout(res, Math.max(0, 700 - (Date.now() - started))))
      if (stale()) return
      setPeople(r.people)
      setVia({ by: r.by, name: label, ms: Date.now() - started })
      setPhase('idle')
      setOverlay(false)
      setAdding(true)
      haptic('medium')
      return
    }
    const t0 = performance.now()
    let result
    let how: Understood
    if (hasAI()) {
      // The name is read before the call: after a slow answer the next call uses a faster model, and the line must name the one that was asked.
      const brain = brainLabel()
      try {
        result = await parseWithAI(clean, helpers)
        how = { by: 'ai', name: brain, ms: performance.now() - t0 }
        // The AI answered, but with nothing to send and nothing to ask: the phone's own reader gets a try before "Nothing to send yet".
        if (!result.drafts.length && !result.clarifications.length) {
          const t1 = performance.now()
          const own = parseOffline(clean, helpers)
          if (own.drafts.length || own.clarifications.length) { result = own; how = { by: 'phone', ms: performance.now() - t1 } }
        }
      } catch (e) {
        console.warn(e)
        const t1 = performance.now()
        result = parseOffline(clean, helpers)
        how = { by: 'fallback', name: brain, ms: performance.now() - t1 }
      }
    } else {
      result = parseOffline(clean, helpers)
      how = { by: 'phone', ms: performance.now() - t0 }
    }
    if (stale()) return
    setVia(how)
    // Free-text notes without a verified template get a translation pass.
    // The AI just failed to answer: the translation does not wait for it a second time, the free service is asked at once.
    const skipAI = how.by === 'fallback'
    const filled = await Promise.all(result.drafts.map(async (d) => {
      if (d.native) return d
      const h = helpers.find((x) => x.id === d.helperId)!
      const t = await translateText(d.en, h.lang, skipAI)
      return t ? { ...d, native: t.text, translated: t.via } : d
    }))
    await new Promise((r) => setTimeout(r, Math.max(0, 700 - (Date.now() - started))))
    if (stale()) return
    setDrafts(filled)
    setClar(result.clarifications)
    setPhase('idle')
    setOverlay(false)
    setReview(true)
    haptic('medium')
    } catch (e) {
      // Whatever went wrong, the mic and the box must work again.
      console.warn(e)
      if (stale()) return
      setPhase('idle')
      setOverlay(false)
      toast('Sorry, that didn’t work. Please say it again.')
    } finally {
      // A cancelled run must not unlock the door for the run that came after it.
      if (!stale()) busy.current = false
    }
  }, [helpers, toast])

  const talk = useCallback(async (as: Mode = 'auto') => {
    if (vr.current.listening) {
      vr.current.stop()
      return
    }
    // A sentence is being understood (typed, or the last one spoken): a second listen now would only get in its way.
    if (busy.current) return
    mode.current = as
    setListenMode(as)
    haptic('medium')
    setError('')
    setOverlay(true)
    setPhase('listening')
    const me = ++hearing.current
    const r = await vr.current.start({ gap: GAP[as] })
    // Cancel or "Type instead" ended this listen: say nothing about it (no "I couldn't hear that" after Cancel).
    if (me !== hearing.current) return
    if (r.error === 'mic-denied' || r.error === 'not-allowed') {
      setPhase('error')
      setError('Unisay needs the microphone. Allow it in settings, or type instead.')
      return
    }
    if (r.error === 'no-recognition') {
      setPhase('error')
      setError('Speech recognition isn’t available here. Type your note instead.')
      return
    }
    if (r.error === 'strong-failed') {
      setPhase('error')
      setError('The stronger listener did not answer. Tap the mic again: this time the phone listens by itself.')
      return
    }
    if (!r.transcript.trim() && (r.error === 'network' || r.error === 'audio-capture')) {
      // The browser's listener said why it heard nothing: say that, not "come a little closer".
      setPhase('error')
      setError(r.error === 'network' ? 'Listening needs the internet in this browser. Type it here instead.' : 'No microphone was found. Type your note instead.')
      return
    }
    if (!r.transcript.trim()) {
      setPhase('error')
      setError(HEARING_TROUBLE)
      void play(HEARING_TROUBLE, 'en')
      return
    }
    // A question for the chat: it is asked on the Ask tab, which answers out loud.
    if (mode.current === 'ask') {
      mode.current = 'auto'
      setListenMode('auto')
      setPhase('idle')
      setOverlay(false)
      nav('/app/ask', { replace: true, state: { ask: r.transcript.trim(), at: Date.now() } })
      return
    }
    await understand(r.transcript)
  }, [understand, nav])

  // Holding only shows the choices. The microphone starts after the finger comes off a choice, never before.
  const holdStart = useCallback(() => {
    if (vr.current.listening || busy.current) return
    setHot(null)
    setHolding(true)
  }, [])
  const holdEnd = useCallback((onto: Mode | null) => {
    setHolding(false)
    setHot(null)
    if (onto) void talk(onto)
  }, [talk])

  const closeOverlay = useCallback(() => {
    mode.current = 'auto'
    setListenMode('auto')
    setHolding(false)
    hearing.current++
    vr.current.cancel()
    // Cancel means cancel: whatever is still being understood is dropped, and the next sentence can start at once.
    run.current++
    busy.current = false
    setOverlay(false)
    setPhase('idle')
  }, [])

  const sending = useRef(false)
  const send = useCallback(() => {
    // A second tap (or a spoken "yes" landing with a tap) must not send the same notes again.
    if (!drafts.length || sending.current) return
    sending.current = true
    setTimeout(() => { sending.current = false }, 900)
    const ids = sendDrafts(drafts, said)
    void recordVoices(ids.messageIds)
    haptic('success')
    chime()
    setReview(false)
    const names = drafts.map((d) => helpers.find((h) => h.id === d.helperId)?.name).filter(Boolean)
    toast(`Sent to ${names.join(', ')}`, {
      ms: 10000,
      action: { label: 'Undo', run: () => { undoSend(ids); toast('Unsent. Nothing was recorded.') } },
    })
    if (remindAt) {
      const at = remindAt
      const who = names.join(', ')
      void scheduleReminder(at, `Time to send ${who}'s note`, drafts.map((d) => d.en).join(' ')).then((ok) => {
        toast(ok ? `Ready. I will remind you at ${clockText(at)} to send it on WhatsApp.` : `Ready for ${who}. A reminder at ${clockText(at)} needs the Android app with notifications allowed.`, { ms: 6000 })
      })
      setRemindAt(null)
    }
    setDrafts([])
    setClar([])
    afterSend.current?.()
    afterSend.current = null
  }, [drafts, said, helpers, toast, remindAt])

  const reviewNotes = useCallback((notes: Draft[], about: string, onSent?: () => void) => {
    const known = notes.filter((d) => getState().helpers.some((h) => h.id === d.helperId))
    if (!known.length || busy.current) return
    setSaid(about)
    setVia(null)
    setRemindAt(null)
    setDrafts(known)
    setClar([])
    afterSend.current = onSent ?? null
    setReview(true)
    haptic('medium')
    // A note that came without its translation gets one now, as a spoken instruction would.
    known.filter((d) => !d.native).forEach((d) => {
      const h = getState().helpers.find((x) => x.id === d.helperId)!
      void translateText(d.en, h.lang).then((t) => t && setDrafts((ds) => ds.map((x) => (x.helperId === d.helperId && x.en === d.en && !x.native ? { ...x, native: t.text, translated: t.via } : x))))
    })
  }, [])

  const again = useCallback(() => {
    setReview(false)
    setTimeout(() => void talk(), 260)
  }, [talk])

  const addPeople = useCallback(() => {
    const taken = new Set(helpers.map((h) => h.id))
    const fresh: Helper[] = people.filter((p) => p.lang && p.name.trim()).map((p, i) => {
      const base = p.name.trim().toLowerCase().replace(/[^a-z]/g, '') || uid()
      const id = taken.has(base) ? `${base}-${uid().slice(0, 3)}` : base
      taken.add(id)
      return { id, name: p.name.trim(), role: p.role, lang: p.lang!, pay: p.pay, color: HELPER_COLORS[(helpers.length + i) % HELPER_COLORS.length], upi: '', ...(p.phone ? { phone: p.phone } : {}), ...(p.job?.label.trim() ? { job: cleanJob(p.job.label, p.job.emoji) } : {}) }
    })
    if (!fresh.length) return
    setState((s) => fresh.reduce((acc, h) => rememberJob(acc, h.job), { ...s, helpers: [...s.helpers, ...fresh] }))
    haptic('success')
    chime()
    setAdding(false)
    setPeople([])
    const names = fresh.map((h) => h.name)
    toast(names.length === 1 ? `${names[0]} joined your household.` : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} joined your household.`, { ms: 4200 })
  }, [people, helpers, toast])

  const onManualAdd = useCallback((fn: (() => void) | null) => { manualAdd.current = fn }, [])
  const talkNow = useCallback((as?: Mode) => void talk(as), [talk])
  // One value for every screen, made again only when something in it changes (not on every sound level).
  const api = useMemo<FlowApi>(() => ({ talk: talkNow, holdStart, holdEnd, holdHover: setHot, listenMode, holding, understand, review: reviewNotes, onManualAdd, phase }),
    [talkNow, holdStart, holdEnd, listenMode, holding, understand, reviewNotes, onManualAdd, phase])

  return (
    <FlowCtx.Provider value={api}>
      {children}
      <HoldLayer open={holding} hot={hot} />
      <VoiceOverlay
        open={overlay}
        phase={phase}
        transcript={voice.interim || (phase === 'thinking' ? said : '')}
        levels={voice.levels}
        error={error}
        onDone={() => voice.stop()}
        onRetry={() => void talk(mode.current)}
        onClose={closeOverlay}
        onType={(text) => { hearing.current++; voice.cancel(); void understand(text) }}
        people={listenMode === 'people' || (listenMode === 'auto' && !helpers.length)}
        ask={listenMode === 'ask'}
      />
      <AddPeopleSheet
        open={adding}
        said={said}
        via={via}
        people={people}
        setPeople={setPeople}
        onAdd={addPeople}
        onAgain={() => { setAdding(false); setTimeout(() => void talk('people'), 260) }}
        onManual={() => { setAdding(false); setTimeout(() => manualAdd.current?.(), 260) }}
        onClose={() => setAdding(false)}
      />
      <AnswerSheet
        open={asking}
        said={said}
        answer={answer}
        onAgain={() => { stopPlayback(); setAsking(false); setTimeout(() => void talk(), 260) }}
        onClose={() => { stopPlayback(); setAsking(false) }}
      />
      <ReviewSheet
        open={review}
        said={remindAt ? `${said} (I will remind you at ${clockText(remindAt)} to send it)` : said}
        via={via}
        drafts={drafts}
        setDrafts={setDrafts}
        clarifications={clar}
        setClarifications={setClar}
        onSend={send}
        onAgain={again}
        onClose={() => setReview(false)}
      />
    </FlowCtx.Provider>
  )
}
