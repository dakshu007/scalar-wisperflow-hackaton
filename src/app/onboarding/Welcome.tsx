/**
 * First launch: a short, friendly walkthrough that ends with a handwritten
 * “Super!” and drops you into the app.
 */
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import '@fontsource/caveat/700.css'
import { setState, useStore } from '../../lib/store'
import { setPrefs, usePrefs } from '../../lib/prefs'
import { haptic } from '../../lib/native'
import { Orb } from '../ui/Orb'
import { ArtHome, ArtLedger, ArtPeople, ArtPhone } from '../ui/Art'
import { IBack, ISend } from '../ui/Icons'
import { Switch } from '../ui/kit'

const STEPS = [
  { art: 'home', title: 'Speak once', body: 'Tap Talk and say it the way you talk at home - Tamil, Hindi, English or a mix. No typing needed.' },
  { art: 'phone', title: 'Everyone hears it in theirs', body: 'Unisay sends each person a short voice note in their own language. They don’t need to read anything.' },
  { art: 'people', title: 'You check before it goes', body: 'You see one card for each person and hear it read back. Say “yes” or tap Send. Money is never guessed.' },
  { art: 'ledger', title: 'The month adds itself up', body: 'Leave, extra milk and advances go into one fair bill. Both sides hear the same amount on the 1st.' },
] as const

function Art({ name }: { name: string }) {
  const style = { width: '86%', height: 'auto', maxHeight: 210 }
  if (name === 'home') return <ArtHome style={style} />
  if (name === 'phone') return <ArtPhone style={style} />
  if (name === 'people') return <ArtPeople style={style} />
  return <ArtLedger style={style} />
}

/** “Super!” written by hand: the outline draws, then the ink fills in. */
export function Handwritten({ text, size = 92 }: { text: string; size?: number }) {
  return (
    <svg viewBox="0 0 320 120" width="100%" style={{ maxWidth: 340, height: 'auto' }} aria-label={text} role="img">
      <text
        x="50%" y="88" textAnchor="middle"
        className="u-hand"
        style={{ fontFamily: "'Caveat', cursive", fontWeight: 700, fontSize: size }}
      >
        {text}
      </text>
      <path className="u-hand-underline" d="M70 104 C 130 96, 200 112, 258 100" pathLength={1} />
    </svg>
  )
}

export function Welcome() {
  const prefs = usePrefs()
  const name = useStore((s) => s.settings.employerName)
  const [step, setStep] = useState(0) // 0 welcome · 1-4 steps · 5 you · 6 done
  const [dir, setDir] = useState(1)
  const last = 6
  if (prefs.onboarded || location.search.includes('embed')) return null

  const go = (to: number) => {
    haptic(to > step ? 'light' : 'tick')
    setDir(to > step ? 1 : -1)
    setStep(to)
  }
  const finish = () => {
    haptic('success')
    setPrefs({ onboarded: true })
  }

  return (
    <motion.div className="u-welcome" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="u-welcome-top">
        {step > 0 && step < last ? <button className="u-round" style={{ width: 46, height: 46 }} aria-label="Back" onClick={() => go(step - 1)}><IBack size={22} /></button> : <span />}
        {step < last && <button className="u-welcome-skip" onClick={() => { setDir(1); setStep(last) }}>Skip</button>}
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div
          key={step}
          className="u-welcome-body"
          custom={dir}
          initial={{ opacity: 0, x: dir * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -40 }}
          transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        >
          {step === 0 && (
            <>
              <div className="u-welcome-orb"><Orb size={200} mode="speaking" /></div>
              <p className="u-eyebrow" style={{ textAlign: 'center' }}>Welcome to</p>
              <Handwritten text="Unisay" size={96} />
              <p className="u-welcome-lead">Speak once. Run the home.<br />Your helpers hear you in their own language.</p>
            </>
          )}
          {step >= 1 && step <= 4 && (
            <>
              <div className="u-welcome-art"><Art name={STEPS[step - 1].art} /></div>
              <p className="u-eyebrow" style={{ textAlign: 'center' }}>Step {step} of 5</p>
              <h2 className="u-welcome-title">{STEPS[step - 1].title}</h2>
              <p className="u-welcome-lead">{STEPS[step - 1].body}</p>
            </>
          )}
          {step === 5 && (
            <>
              <p className="u-eyebrow" style={{ textAlign: 'center', marginTop: 40 }}>Step 5 of 5</p>
              <h2 className="u-welcome-title">What should we call you?</h2>
              <label className="u-field" style={{ marginTop: 18 }}>
                <input value={name} placeholder="Your name" autoComplete="given-name" aria-label="Your name" style={{ height: 60, fontSize: 20, textAlign: 'center' }}
                  onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, employerName: e.target.value } }))} />
              </label>
              <div className="u-list" style={{ marginTop: 18 }}>
                <div className="u-item" style={{ cursor: 'default' }}>
                  <span style={{ flex: 1 }}>Easy mode<small>Bigger text and one big Talk button - great for parents and grandparents.</small></span>
                  <Switch label="Easy mode" checked={prefs.easy} onChange={(v) => setPrefs({ easy: v })} />
                </div>
              </div>
            </>
          )}
          {step === last && (
            <>
              <div className="u-welcome-orb"><Orb size={150} mode="speaking" /></div>
              <Handwritten text="Super!" size={104} />
              <h2 className="u-welcome-title" style={{ marginTop: 0 }}>You’re all set{name.trim() ? `, ${name.trim()}` : ''}.</h2>
              <p className="u-welcome-lead">Add the people who help at home, then tap Talk.</p>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="u-welcome-foot">
        {step < last && (
          <div className="u-dots" aria-hidden>
            {Array.from({ length: last }).map((_, i) => <i key={i} className={i === step ? 'on' : ''} />)}
          </div>
        )}
        {step < last ? (
          <button className="u-btn primary block" onClick={() => go(step + 1)}>
            {step === 0 ? 'Show me how' : step === 5 ? 'Finish' : 'Next'} <ISend size={18} style={{ transform: 'rotate(90deg)' }} />
          </button>
        ) : (
          <button className="u-btn accent block" onClick={finish}>Start using Unisay</button>
        )}
      </div>
    </motion.div>
  )
}
