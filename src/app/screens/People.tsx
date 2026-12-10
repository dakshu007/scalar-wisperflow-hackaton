/** People: everyone who keeps the home running, and how today looks for each. */
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { IChevron as ChevronRight, IPlus as Plus, IClose, IMic, IPhone, IReceipt, IBasket, IPeople } from '../ui/Icons'
import { Layer } from '../../lib/layers'
import { sendBill } from '../../lib/actions'
import { recordVoices } from '../../lib/voice'
import { useShell } from '../shell/Shell'
import { useFlow } from '../flow/Flow'
import { useToast } from '../ui/kit'
import { useStore } from '../../lib/store'
import type { Helper } from '../../lib/types'
import { LANGS, langStyle } from '../../lib/i18n'
import { jobLabel } from '../../lib/jobs'
import { todayStatus } from '../../lib/ledger'
import { haptic } from '../../lib/native'
import { ArtPeople } from '../ui/Art'
import { Avatar } from '../ui/kit'
import { HelperSheet, payLabel } from './HelperSheet'

export default function People() {
  const helpers = useStore((s) => s.helpers)
  const ledger = useStore((s) => s.ledger)
  const [open, setOpen] = useState<Helper | null>(null)
  const [adding, setAdding] = useState(false)
  const [fan, setFan] = useState(false)
  const shell = useShell()
  const nav = useNavigate()
  const toast = useToast()
  const { talk, onManualAdd } = useFlow()
  useEffect(() => {
    onManualAdd(() => setAdding(true))
    return () => onManualAdd(null)
  }, [onManualAdd])
  const languages = new Set(helpers.map((h) => h.lang)).size

  return (
    <main className="u-screen with-fab">
      <p className="u-eyebrow">Your household</p>
      <h1 className="u-title">People</h1>
      <p className="u-muted" style={{ margin: '6px 0 0' }}>{helpers.length} people · {languages} languages · one voice</p>

      {!helpers.length ? (
        <section style={{ textAlign: 'center', marginTop: 30 }}>
          <ArtPeople style={{ width: '80%', height: 'auto' }} />
          <h2 style={{ fontSize: 22, fontWeight: 500, margin: '12px 0 4px' }}>Add the people who help at home</h2>
          <p className="u-muted">Cook, house help, milk, paper, press, driver - each hears you in their own language.</p>
          <button className="u-btn primary block" style={{ marginTop: 16 }} onClick={() => talk('people')}><IMic size={20} /> Say who helps at home</button>
          <button className="u-btn ghost block" style={{ marginTop: 10 }} onClick={() => { haptic('medium'); setAdding(true) }}><IPeople size={20} /> Fill a form instead</button>
        </section>
      ) : (
        <div className="u-list" style={{ marginTop: 20 }}>
          {helpers.map((h, i) => {
            const st = todayStatus(h, ledger)
            return (
              <motion.button key={h.id} className="u-item" style={{ minHeight: 78 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => { haptic('light'); setOpen(h) }}>
                <Avatar helper={h} size={50} ring={st.tone === 'off' ? 'off' : 'ok'} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontWeight: 500 }}>{h.name}</span>
                  <small>{jobLabel(h)} · <span style={langStyle(h.lang)}>{LANGS[h.lang].native}</span> · {payLabel(h.pay)}</small>
                </span>
                <span className={`u-pill ${st.tone}`}>{st.label.replace(' today', '')}</span>
                <ChevronRight size={20} className="u-muted" />
              </motion.button>
            )
          })}
        </div>
      )}

      <section className="u-hero-card green" style={{ marginTop: 22 }}>
        <div className="u-hero-art"><ArtPeople style={{ width: '70%', height: 'auto' }} /></div>
        <h3>Fair to both sides</h3>
        <p style={{ marginBottom: 4 }}>Every ledger entry shows who said it. Each person hears the same monthly bill in their language and can reply by voice to question anything.</p>
      </section>

      <button type="button" className="u-fab" aria-label="Quick actions" aria-expanded={fan} onClick={() => { haptic('medium'); setFan(true) }}>
        <Plus size={32} />
      </button>
      <Layer>
        <AnimatePresence>
          {fan && (
            <>
              <motion.div className="u-fan-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFan(false)} />
              <div className="u-fan" role="menu">
                {[
                  { label: 'Add people by voice', icon: IMic, run: () => talk('people') },
                  { label: 'Add a person', icon: IPeople, run: () => setAdding(true) },
                  { label: 'Send month-end bills', icon: IReceipt, run: () => { void recordVoices(helpers.map((h) => sendBill(h).message.id)); haptic('success'); toast(`Voice bills sent to ${helpers.length} people.`) } },
                  { label: 'Shopping list', icon: IBasket, run: () => shell.open('shopping') },
                  { label: helpers[0] ? `Open ${helpers[0].name}’s phone` : 'Helper phones', icon: IPhone, run: () => (helpers[0] ? nav(`/h/${helpers[0].id}`) : shell.open('phones')) },
                ].map((a, i, all) => (
                  <motion.button
                    key={a.label}
                    role="menuitem"
                    initial={{ opacity: 0, y: 30, scale: 0.8 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26, delay: (all.length - 1 - i) * 0.045 }}
                    onClick={() => { haptic('light'); setFan(false); a.run() }}
                  >
                    <span className="ic"><a.icon size={20} /></span>{a.label}
                  </motion.button>
                ))}
              </div>
              <motion.button className="u-fan-close" aria-label="Close" initial={{ opacity: 0, rotate: -90 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 90 }} onClick={() => { haptic('light'); setFan(false) }}>
                <IClose size={26} />
              </motion.button>
            </>
          )}
        </AnimatePresence>
      </Layer>
      <HelperSheet helper={open} onClose={() => setOpen(null)} />
      <HelperSheet helper={null} adding={adding} onClose={() => setAdding(false)} />
    </main>
  )
}
