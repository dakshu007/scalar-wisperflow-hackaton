/** Left drawer: the page slides aside to reveal places and household shortcuts. */
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../../lib/store'
import { sendBill } from '../../lib/actions'
import { haptic } from '../../lib/native'
import { pushLayer } from '../../lib/back'
import { Layer, useLayer } from '../../lib/layers'
import { Orb } from '../ui/Orb'
import { IAsk, IBasket, IClose, IHome, ILedger, IPeople, IPhone, IReceipt, ISettings } from '../ui/Icons'
import { useToast } from '../ui/kit'
import { TABS, activeTab } from './TabBar'

const TAB_ICONS = [IHome, IPeople, ILedger, IAsk]

export function Drawer({ open, onClose, onOpen }: { open: boolean; onClose: () => void; onOpen: (s: 'shopping' | 'settings' | 'phones') => void }) {
  useLayer('drawer', open)
  useEffect(() => (open ? pushLayer(onClose) : undefined), [open, onClose])
  const nav = useNavigate()
  const { pathname } = useLocation()
  const current = activeTab(pathname)
  const helpers = useStore((s) => s.helpers)
  const toBuy = useStore((s) => s.shopping.filter((x) => !x.done).length)
  const toast = useToast()
  const [tip, setTip] = useState(() => localStorage.getItem('unisay:tip') !== 'off')

  const go = (to: string) => {
    haptic('light')
    onClose()
    if (to !== pathname) nav(to, { replace: true })
  }

  return (
    <Layer>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="u-drawer-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
            <motion.nav
              className="u-drawer"
              aria-label="Menu"
              initial={{ x: '-40%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '-40%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 38 }}
            >
              <div className="u-drawer-brand"><Orb size={44} /> Unisay</div>

              {TABS.map((t, i) => {
                const Icon = TAB_ICONS[i]
                return (
                  <button key={t.to} className={`u-drawer-item${i === current ? ' on' : ''}`} onClick={() => go(t.to)}>
                    <Icon size={24} filled={i === current} />
                    <span>{t.label}<small>{['Talk to your household', `${helpers.length} people`, 'Leave, extras, advances, bills', 'Chat with Unisay: your home, plans, anything'][i]}</small></span>
                  </button>
                )
              })}

              <div style={{ height: 1, background: 'var(--line)', margin: '8px 6px' }} />

              <button className="u-drawer-item" onClick={() => { haptic('light'); onOpen('shopping') }}>
                <IBasket size={24} /><span>Shopping list<small>{toBuy ? `${toBuy} to buy` : 'All bought'}</small></span>
              </button>
              <button className="u-drawer-item" onClick={() => {
                helpers.forEach((h) => sendBill(h))
                haptic('success')
                toast(`Voice bills sent to ${helpers.length} people, each in their language.`)
                onClose()
              }}>
                <IReceipt size={24} /><span>Send month-end bills<small>Each person hears their own</small></span>
              </button>
              <button className="u-drawer-item" onClick={() => { haptic('light'); onOpen('phones') }}>
                <IPhone size={24} /><span>Helper phones<small>What each helper sees</small></span>
              </button>
              <button className="u-drawer-item" onClick={() => { haptic('light'); onOpen('settings') }}>
                <ISettings size={24} /><span>Settings</span>
              </button>

              {tip && (
                <div className="u-drawer-tip" style={{ position: 'relative' }}>
                  <button aria-label="Hide tip" onClick={() => { localStorage.setItem('unisay:tip', 'off'); setTip(false) }} style={{ position: 'absolute', top: 2, right: 2, width: 40, height: 40, display: 'grid', placeItems: 'center', color: 'var(--muted)' }}><IClose size={18} /></button>
                  <b style={{ paddingRight: 30 }}>Tip: hold and slide the tab bar</b>
                  Press anywhere on the bottom bar and slide your finger to switch screens.
                </div>
              )}
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </Layer>
  )
}
