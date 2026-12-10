/**
 * The core loop, available from every screen:
 *   speak or type → understand (AI or offline) → review per person → send.
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import type { Clarification, Draft, Helper } from '../../lib/types'
import { getState, setState, uid, useStore } from '../../lib/store'
import { answerQuestion, type Answer } from '../../lib/ask'
import { looksLikeAddPeople, understandPeople, type NewPerson } from '../../lib/people'
import { HELPER_COLORS } from '../../lib/seed'
import { parseOffline } from '../../lib/parser'
import { hasAI, parseWithAI, translateText } from '../../lib/ai'
import { brainLabel } from '../../lib/brain'
import { chime, useVoice } from '../../lib/speech'
import { sendDrafts, undoSend } from '../../lib/actions'
import { haptic } from '../../lib/native'
import { play, recordVoices, stopPlayback } from '../../lib/voice'
import { useToast } from '../ui/kit'
import { VoiceOverlay } from './VoiceOverlay'
import { ReviewSheet, type Understood } from './ReviewSheet'
import { AddPeopleSheet } from './AddPeopleSheet'
import { AnswerSheet } from './AnswerSheet'

export type Phase = 'idle' | 'listening' | 'thinking' | 'error'

/** 'people' = the next thing said names who helps at home, even when the household already has people. */
type Mode = 'auto' | 'people'

interface FlowApi {
  talk: (mode?: Mode) => void
  understand: (text: string, mode?: Mode) => Promise<void>
  /** Called with the manual "add a person" form opener by screens that have one. */
  onManualAdd: (fn: (() => void) | null) => void
  phase: Phase
}

const FlowCtx = createContext<FlowApi>({ talk: () => {}, understand: async () => {}, onManualAdd: () => {}, phase: 'idle' })
export const useFlow = () => useContext(FlowCtx)

const HEARING_TROUBLE = 'Sorry, I couldn’t hear that. Come a little closer to the phone and try again.'

export function FlowProvider({ children }: { children: ReactNode }) {
  const helpers = useStore((s) => s.helpers)
  const lang = useStore((s) => s.settings.recogLang)
  const voice = useVoice({ lang })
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
  const manualAdd = useRef<(() => void) | null>(null)
  const busy = useRef(false)

  const understand = useCallback(async (text: string, as?: Mode) => {
    const clean = text.trim()
    if (!clean || busy.current) return
    busy.current = true
    setSaid(clean)
    setPhase('thinking')
    const started = Date.now()
    const how1 = as ?? mode.current
    mode.current = 'auto' // "add people" applies to the one thing said right after asking for it
    try {
    // "How much do I owe Sunita?" is a question for Unisay, answered from the home's records - never a note to Sunita.
    const asked = how1 === 'people' ? null : answerQuestion(clean, getState())
    if (asked) {
      await new Promise((res) => setTimeout(res, Math.max(0, 500 - (Date.now() - started))))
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
      const r = await understandPeople(clean)
      await new Promise((res) => setTimeout(res, Math.max(0, 700 - (Date.now() - started))))
      setPeople(r.people)
      setVia({ by: r.by, name: brainLabel(), ms: Date.now() - started })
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
      try {
        result = await parseWithAI(clean, helpers)
        how = { by: 'ai', name: brainLabel(), ms: performance.now() - t0 }
      } catch (e) {
        console.warn(e)
        const t1 = performance.now()
        result = parseOffline(clean, helpers)
        how = { by: 'fallback', name: brainLabel(), ms: performance.now() - t1 }
      }
    } else {
      result = parseOffline(clean, helpers)
      how = { by: 'phone', ms: performance.now() - t0 }
    }
    setVia(how)
    // Free-text notes without a verified template get a translation pass.
    const filled = await Promise.all(result.drafts.map(async (d) => {
      if (d.native) return d
      const h = helpers.find((x) => x.id === d.helperId)!
      const t = await translateText(d.en, h.lang)
      return t ? { ...d, native: t.text, translated: t.via } : d
    }))
    await new Promise((r) => setTimeout(r, Math.max(0, 700 - (Date.now() - started))))
    setDrafts(filled)
    setClar(result.clarifications)
    setPhase('idle')
    setOverlay(false)
    setReview(true)
    haptic('medium')
    } catch (e) {
      // Whatever went wrong, the mic and the box must work again.
      console.warn(e)
      setPhase('idle')
      setOverlay(false)
      toast('Sorry, that didn’t work. Please say it again.')
    } finally {
      busy.current = false
    }
  }, [helpers, toast])

  const talk = useCallback(async (as: Mode = 'auto') => {
    if (voice.listening) {
      voice.stop()
      return
    }
    mode.current = as
    haptic('medium')
    setError('')
    setOverlay(true)
    setPhase('listening')
    const r = await voice.start()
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
    if (!r.transcript.trim()) {
      setPhase('error')
      setError(HEARING_TROUBLE)
      void play(HEARING_TROUBLE, 'en')
      return
    }
    await understand(r.transcript)
  }, [voice, understand])

  const closeOverlay = useCallback(() => {
    mode.current = 'auto'
    voice.cancel()
    setOverlay(false)
    setPhase('idle')
  }, [voice])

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
    setDrafts([])
    setClar([])
  }, [drafts, said, helpers, toast])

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
      return { id, name: p.name.trim(), role: p.role, lang: p.lang!, pay: p.pay, color: HELPER_COLORS[(helpers.length + i) % HELPER_COLORS.length], upi: '', ...(p.phone ? { phone: p.phone } : {}) }
    })
    if (!fresh.length) return
    setState((s) => ({ ...s, helpers: [...s.helpers, ...fresh] }))
    haptic('success')
    chime()
    setAdding(false)
    setPeople([])
    const names = fresh.map((h) => h.name)
    toast(names.length === 1 ? `${names[0]} joined your household.` : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} joined your household.`, { ms: 4200 })
  }, [people, helpers, toast])

  return (
    <FlowCtx.Provider value={{ talk: (as) => void talk(as), understand, onManualAdd: (fn) => { manualAdd.current = fn }, phase }}>
      {children}
      <VoiceOverlay
        open={overlay}
        phase={phase}
        transcript={voice.interim || (phase === 'thinking' ? said : '')}
        levels={voice.levels}
        error={error}
        onDone={() => voice.stop()}
        onRetry={() => void talk(mode.current)}
        onClose={closeOverlay}
        onType={(text) => { voice.cancel(); void understand(text) }}
        people={mode.current === 'people' || !helpers.length}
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
        said={said}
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
