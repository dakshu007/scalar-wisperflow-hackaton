/**
 * Talk panel: rises from the bottom like a voice call. A status chip,
 * the living orb that moves with your voice, your words as you say them,
 * and three round controls - type instead, finish, or cancel.
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Phase } from './Flow'
import { Orb } from '../ui/Orb'
import { ICheck, IClose, IMic, IPlus, ISend } from '../ui/Icons'
import { haptic } from '../../lib/native'
import { pushLayer } from '../../lib/back'
import { useFitHint } from '../ui/fitHint'
import { Layer, useLayer } from '../../lib/layers'

const HINTS = [
  '“Friday to Sunday we’re away - no milk, no paper.”',
  '“Sunita akka ku two days paid leave.”',
  '“Kal guests aa rahe hain, 6 roti extra.”',
]

export function VoiceOverlay({ open: shown, phase, transcript, levels, error, onDone, onRetry, onClose, onType, people, ask, holding }: {
  open: boolean
  /** Naming who helps at home, not instructing them. */
  people?: boolean
  /** A question for the Ask tab. */
  ask?: boolean
  /** The talk button is still held: its own layer shows the listening, this panel waits. */
  holding?: boolean
  phase: Phase
  transcript: string
  levels: number[]
  error: string
  onDone: () => void
  onRetry: () => void
  onClose: () => void
  onType: (text: string) => void
}) {
  const open = shown && !holding
  const [typed, setTyped] = useState('')
  const typeBox = useFitHint<HTMLInputElement>('Type instead')
  useLayer('sheet', open)
  useEffect(() => (open ? pushLayer(onClose) : undefined), [open, onClose])
  useEffect(() => { if (!open) setTyped('') }, [open])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const recent = levels.slice(-5)
  const level = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length)
  const chip = phase === 'listening' ? (ask ? 'Listening · ask anything' : people ? 'Listening · who helps at home' : 'Listening · stops when you pause') : phase === 'thinking' ? 'Understanding…' : phase === 'error' ? 'Didn’t catch that' : 'Connecting…'
  const mode = phase === 'listening' ? 'listening' : phase === 'thinking' ? 'thinking' : 'idle'

  return (
    <Layer>
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="u-talk-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.section
            className="u-talk-panel"
            role="dialog"
            aria-modal
            aria-label="Talk to your home"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
          >
            <motion.span key={chip} className="u-talk-chip" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} role="status">
              {phase === 'listening' && <i className="u-live-dot" />}{chip}
            </motion.span>

            <div className={`u-talk-orb${phase === 'listening' ? ' live' : ''}`} style={{ '--lvl': Math.min(1, level * 2.2).toFixed(3) } as CSSProperties}>
              <i className="ring r1" aria-hidden /><i className="ring r2" aria-hidden />
              <Orb size={160} mode={mode} level={level} />
            </div>

            <p className="u-talk-text">
              {phase === 'error' ? error : transcript || <span className="hint">{ask ? <>Ask anything about your home.<br />“How much do I owe Sunita this month?”</> : people ? <>Who helps at home?<br />“Sunita is my cook, she speaks Bengali, salary 6000.”</> : <>Say it the way you talk at home.<br />{HINTS[new Date().getMinutes() % HINTS.length]}</>}</span>}
            </p>

            <div className="u-talk-row">
              <form className="u-talk-input" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { haptic('medium'); onType(typed.trim()) } }}>
                <IPlus size={24} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                <input ref={typeBox} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type instead" aria-label="Type instead" disabled={phase === 'thinking'} />
                {typed.trim() && <button className="u-talk-send" aria-label="Review"><ISend size={20} /></button>}
              </form>
              {phase === 'error' ? (
                <button type="button" className="u-talk-round" aria-label="Try again" onClick={() => { haptic('medium'); onRetry() }}><IMic size={26} /></button>
              ) : (
                <button type="button" className={`u-talk-round${phase === 'listening' ? ' live' : ''}`} aria-label="Finish speaking" disabled={phase !== 'listening'} onClick={() => { haptic('medium'); onDone() }}>
                  <ICheck size={28} strokeWidth={2.4} />
                </button>
              )}
              <button type="button" className="u-talk-round" aria-label="Cancel" onClick={() => { haptic('light'); onClose() }}><IClose size={26} /></button>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
    </Layer>
  )
}
