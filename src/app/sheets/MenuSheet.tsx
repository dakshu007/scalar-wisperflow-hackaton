/** Menu: the household's shared shopping list, month-end bills and shortcuts. */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronRight, Plus, Receipt, Settings, Share2, ShoppingBasket, Smartphone } from 'lucide-react'
import { setState, uid, useStore } from '../../lib/store'
import { clearDoneShopping, sendBill, toggleShopping } from '../../lib/actions'
import { haptic } from '../../lib/native'
import { Mark } from '../ui/Art'
import { Sheet, useToast } from '../ui/kit'

export function MenuSheet({ open, onClose, onSettings, onPhones }: { open: boolean; onClose: () => void; onSettings: () => void; onPhones: () => void }) {
  const shopping = useStore((s) => s.shopping)
  const helpers = useStore((s) => s.helpers)
  const name = useStore((s) => s.settings.employerName)
  const [item, setItem] = useState('')
  const nav = useNavigate()
  const toast = useToast()
  const open_ = shopping.filter((s) => !s.done)

  const add = () => {
    const v = item.trim()
    if (!v) return
    haptic('light')
    setState((s) => ({ ...s, shopping: [...s.shopping, { id: uid(), name: v, addedBy: name || 'You', createdAt: Date.now(), done: false }] }))
    setItem('')
  }

  return (
    <Sheet open={open} onClose={onClose} label="Menu" title="Unisay" action={<button className="u-done" onClick={onClose}>Done</button>}>
      <div className="u-row" style={{ margin: '4px 4px 6px', gap: 14 }}>
        <span className="u-round" style={{ width: 56, height: 56, background: 'var(--accent)', color: 'var(--accent-ink)' }}><Mark size={38} color="#FFF8EC" voice="#FFC2A4" /></span>
        <div>
          <div style={{ fontSize: 19, fontWeight: 500 }}>Speak once. Run the home.</div>
          <div className="u-muted" style={{ fontSize: 14 }}>{helpers.length} people · {open_.length} to buy</div>
        </div>
      </div>

      <p className="u-group-label">Shopping list</p>
      <div className="u-list">
        {shopping.map((s) => (
          <button key={s.id} className="u-item" onClick={() => { haptic('tick'); toggleShopping(s.id) }}>
            <span className="u-check-circle" style={s.done ? { background: 'var(--accent)', borderColor: 'transparent', color: 'var(--accent-ink)' } : undefined}>{s.done && <Check size={16} />}</span>
            <span style={{ flex: 1, textDecoration: s.done ? 'line-through' : undefined, color: s.done ? 'var(--muted)' : undefined }}>
              {s.name}
              <small>Added by {s.addedBy}</small>
            </span>
          </button>
        ))}
        <form className="u-item" onSubmit={(e) => { e.preventDefault(); add() }}>
          <ShoppingBasket size={22} className="u-muted" />
          <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Add an item" aria-label="Add shopping item" style={{ flex: 1, border: 0, outline: 'none', background: 'transparent', fontSize: 17 }} />
          <button className="u-icon-btn" style={{ width: 40, height: 40 }} aria-label="Add" disabled={!item.trim()}><Plus size={20} /></button>
        </form>
      </div>
      <div className="u-row" style={{ gap: 8, marginTop: 10 }}>
        {open_.length > 0 && (
          <a className="u-chip" href={`https://wa.me/?text=${encodeURIComponent('Shopping list:\n' + open_.map((s) => `• ${s.name}`).join('\n'))}`} target="_blank" rel="noreferrer" onClick={() => haptic('light')}>
            <Share2 size={15} /> Share on WhatsApp
          </a>
        )}
        {shopping.some((s) => s.done) && <button className="u-chip" onClick={() => { haptic('light'); clearDoneShopping() }}>Clear bought</button>}
      </div>

      <p className="u-group-label">This month</p>
      <div className="u-list">
        <button className="u-item" onClick={() => {
          helpers.forEach((h) => sendBill(h))
          haptic('success')
          toast(`Voice bills sent to ${helpers.length} people, each in their language.`)
          onClose()
        }}>
          <Receipt size={22} />
          <span style={{ flex: 1 }}>Send month-end bills<small>Each person hears their own bill</small></span>
          <ChevronRight size={20} className="u-muted" />
        </button>
        <button className="u-item" onClick={() => { haptic('light'); onClose(); nav('/app/ledger') }}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d="M4 5.5C7 4 10 4 12 6v13c-2-2-5-2-8-.5zM20 5.5C17 4 14 4 12 6v13c2-2 5-2 8-.5z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
          <span style={{ flex: 1 }}>Open the ledger</span>
          <ChevronRight size={20} className="u-muted" />
        </button>
      </div>

      <p className="u-group-label">More</p>
      <div className="u-list">
        <button className="u-item" onClick={() => { haptic('light'); onPhones() }}>
          <Smartphone size={22} />
          <span style={{ flex: 1 }}>Helper phones<small>See exactly what each helper hears</small></span>
          <ChevronRight size={20} className="u-muted" />
        </button>
        <button className="u-item" onClick={() => { haptic('light'); onSettings() }}>
          <Settings size={22} />
          <span style={{ flex: 1 }}>Settings</span>
          <ChevronRight size={20} className="u-muted" />
        </button>
      </div>
    </Sheet>
  )
}
