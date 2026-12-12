/**
 * The Unisay mark: a violet speech bubble holding a "U", and three marigold voice bars
 * rising out of the U. Uni (one) + say (a voice): the home's one voice, held by the U.
 * At rest the bars are still; while listening they rise with your voice like a level meter,
 * while thinking they ripple, and while speaking they sway.
 * (The name Orb is kept so every screen that shows the mark stays the same.)
 */
import { useEffect, useId, useRef } from 'react'

export type OrbMode = 'idle' | 'listening' | 'thinking' | 'speaking'

export const MARK_BUBBLE = 'M34,16 H66 A20,20 0 0 1 86,36 V58 A20,20 0 0 1 66,78 H47 L29,90 L32,77.4 A20,20 0 0 1 14,58 V36 A20,20 0 0 1 34,16 Z'
export const MARK_U = 'M35.5,31 V48.5 A14.5,14.5 0 0 0 64.5,48.5 V31'
const XS = [43.5, 50, 56.5]
const FLOOR = 55
export const MARK_REST = [8, 15, 8]

export function markBars(h: number[]) {
  return XS.map((x, i) => `M${x},${(FLOOR - Math.max(1, h[i])).toFixed(1)} V${FLOOR}`).join(' ')
}

export function Orb({ size = 40, mode = 'idle', level = 0, line = 'var(--orb-line)', fill = 'var(--orb)', bars = 'var(--orb-bars)', draw = true }: {
  size?: number
  mode?: OrbMode
  level?: number
  /** The U. */
  line?: string
  /** The bubble. */
  fill?: string
  /** The voice bars. */
  bars?: string
  draw?: boolean
}) {
  const path = useRef<SVGPathElement>(null)
  const lvl = useRef(level)
  lvl.current = level
  const id = useId().replace(/:/g, '')

  useEffect(() => {
    const el = path.current
    if (!el) return
    if (mode === 'idle') {
      el.setAttribute('d', markBars(MARK_REST))
      return
    }
    let raf = 0
    const cur = [...MARK_REST]
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      for (let i = 0; i < 3; i++) {
        const shape = i === 1 ? 1 : 0.72
        const target = mode === 'listening'
          ? 5 + Math.min(1, lvl.current * 2.2) * 21 * shape * (0.78 + 0.22 * Math.sin(t * 10 + i * 2.1))
          : mode === 'thinking'
            ? 6 + 14 * Math.max(0, Math.sin(t * 5.5 - i * 1.1))
            : 7 + 14 * shape * (0.55 + 0.45 * Math.sin(t * 6.5 + i * 1.6))
        cur[i] += (target - cur[i]) * 0.24
      }
      el.setAttribute('d', markBars(cur))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className={draw ? 'u-orb-draw' : undefined}>
      <defs>
        <linearGradient id={`og${id}`} x1="0" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#1a0a5c" stopOpacity="0.22" />
        </linearGradient>
      </defs>
      <path className="u-orb-dot" d={MARK_BUBBLE} fill={fill} />
      <path d={MARK_BUBBLE} fill={`url(#og${id})`} />
      <path d={MARK_U} fill="none" stroke={line} strokeWidth="7" strokeLinecap="round" pathLength={1} className="u-orb-line" />
      <path ref={path} d={markBars(MARK_REST)} fill="none" stroke={bars} strokeWidth="5" strokeLinecap="round" className="u-orb-bars" />
    </svg>
  )
}
