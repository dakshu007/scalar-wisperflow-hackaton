/** The household's shared shopping list - helpers add to it by voice. */
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setState, uid, useStore } from '../../lib/store'
import { clearDoneShopping, toggleShopping } from '../../lib/actions'
import { haptic } from '../../lib/native'
import { prettyPhone, waNumber, waUrl } from '../../lib/whatsapp'
import { IBasket, ICheck, IPlus, IShare, IWhatsApp } from '../ui/Icons'
import { Sheet } from '../ui/kit'

export function ShoppingSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const shopping = useStore((s) => s.shopping)
  const name = useStore((s) => s.settings.employerName)
  const [item, setItem] = useState('')
  const shop = useStore((s) => s.settings.shopPhone ?? '')
  const [shopEdit, setShopEdit] = useState(false)
  const [shopText, setShopText] = useState('')
  const shopTo = waNumber(shop)
  const toBuy = shopping.filter((s) => !s.done)

  const add = () => {
    const v = item.trim()
    if (!v) return
    haptic('light')
    setState((s) => ({ ...s, shopping: [...s.shopping, { id: uid(), name: v, addedBy: name || 'You', createdAt: Date.now(), done: false }] }))
    setItem('')
  }

  return (
    <Sheet open={open} onClose={onClose} label="Shopping list" title="Shopping list" action={<button className="u-done" onClick={onClose}>Done</button>}>
      <p className="u-muted" style={{ margin: '0 6px 12px' }}>When a helper says “gas khatam”, it lands here.</p>
      <div className="u-list">
        <AnimatePresence initial={false}>
          {shopping.map((s) => (
            <motion.button layout key={s.id} className="u-item" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} onClick={() => { haptic('tick'); toggleShopping(s.id) }}>
              <span className="u-check-circle" style={s.done ? { background: 'var(--accent)', borderColor: 'transparent', color: 'var(--accent-ink)' } : undefined}>{s.done && <ICheck size={16} />}</span>
              <span style={{ flex: 1, textDecoration: s.done ? 'line-through' : undefined, color: s.done ? 'var(--muted)' : undefined }}>
                {s.name}
                <small>Added by {s.addedBy}</small>
              </span>
            </motion.button>
          ))}
        </AnimatePresence>
        <form className="u-item" onSubmit={(e) => { e.preventDefault(); add() }}>
          <IBasket size={22} className="u-muted" />
          <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Add an item" aria-label="Add shopping item" style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontSize: 17 }} />
          <button className="u-icon-btn" style={{ width: 40, height: 40 }} aria-label="Add" disabled={!item.trim()}><IPlus size={22} /></button>
        </form>
      </div>
      <div className="u-row" style={{ gap: 8, marginTop: 12 }}>
        {toBuy.length > 0 && (
          <a className={`u-chip${shopTo ? ' on' : ''}`} href={waUrl(shopTo, `${name ? `${name}: ` : ''}Please send these:\n` + toBuy.map((s) => `• ${s.name}`).join('\n'))} target="_blank" rel="noreferrer" onClick={() => haptic('light')}>
            {shopTo ? <><IWhatsApp size={16} /> Send to the shop</> : <><IShare size={16} /> Share on WhatsApp</>}
          </a>
        )}
        {shopping.some((s) => s.done) && <button className="u-chip" onClick={() => { haptic('light'); clearDoneShopping() }}>Clear bought</button>}
      </div>
      {/* The shop's own WhatsApp number: saved once, then the list goes there in one tap. */}
      {shopEdit ? (
        <form className="u-item" style={{ marginTop: 10 }} onSubmit={(e) => {
          e.preventDefault()
          const digits = shopText.trim()
          if (digits && !waNumber(digits)) return
          setState((s) => ({ ...s, settings: { ...s.settings, shopPhone: digits || undefined } }))
          setShopEdit(false)
          haptic('success')
        }}>
          <input value={shopText} onChange={(e) => setShopText(e.target.value)} inputMode="tel" autoFocus placeholder="Shop's WhatsApp number" aria-label="Shop's WhatsApp number" style={{ flex: 1, minWidth: 0, border: 0, outline: 'none', background: 'transparent', fontSize: 17 }} />
          <button className="u-chip on" disabled={Boolean(shopText.trim()) && !waNumber(shopText)}>Save</button>
        </form>
      ) : (
        <button className="u-shop-set" onClick={() => { setShopText(shop); setShopEdit(true) }}>
          {shopTo ? `Shop: ${prettyPhone(shop)} · change` : 'Add your shop\'s WhatsApp number, and the list goes there in one tap'}
        </button>
      )}
    </Sheet>
  )
}
