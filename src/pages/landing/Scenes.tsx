/**
 * The small moving pictures further down the landing page: the three steps, the month's bill and a counter.
 * Each one plays once, when it first comes into view. One that is already on the screen plays at once,
 * and with "reduce motion" on every picture simply shows its end state.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Orb } from '../../app/ui/Orb'
import { ICheck, IPlay } from '../../app/ui/Icons'

/** 'wait' only for a picture that starts below the screen; it turns 'in' the first time it is seen. */
export function usePlay<T extends HTMLElement>(): [RefObject<T>, 'wait' | 'in'] {
  const still = useReducedMotion()
  const box = useRef<T>(null)
  const [state, setState] = useState<'wait' | 'in'>('in')
  // Decided before the first paint, so a picture below the screen never starts and then stops.
  useLayoutEffect(() => {
    const el = box.current
    if (still || !el || typeof IntersectionObserver === 'undefined') { setState('in'); return }
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) { setState('in'); return }
    setState('wait')
    const o = new IntersectionObserver((seen) => {
      if (seen.some((e) => e.isIntersecting)) { setState('in'); o.disconnect() }
    }, { rootMargin: '0px 0px -12% 0px' })
    o.observe(el)
    return () => o.disconnect()
  }, [still])
  return [box, state]
}

/** A number that counts up once when `go` turns true. Until then it waits at 0; with "reduce motion" it is simply the number. */
export function CountUp({ to, go, ms = 1100, format = (n: number) => String(n) }: { to: number; go: boolean; ms?: number; format?: (n: number) => string }) {
  const still = useReducedMotion()
  const [n, setN] = useState(to)
  useEffect(() => {
    if (still) { setN(to); return }
    if (!go) { setN(0); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms)
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    setN(0)
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [go, to, ms, still])
  return <>{format(n)}</>
}

/** Step 1: the orb speaks, rings go out. */
export function ArtSpeak({ on }: { on: boolean }) {
  const still = useReducedMotion()
  return (
    <div className="lp-art speak" aria-hidden>
      <span className="ring" /><span className="ring" /><span className="ring" />
      <Orb size={120} mode={on && !still ? 'speaking' : 'idle'} draw={false} />
    </div>
  )
}

/** Step 2: one card per person, each ticked in turn. */
export function ArtCheck() {
  const rows = [['#F0D7FF', 72], ['#CFF5DC', 56], ['#FFE58A', 64]] as const
  return (
    <div className="lp-art check" aria-hidden>
      {rows.map(([c, w], i) => (
        <span className="mini" key={c} style={{ '--i': i } as CSSProperties}>
          <i className="dot" style={{ background: c }} />
          <i className="bars"><i style={{ width: `${w}%` }} /><i style={{ width: `${w - 22}%` }} /></i>
          <svg className="tick" viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="11" /><path d="M7 12.4l3.3 3.2L17.2 8.8" pathLength={1} /></svg>
        </span>
      ))}
    </div>
  )
}

const HEAR_BARS = [8, 14, 20, 12, 24, 16, 9, 18, 26, 14, 10, 20, 15, 8, 12, 6]

/** Step 3: a voice note arrives and plays, and an "Okay" comes back. */
export function ArtHear() {
  return (
    <div className="lp-art hear" aria-hidden>
      <span className="msg">
        <span className="play"><IPlay size={16} /></span>
        <span className="bars">{HEAR_BARS.map((h, k) => <i key={k} style={{ height: h, animationDelay: `${k * 0.07}s` }} />)}</span>
      </span>
      <span className="back"><ICheck size={16} /> Okay</span>
    </div>
  )
}

/** The month for Sunita, as the stage demo ends it: salary, paid leave with no cut, the ₹500 advance, ₹5,500 to pay. */
export function LedgerCard() {
  const [box, state] = usePlay<HTMLDivElement>()
  const rows: [string, string, string?][] = [
    ['Salary', '₹6,000'],
    ['2 days paid leave', 'No cut'],
    ['Advance', '- ₹500', 'minus'],
  ]
  return (
    <div className="lp-ledger" ref={box} data-play={state}>
      <div className="lp-ledger-top">
        <span className="lp-ledger-av" aria-hidden>S</span>
        <span><b>Sunita</b><small>Cook, hears Bengali</small></span>
        <span className="lp-ledger-month">This month</span>
      </div>
      <ul>
        {rows.map(([k, v, cls], i) => (
          <li key={k} style={{ '--i': i } as CSSProperties}><span>{k}</span><b className={cls}>{v}</b></li>
        ))}
      </ul>
      <p className="lp-ledger-total"><span>To pay</span><b>₹<CountUp to={5500} go={state === 'in'} ms={1300} format={(n) => n.toLocaleString('en-IN')} /></b></p>
      <p className="lp-ledger-hear">
        <span className="pill"><IPlay size={14} /> English</span>
        <span className="pill"><IPlay size={14} /> <span lang="bn">বাংলা</span></span>
        <span className="lbl">Both sides hear it</span>
      </p>
    </div>
  )
}
