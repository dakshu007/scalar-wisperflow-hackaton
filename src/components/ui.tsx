import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AudioLines, House, ListTodo, Settings, SquarePen, Wallet, ChevronRight, Menu, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { haptic } from '../lib/device'
import type { Helper } from '../lib/types'
import { ROLES } from '../lib/i18n'

export function Logo({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const c = dark ? '#FFFFEB' : '#1A1A1A'
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="26" height="24" viewBox="0 0 26 24" fill="none" aria-hidden>
        <path d="M2 11 13 2l11 9" stroke={c} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <g stroke={c} strokeWidth="2.4" strokeLinecap="round">
          <path d="M7 15v4" /><path d="M11 12v10" /><path d="M15 14v6" /><path d="M19 16v2" />
        </g>
      </svg>
      <span className="text-[21px] font-bold tracking-tight" style={{ color: c }}>GharBolo</span>
    </span>
  )
}

/** The black "flow pill" with live bars — the signature element. */
export function FlowPill({ levels, active, thinking, size = 'md' }: { levels?: number[]; active?: boolean; thinking?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const bars = levels ?? Array(14).fill(0.15)
  const shown = size === 'lg' ? bars : bars.slice(-14)
  const h = size === 'lg' ? 56 : size === 'md' ? 36 : 22
  return (
    <div className="inline-flex items-center justify-center gap-[3px] rounded-full bg-ink px-4 ring-2 ring-cream" style={{ height: h + 18, boxShadow: '0 0 0 1.5px #1A1A1A' }}>
      {shown.map((v, i) =>
        thinking ? (
          <span key={i} className="block w-[3px] rounded-full bg-cream" style={{ height: h * 0.7, animation: `barwave 0.9s ${(i * 0.07).toFixed(2)}s ease-in-out infinite` }} />
        ) : (
          <motion.span
            key={i}
            className="block w-[3px] rounded-full bg-cream"
            animate={{ height: Math.max(4, (active ? v : 0.12 + (i % 3) * 0.06) * h) }}
            transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          />
        ),
      )}
    </div>
  )
}

export function Bars({ n = 28, seed = 1, playing = false, color = 'currentColor', progress = 0 }: { n?: number; seed?: number; playing?: boolean; color?: string; progress?: number }) {
  const heights = useMemo(() => Array.from({ length: n }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(seed * 7.13 + i * 1.71) * Math.cos(i * 0.37 + seed))), [n, seed])
  return (
    <div className="flex h-8 items-center gap-[3px]">
      {heights.map((v, i) => (
        <motion.span
          key={i}
          className="block w-[3px] rounded-full"
          style={{ background: color, opacity: i / n <= progress ? 1 : 0.35 }}
          animate={playing ? { height: [v * 28, Math.max(4, (1 - v) * 28), v * 28] } : { height: Math.max(4, v * 28) }}
          transition={playing ? { duration: 0.6 + (i % 5) * 0.08, repeat: Infinity } : { duration: 0.2 }}
        />
      ))}
    </div>
  )
}

export function Avatar({ helper, size = 40 }: { helper: Helper; size?: number }) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-full border border-ink/15 font-semibold text-ink"
      style={{ width: size, height: size, background: helper.color, fontSize: size * 0.4 }}
      aria-hidden
    >
      {helper.name[0]}
      <span className="absolute -bottom-1 -right-1 grid place-items-center rounded-full bg-cream text-[11px] leading-none" style={{ width: size * 0.48, height: size * 0.48, fontSize: size * 0.26 }}>
        {ROLES[helper.role].emoji}
      </span>
    </span>
  )
}

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`text-[12px] font-semibold uppercase tracking-[0.18em] text-muted ${className}`}>{children}</p>
}

const navigation = [
  { to: '/app', label: 'Chat', icon: AudioLines },
  { to: '/app/tasks', label: 'Tasks', icon: ListTodo },
  { to: '/app/studio', label: 'Studio', icon: SquarePen },
  { to: '/app/household', label: 'Household', icon: House },
]
const destinations = [...navigation, { to: '/app/hisaab', label: 'Hisaab', icon: Wallet }, { to: '/app/helpers', label: 'Settings', icon: Settings }]

export function AppNav() {
  const location = useLocation()
  const name = useStore(s => s.settings.employerName)
  const drawer = useRef<HTMLDialogElement>(null)
  function navItem({ to, label, icon: Icon }: typeof navigation[number]) {
    return <NavLink key={to} to={to} end onClick={() => { if (location.pathname !== to) haptic() }}>
      <Icon size={21} strokeWidth={1.8}/><span>{label}</span>
    </NavLink>
  }
  return <>
    <header className="ghar-header">
      <button className="menu-trigger" aria-label="Open navigation" onClick={() => { haptic(); drawer.current?.showModal() }}><Menu size={20} /></button>
      <Link to="/app" className="brand-lockup" aria-label="GharBolo home"><span className="roof-mark"><House size={22} strokeWidth={1.8}/></span></Link>
      <Link to="/app/helpers" className="profile-key" onClick={() => haptic()} aria-label="Settings and helpers">{name.trim().charAt(0).toUpperCase() || <Settings size={17} />}</Link>
    </header>
    <dialog ref={drawer} className="house-drawer" onClick={event => { if (event.target === drawer.current) drawer.current.close() }}>
      <div><div className="drawer-top"><h2>Your household</h2><button aria-label="Close navigation" onClick={() => drawer.current?.close()}><X size={18}/></button></div>
        {destinations.map(({to, label, icon: Icon}) => <Link key={to} to={to} onClick={() => { haptic(); drawer.current?.close() }}><Icon size={19}/>{label}<ChevronRight size={16}/></Link>)}
      </div>
    </dialog>
    <nav className="ghar-nav" aria-label="GharBolo">
      <div className="ghar-nav-group">{navigation.slice(0, 3).map(navItem)}</div>
      {navItem(navigation[3])}
    </nav>
  </>
}

/* ---------------- Toasts ---------------- */

interface ToastItem { id: number; text: string; action?: { label: string; run: () => void }; ms: number }
const ToastCtx = createContext<(t: Omit<ToastItem, 'id' | 'ms'> & { ms?: number }) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const n = useRef(0)
  const push = useCallback((t: Omit<ToastItem, 'id' | 'ms'> & { ms?: number }) => {
    const id = ++n.current
    const ms = t.ms ?? 4000
    setItems((x) => [...x, { ...t, id, ms }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), ms)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className="pointer-events-auto relative flex max-w-md items-center gap-4 overflow-hidden rounded-2xl bg-ink px-4 py-3 text-[14px] text-cream shadow-xl"
            >
              <span>{t.text}</span>
              {t.action && (
                <button
                  className="shrink-0 rounded-lg bg-lilac px-2.5 py-1 text-[13px] font-semibold text-ink"
                  onClick={() => {
                    t.action!.run()
                    setItems((x) => x.filter((i) => i.id !== t.id))
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <motion.span className="absolute bottom-0 left-0 h-[3px] bg-lilac" initial={{ width: '100%' }} animate={{ width: 0 }} transition={{ duration: t.ms / 1000, ease: 'linear' }} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-[28px] bg-cream p-5 shadow-2xl sm:rounded-[28px] sm:p-7"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-ink/15 sm:hidden" />
            {title}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
