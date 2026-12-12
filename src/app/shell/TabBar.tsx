/**
 * Floating glass tab bar. Tap a tab, or press and slide across the bar:
 * the pill follows your finger with a haptic tick per tab and you land on
 * the tab you release over. Beside it, the talk button: tap to talk, or hold to talk.
 */
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { IAsk, IHome, ILedger, IPeople } from '../ui/Icons'
import { Orb } from '../ui/Orb'
import { useFlow, type Mode } from '../flow/Flow'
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

/** Pressed this long, a tap becomes a hold. */
const HOLD_MS = 260

/**
 * The talk button. Tap: Unisay listens and stops when you pause.
 * Hold: it listens while you hold and stops when you let go (pauses never end it).
 * While holding, two choices rise above it: slide onto "Add people" or "Ask Unisay" and let go,
 * and it keeps listening for that.
 */
function TalkButton() {
  const { talk, holdStart, holdEnd, holdHover, holding, phase } = useFlow()
  const timer = useRef(0)
  const held = useRef(false)
  const over = useRef<Mode | null>(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const end = (ok: boolean) => {
    clearTimeout(timer.current)
    if (!held.current) return false
    held.current = false
    const onto = ok ? over.current : null
    over.current = null
    holdEnd(onto)
    return true
  }
  return (
    <button
      type="button"
      className={`u-side u-voicebtn${holding ? ' holding' : ''}${phase === 'listening' ? ' live' : ''}`}
      data-tip="side"
      aria-label="Talk to your home"
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        held.current = false
        over.current = null
        clearTimeout(timer.current)
        timer.current = window.setTimeout(() => {
          held.current = true
          haptic('heavy')
          holdStart()
        }, HOLD_MS)
      }}
      onPointerMove={(e) => {
        if (!held.current) return
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]') as HTMLElement | null
        const m = (el?.dataset.drop as Mode | undefined) ?? null
        if (m !== over.current) {
          over.current = m
          holdHover(m)
          if (m) haptic('tick')
        }
      }}
      onPointerUp={() => { if (!end(true)) talk() }}
      onPointerCancel={() => { end(false) }}
      onContextMenu={(e) => e.preventDefault()}
      // Keyboards and screen readers: Enter or Space taps it.
      onClick={(e) => { if (e.detail === 0) talk() }}
    >
      <Orb size={52} mode={phase === 'listening' ? 'listening' : phase === 'thinking' ? 'thinking' : 'idle'} level={holding ? 0.35 : 0.2} fill="#fff" line="#5a2df0" bars="#f59e1b" draw={false} />
    </button>
  )
}

export function TabBar({ badge }: { badge?: number }) {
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
      <TalkButton />
    </nav>
  )
}
