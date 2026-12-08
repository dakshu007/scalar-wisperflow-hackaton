/**
 * The core loop, available from every screen:
 *   speak or type → understand (AI or offline) → review per person → send.
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import type { Clarification, Draft } from '../../lib/types'
import { useStore } from '../../lib/store'
import { parseOffline } from '../../lib/parser'
import { hasAI, parseWithAI, translateText } from '../../lib/ai'
import { brainLabel } from '../../lib/brain'
import { chime, useVoice } from '../../lib/speech'
import { sendDrafts, undoSend } from '../../lib/actions'
import { haptic } from '../../lib/native'
import { play, recordVoices } from '../../lib/voice'
import { useToast } from '../ui/kit'
import { VoiceOverlay } from './VoiceOverlay'
import { ReviewSheet, type Understood } from './ReviewSheet'

export type Phase = 'idle' | 'listening' | 'thinking' | 'error'

interface FlowApi {
  talk: () => void
  understand: (text: string) => Promise<void>
  phase: Phase
}

const FlowCtx = createContext<FlowApi>({ talk: () => {}, understand: async () => {}, phase: 'idle' })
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
  const busy = useRef(false)

  const understand = useCallback(async (text: string) => {
    const clean = text.trim()
    if (!clean || busy.current) return
    busy.current = true
    setSaid(clean)
    setPhase('thinking')
    const started = Date.now()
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
    busy.current = false
  }, [helpers, toast])

  const talk = useCallback(async () => {
    if (voice.listening) {
      voice.stop()
      return
    }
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
    voice.cancel()
    setOverlay(false)
    setPhase('idle')
  }, [voice])

  const send = useCallback(() => {
    if (!drafts.length) return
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

  return (
    <FlowCtx.Provider value={{ talk: () => void talk(), understand, phase }}>
      {children}
      <VoiceOverlay
        open={overlay}
        phase={phase}
        transcript={voice.interim || (phase === 'thinking' ? said : '')}
        levels={voice.levels}
        error={error}
        onDone={() => voice.stop()}
        onRetry={() => void talk()}
        onClose={closeOverlay}
        onType={(text) => { voice.cancel(); void understand(text) }}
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
