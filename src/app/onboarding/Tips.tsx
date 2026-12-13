/** Small in-app tips after the welcome: a spotlight on the thing to try next. */
import { useEffect, useLayoutEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setPrefs, usePrefs } from '../../lib/prefs'
import { useStore } from '../../lib/store'
import { haptic } from '../../lib/native'
import { Layer } from '../../lib/layers'

interface Tip { target: string; title: string; body: string }

export function Tips() {
  const prefs = usePrefs()
  const hasPeople = useStore((s) => s.helpers.length > 0)
  // On a wide screen the side menu replaces the tab bar and the talk button: only the first tip applies.
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 1100px)').matches
  const all: Tip[] = [
    hasPeople
      ? { target: 'talk', title: 'Tap Talk', body: 'Say what’s happening at home. You’ll check every message before it goes.' }
      : { target: 'add', title: 'Start here', body: 'Say who helps at home - their name, their job and the language they hear.' },
    { target: 'tabs', title: 'Hold and slide', body: 'Press the bar and slide your finger to switch between Home, People, Ledger and Ask.' },
    { target: 'side', title: 'Tap to talk, hold to choose', body: 'Tap and speak: Unisay stops when you pause. Or hold, slide to Unisay AI, Add people or Tell your helpers, let go, then speak.' },
  ]
  const tips = wide ? all.slice(0, 1) : all
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const active = prefs.onboarded && !prefs.tipsSeen && !location.search.includes('embed')

  useLayoutEffect(() => {
    if (!active) return
    const find = () => {
      const el = [...document.querySelectorAll(`[data-tip="${tips[i]?.target}"]`)].find((x) => x.getClientRects().length > 0 && x.getBoundingClientRect().width > 0)
      setRect(el ? el.getBoundingClientRect() : null)
    }
    const t = setTimeout(find, 450)
    window.addEventListener('resize', find)
    return () => { clearTimeout(t); window.removeEventListener('resize', find) }
  }, [active, i, hasPeople]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (active) haptic('tick') }, [active, i])
  if (!active || !rect) return null

  const tip = tips[i]
  const done = () => { haptic('success'); setPrefs({ tipsSeen: true }) }
  const pad = 8
  const above = rect.top > window.innerHeight / 2
  return (
    <Layer>
      <AnimatePresence>
        <motion.div key={i} className="u-tip-layer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => (i < tips.length - 1 ? setI(i + 1) : done())}>
          <motion.div
            className="u-tip-hole"
            initial={{ opacity: 0, scale: 1.2 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, borderRadius: Math.min(40, rect.height / 2 + pad) }}
          />
          <motion.div
            className="u-tip"
            initial={{ opacity: 0, y: above ? 10 : -10 }}
            animate={{ opacity: 1, y: 0 }}
            style={above ? { bottom: window.innerHeight - rect.top + 22 } : { top: rect.bottom + 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <b>{tip.title}</b>
            <p>{tip.body}</p>
            <div className="u-row" style={{ justifyContent: 'space-between' }}>
              <span className="u-muted" style={{ fontSize: 13 }}>{i + 1} of {tips.length}</span>
              <div className="u-row" style={{ gap: 8 }}>
                <button className="u-chip" onClick={done}>Skip</button>
                <button className="u-chip on" onClick={() => (i < tips.length - 1 ? setI(i + 1) : done())}>{i < tips.length - 1 ? 'Next' : 'Got it'}</button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </Layer>
  )
}
