/**
 * Hold the talk button: the screen goes quiet and three choices rise above the button.
 * Nothing listens yet. Slide onto a choice and let go: Unisay starts listening for that,
 * and stops when you pause. Let go on the button itself: the same as a tap. Let go anywhere else: nothing happens.
 */
import { AnimatePresence, motion } from 'framer-motion'
import type { Mode } from './Flow'
import { Orb } from '../ui/Orb'
import { IAsk, IPeople, ISpeaker } from '../ui/Icons'
import { Layer } from '../../lib/layers'

/** Top to bottom: the one nearest the button (the most used) is last. */
const CHOICES: { mode: Mode; title: string; go: string; sub: string; icon: typeof IAsk }[] = [
  { mode: 'ask', title: 'Unisay AI', go: 'ask Unisay AI', sub: 'A question, answered out loud', icon: IAsk },
  { mode: 'people', title: 'Add people', go: 'add people', sub: 'Who helps at home', icon: IPeople },
  { mode: 'auto', title: 'Tell your helpers', go: 'tell your helpers', sub: 'Notes in their language', icon: ISpeaker },
]

export function HoldLayer({ open, hot }: { open: boolean; hot: Mode | null }) {
  const chosen = CHOICES.find((c) => c.mode === hot)
  return (
    <Layer>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="scrim" className="u-hold-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} />
            <motion.div key="live" className="u-hold-live" role="status" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
              <Orb size={120} draw={false} />
              <p className="u-hold-title">{chosen ? `Let go to ${chosen.go}` : 'Slide to a choice and let go'}</p>
              <p className="u-hold-sub">{chosen ? 'Then speak. Unisay stops when you pause.' : 'Then speak. Let go anywhere else to cancel.'}</p>
            </motion.div>
            <div key="choices" className="u-hold-choices">
              {CHOICES.map((c, i) => {
                const Icon = c.icon
                return (
                  <motion.div
                    key={c.mode}
                    data-drop={c.mode}
                    className={`u-hold-choice${hot === c.mode ? ' on' : ''}`}
                    initial={{ opacity: 0, y: 16, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: hot === c.mode ? 1.04 : 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 32, delay: (CHOICES.length - 1 - i) * 0.035 }}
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
