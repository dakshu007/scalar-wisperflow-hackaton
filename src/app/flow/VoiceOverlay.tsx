/** Full-screen talk mode: a living orb, the words as you say them, and one big Done. */
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Mic, X } from 'lucide-react'
import type { Phase } from './Flow'
import { Mark } from '../ui/Art'
import { useEffect } from 'react'
import { haptic } from '../../lib/native'
import { pushLayer } from '../../lib/back'

const HINTS = [
  '“Friday to Sunday we’re away — no milk, no paper.”',
  '“Sunita akka ku two days paid leave.”',
  '“Kal guests aa rahe hain, 6 roti extra.”',
]

export function VoiceOverlay({ open, phase, transcript, levels, error, onDone, onRetry, onClose }: {
  open: boolean
  phase: Phase
  transcript: string
  levels: number[]
  error: string
  onDone: () => void
  onRetry: () => void
  onClose: () => void
}) {
  useEffect(() => (open ? pushLayer(onClose) : undefined), [open, onClose])
  const recent = levels.slice(-6)
  const level = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length)
  const status = phase === 'listening' ? 'Listening' : phase === 'thinking' ? 'Understanding' : phase === 'error' ? 'Didn’t catch that' : ''
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="u-voice" role="dialog" aria-modal aria-label="Talk to your home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="u-voice-orb" initial={{ scale: 0.6 }} animate={{ scale: phase === 'listening' ? 1 + Math.min(0.22, level * 0.5) : phase === 'thinking' ? [0.94, 1.02, 0.94] : 0.9 }}
            transition={phase === 'thinking' ? { duration: 1.4, repeat: Infinity } : { type: 'spring', stiffness: 260, damping: 18 }}>
            <div className="halo" />
            <div className="blob" style={phase === 'thinking' ? { animationDuration: '2.4s' } : undefined} />
            <div className="mark"><Mark size={92} color="#FFF8EC" voice="#FFC2A4" /></div>
          </motion.div>

          <p className="u-voice-status" role="status">{status}{phase === 'listening' || phase === 'thinking' ? '…' : ''}</p>

          <div className="u-voice-text">
            {phase === 'error' ? (
              <span>{error}</span>
            ) : transcript ? (
              <span>{transcript}</span>
            ) : (
              <span className="hint">Say it the way you talk at home — any language mix.<br /><br />{HINTS[new Date().getMinutes() % HINTS.length]}</span>
            )}
          </div>

          <div className="u-voice-controls">
            <button type="button" className="u-voice-cancel" aria-label="Cancel" onClick={() => { haptic('light'); onClose() }}>
              <X size={26} />
            </button>
            {phase === 'error' ? (
              <button type="button" className="u-voice-done" onClick={() => { haptic('medium'); onRetry() }}>
                <Mic size={22} /> Try again
              </button>
            ) : (
              <button type="button" className="u-voice-done" disabled={phase !== 'listening'} onClick={() => { haptic('medium'); onDone() }}>
                <Check size={22} /> Done
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
