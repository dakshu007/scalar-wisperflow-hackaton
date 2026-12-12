/**
 * Hold to talk: while the talk button is held, the mark listens in the middle of the screen,
 * your words appear under it, and two choices rise above the button.
 * Let go on the button: what you said becomes notes. Slide onto a choice and let go:
 * Unisay keeps listening for that (who helps at home, or a question) and stops when you pause.
 */
import type { CSSProperties } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Mode } from './Flow'
import { Orb } from '../ui/Orb'
import { IAsk, IPeople } from '../ui/Icons'
import { Layer } from '../../lib/layers'

const CHOICES: { mode: Mode; title: string; sub: string; icon: typeof IAsk }[] = [
  { mode: 'ask', title: 'Ask Unisay', sub: 'A question, answered out loud', icon: IAsk },
  { mode: 'people', title: 'Add people', sub: 'Who helps at home', icon: IPeople },
]

export function HoldLayer({ open, hot, levels, transcript }: { open: boolean; hot: Mode | null; levels: number[]; transcript: string }) {
  const recent = levels.slice(-5)
  const level = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length)
  return (
    <Layer>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="scrim" className="u-hold-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
            <motion.div key="live" className="u-hold-live" role="status" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}>
              <div className="u-talk-orb live" style={{ '--lvl': Math.min(1, level * 2.2).toFixed(3) } as CSSProperties}>
                <i className="ring r1" aria-hidden /><i className="ring r2" aria-hidden />
                <Orb size={128} mode="listening" level={level} draw={false} />
              </div>
              <p className="u-hold-text">{transcript || <span className="hint">Speak while you hold.</span>}</p>
              <p className="u-hold-tip">{hot === 'ask' ? 'Let go to ask Unisay' : hot === 'people' ? 'Let go to add people' : 'Let go to finish · slide up to choose'}</p>
            </motion.div>
            <div key="choices" className="u-hold-choices">
              {CHOICES.map((c, i) => {
                const Icon = c.icon
                return (
                  <motion.div
                    key={c.mode}
                    data-drop={c.mode}
                    className={`u-hold-choice${hot === c.mode ? ' on' : ''}`}
                    initial={{ opacity: 0, y: 18, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: hot === c.mode ? 1.05 : 1 }}
                    exit={{ opacity: 0, y: 12, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 30, delay: (CHOICES.length - 1 - i) * 0.04 }}
                  >
                    <span className="ic"><Icon size={24} /></span>
                    <span>{c.title}<small>{c.sub}</small></span>
                  </motion.div>
                )
              })}
            </div>
          </>
        )}
      </AnimatePresence>
    </Layer>
  )
}
