/**
 * Check before adding: one card per person you named, with their job, language and pay.
 * A language is never guessed: if you didn't say it, the card asks.
 */
import { motion } from 'framer-motion'
import { IPeople, IPhone, ISpark, ITrash as Trash2, IMic as Mic } from '../ui/Icons'
import type { Lang, Role } from '../../lib/types'
import { LANGS, ROLES } from '../../lib/i18n'
import { defaultPay, type NewPerson } from '../../lib/people'
import { haptic } from '../../lib/native'
import { Sheet } from '../ui/kit'
import type { Understood } from './ReviewSheet'

type SetList<T> = (v: T[] | ((v: T[]) => T[])) => void

const payWords = (p: NewPerson) =>
  p.pay.kind === 'monthly' ? '₹ a month' : p.pay.kind === 'perUnit' ? `₹ per ${p.pay.unit.replace(/s$/, '')} · ${p.pay.defaultQty} a day` : '₹ per piece'
const payValue = (p: NewPerson) => (p.pay.kind === 'monthly' ? p.pay.amount : p.pay.kind === 'perUnit' ? p.pay.unitPrice : p.pay.rate)

export function AddPeopleSheet({ open, said, via, people, setPeople, onAdd, onAgain, onManual, onClose }: {
  open: boolean
  said: string
  via?: Understood | null
  people: NewPerson[]
  setPeople: SetList<NewPerson>
  onAdd: () => void
  onAgain: () => void
  onManual: () => void
  onClose: () => void
}) {
  const patch = (i: number, p: Partial<NewPerson>) => setPeople((ps) => ps.map((x, k) => (k === i ? { ...x, ...p } : x)))
  const missing = people.find((p) => !p.lang || !p.name.trim())
  return (
    <Sheet open={open} onClose={onClose} label="Add people" title="Add people">
      {said && <p className="u-bubble me" style={{ marginBottom: 14 }}>{said}</p>}
      <p className="u-eyebrow" style={{ margin: '0 4px 6px' }}>
        {people.length ? `${people.length} ${people.length === 1 ? 'person' : 'people'} · check and add` : 'I didn’t catch a name'}
      </p>
      {via && people.length > 0 && (
        <p className={`u-via ${via.by}`}>
          {via.by === 'ai' ? <ISpark size={14} /> : <IPhone size={14} />}
          <span>{via.by === 'ai' ? <>Understood by <b>{via.name || 'AI'}</b></> : <>Understood <b>on this phone</b> · works offline</>}</span>
        </p>
      )}

      {people.map((p, i) => (
        <motion.article key={i} className="u-review-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 300, damping: 28 }}>
          <div className="u-review-head">
            <span className="u-av" style={{ width: 42, height: 42, fontSize: 18, background: 'var(--accent-soft)', color: 'var(--accent-text)' }} aria-hidden>{p.name.trim()[0]?.toUpperCase() ?? '?'}</span>
            <input className="u-name-input" aria-label="Name" value={p.name} onChange={(e) => patch(i, { name: e.target.value })} placeholder="Name" />
            <button className="u-icon-btn" style={{ width: 40, height: 40 }} aria-label={`Remove ${p.name || 'this person'}`} onClick={() => { haptic('light'); setPeople((ps) => ps.filter((_, k) => k !== i)) }}><Trash2 size={17} /></button>
          </div>
          <div className="u-review-body u-person-grid">
            <label className="u-field">Job
              <select value={p.role} onChange={(e) => { const role = e.target.value as Role; patch(i, { role, ...(p.paySaid && defaultPay(role).kind === p.pay.kind ? {} : { pay: defaultPay(role), paySaid: false }) }) }}>
                {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v.emoji}  {v.label}</option>)}
              </select>
            </label>
            <label className={`u-field${p.lang ? '' : ' ask'}`}>{p.lang ? 'Hears messages in' : 'Which language?'}
              <select value={p.lang ?? ''} onChange={(e) => patch(i, { lang: e.target.value as Lang })}>
                {!p.lang && <option value="" disabled>Choose</option>}
                {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v.native} - {v.name}</option>)}
              </select>
            </label>
            <label className="u-field wide">{payWords(p)}{p.paySaid ? '' : ' (usual amount, change it if needed)'}
              <input
                inputMode="numeric"
                value={payValue(p) || ''}
                onChange={(e) => {
                  const n = Math.max(0, Number(e.target.value.replace(/\D/g, '')) || 0)
                  patch(i, { paySaid: true, pay: p.pay.kind === 'monthly' ? { ...p.pay, amount: n } : p.pay.kind === 'perUnit' ? { ...p.pay, unitPrice: n } : { ...p.pay, rate: n } })
                }}
              />
            </label>
            {p.phone && <p className="u-muted wide" style={{ margin: 0, fontSize: 14 }}>WhatsApp: +91 {p.phone.slice(0, 5)} {p.phone.slice(5)}</p>}
          </div>
        </motion.article>
      ))}

      {!people.length && (
        <div style={{ textAlign: 'center', padding: '10px 10px 4px' }}>
          <p style={{ fontSize: 19, margin: '0 0 6px' }}>Say each person’s name and job.</p>
          <p className="u-muted" style={{ margin: 0 }}>“Sunita is my cook, she speaks Bengali, salary 6000. Ramesh is the milkman, Hindi.”</p>
          <button className="u-btn ghost block" style={{ marginTop: 16 }} onClick={() => { haptic('light'); onManual() }}>Fill a form instead</button>
        </div>
      )}

      <div className="u-sticky-actions">
        <div style={{ flex: 1, fontSize: 13.5, color: 'var(--muted)' }} role="status">
          {missing ? (missing.name.trim() ? `Choose ${missing.name}’s language` : 'Give everyone a name') : people.length ? 'You can change anything later in People' : ''}
        </div>
        <button className="u-btn ghost" style={{ height: 50, padding: '0 16px' }} onClick={() => { haptic('light'); onAgain() }} aria-label="Say it again"><Mic size={18} /></button>
        <button className="u-btn primary" disabled={!people.length || Boolean(missing)} onClick={onAdd}>
          <IPeople size={18} /> Add{people.length ? ` ${people.length}` : ''}
        </button>
      </div>
    </Sheet>
  )
}
