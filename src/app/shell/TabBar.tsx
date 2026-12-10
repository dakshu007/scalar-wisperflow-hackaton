/**
 * Floating glass tab bar. Tap a tab, or press and slide across the bar:
 * the pill follows your finger with a haptic tick per tab and you land on
 * the tab you release over.
 */
import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { IAsk, IHome, ILedger, IPeople, IPhone } from '../ui/Icons'
import { haptic } from '../../lib/native'
import { scrollPageTop } from '../../lib/layers'
import { useTr } from '../../lib/uiText'

export const TABS = [
  { to: '/app', label: 'Home', icon: IHome },
  { to: '/app/people', label: 'People', icon: IPeople },
  { to: '/app/ledger', label: 'Ledger', icon: ILedger },
  { to: '/app/ask', label: 'Ask', icon: IAsk },
] as const

export function activeTab(pathname: string) {
  const i = TABS.findIndex((t) => t.to !== '/app' && pathname.startsWith(t.to))
  return i < 0 ? 0 : i
}

export function TabBar({ badge, onSide }: { badge?: number; onSide: () => void }) {
  const nav = useNavigate()
  const { pathname } = useLocation()
  const current = activeTab(pathname)
  const tl = useTr()
  const bar = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const pressing = hover !== null
  const shown = hover ?? current

  const indexAt = (x: number) => {
    const r = bar.current!.getBoundingClientRect()
    return Math.max(0, Math.min(TABS.length - 1, Math.floor(((x - r.left) / r.width) * TABS.length)))
  }

  const go = (i: number) => {
    if (i === current) {
      scrollPageTop(true)
      return
    }
    haptic('light')
    nav(TABS[i].to, { replace: true })
  }

  return (
    <nav className="u-dock" aria-label="Main">
      <div
        ref={bar}
        className={`u-tabs u-glass${pressing ? ' pressing' : ''}`}
        data-tip="tabs"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          const i = indexAt(e.clientX)
          haptic('tick')
          setHover(i)
        }}
        onPointerMove={(e) => {
          if (hover === null) return
          const i = indexAt(e.clientX)
          if (i !== hover) {
            haptic('tick')
            setHover(i)
          }
        }}
        onPointerUp={() => {
          if (hover === null) return
          const i = hover
          setHover(null)
          go(i)
        }}
        onPointerCancel={() => setHover(null)}
      >
        {/* One pill, moved with a transform: smooth even while the next screen is loading. */}
        <span className="u-tab-pill" aria-hidden style={{ width: `calc((100% - 10px) / ${TABS.length})`, transform: `translateX(${shown * 100}%)` }} />
        {TABS.map((t, i) => {
          const Icon = t.icon
          return (
            <button
              key={t.to}
              type="button"
              className="u-tab"
              aria-current={i === current ? 'page' : undefined}
              aria-label={t.label}
              // Pointer users are handled by the bar; this keeps keyboard and screen readers working.
              onClick={(e) => { if (e.detail === 0) go(i) }}
            >
              <span className="u-tab-ic" style={{ transform: pressing && i === shown ? 'scale(1.12)' : undefined }}>
                <Icon size={25} strokeWidth={i === current ? 2.1 : 1.8} filled={i === current} />
              </span>
              <span style={{ position: 'relative', zIndex: 1, fontWeight: i === current ? 600 : 500 }}>{tl(t.label.toLowerCase() as 'home' | 'people' | 'ledger' | 'ask')}</span>
              {t.to === '/app' && !!badge && <span className="u-badge">{badge}</span>}
            </button>
          )
        })}
      </div>
      <button type="button" className="u-side u-glass" data-tip="side" aria-label="Helper phones" onClick={() => { haptic('light'); onSide() }}>
        <IPhone size={25} />
      </button>
    </nav>
  )
}
