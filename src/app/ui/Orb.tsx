/**
 * The Unisay mark: a bold "U" followed by two voice bars, "U say", on a cool sky-to-indigo tile.
 * Uni (one) + say (a voice). The bars are the voice: at rest they are still; while listening they
 * grow with your voice like a level meter, while thinking they ripple, and while speaking they sway.
 * tile={false} draws only the U and the bars (in `color`), for places that are already a tile, such as the talk button.
 * (The name Orb is kept so every screen that shows the mark stays the same.)
 */
import { useEffect, useId, useRef } from 'react'

export type OrbMode = 'idle' | 'listening' | 'thinking' | 'speaking'

/** The U, in a 100 x 100 box. */
export const MARK_U = 'M23,31 V51 A15,15 0 0 0 53,51 V31'
const BX = [65, 77]
const MID = 48.5
export const MARK_REST = [25, 9]

/** The two bars, centred on the U's middle line, `h` long each. */
export function markBars(h: number[]) {
  return BX.map((x, i) => {
    const half = Math.max(0.5, h[i]) / 2
    return `M${x},${(MID - half).toFixed(1)} V${(MID + half).toFixed(1)}`
  }).join(' ')
}

export function Orb({ size = 40, mode = 'idle', level = 0, tile = true, color = '#fff', draw = true }: {
  size?: number
  mode?: OrbMode
  level?: number
  /** Draw the gradient tile behind the U (the app icon look). */
  tile?: boolean
  /** The U and the bars. */
  color?: string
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
      for (let i = 0; i < 2; i++) {
        const shape = i === 0 ? 1 : 0.62
        const target = mode === 'listening'
          ? 8 + Math.min(1, lvl.current * 2.2) * 34 * shape * (0.8 + 0.2 * Math.sin(t * 10 + i * 2.1))
          : mode === 'thinking'
            ? 8 + 22 * Math.max(0, Math.sin(t * 5.5 - i * 1.3))
            : 9 + 22 * shape * (0.55 + 0.45 * Math.sin(t * 6.5 + i * 1.7))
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
      {tile && (
        <>
          <defs>
            <linearGradient id={`ot${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--orb-a, #5ac8fa)' }} />
              <stop offset="0.55" style={{ stopColor: 'var(--orb-b, #4361ee)' }} />
              <stop offset="1" style={{ stopColor: 'var(--orb-c, #5b45e0)' }} />
            </linearGradient>
            <linearGradient id={`os${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect className="u-orb-dot" x="4" y="4" width="92" height="92" rx="28" fill={`url(#ot${id})`} />
          <rect x="4" y="4" width="92" height="92" rx="28" fill={`url(#os${id})`} />
        </>
      )}
      <path d={MARK_U} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" pathLength={1} className="u-orb-line" />
      <path ref={path} d={markBars(MARK_REST)} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" className="u-orb-bars" />
    </svg>
  )
}
