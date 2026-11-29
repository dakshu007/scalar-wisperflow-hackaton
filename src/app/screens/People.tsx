/** People: everyone who keeps the home running, and how today looks for each. */
import { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight, Plus } from 'lucide-react'
import { useStore } from '../../lib/store'
import type { Helper } from '../../lib/types'
import { LANGS, ROLES, langStyle } from '../../lib/i18n'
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
  const languages = new Set(helpers.map((h) => h.lang)).size

  return (
    <main className="u-screen">
      <p className="u-eyebrow">Your household</p>
      <h1 className="u-title">People</h1>
      <p className="u-muted" style={{ margin: '6px 0 0' }}>{helpers.length} people · {languages} languages · one voice</p>

      {!helpers.length ? (
        <section style={{ textAlign: 'center', marginTop: 30 }}>
          <ArtPeople style={{ width: '80%', height: 'auto' }} />
          <h2 style={{ fontSize: 22, fontWeight: 500, margin: '12px 0 4px' }}>Add the people who help at home</h2>
          <p className="u-muted">Cook, house help, milk, paper, press, driver — each hears you in their own language.</p>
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
                  <small>{ROLES[h.role].label} · <span style={langStyle(h.lang)}>{LANGS[h.lang].native}</span> · {payLabel(h.pay)}</small>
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

      <button type="button" className="u-fab" aria-label="Add a person" onClick={() => { haptic('medium'); setAdding(true) }}>
        <Plus size={30} />
      </button>
      <HelperSheet helper={open} onClose={() => setOpen(null)} />
      <HelperSheet helper={null} adding={adding} onClose={() => setAdding(false)} />
    </main>
  )
}
