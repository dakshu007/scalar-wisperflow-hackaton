/**
 * The Unisay orb: a soft circle crossed by one hand-drawn voice line.
 * At rest the line is calm; while listening it moves with your voice,
 * while thinking it ripples, and while speaking it sways.
 */
import { useEffect, useId, useRef } from 'react'

export type OrbMode = 'idle' | 'listening' | 'thinking' | 'speaking'

// Fixed hand jitter so the line never looks machine-perfect.
const JITTER = Array.from({ length: 29 }, (_, i) => Math.sin(i * 2.37 + 1.1) * 0.55 + Math.cos(i * 1.13) * 0.35)

function wavePath(t: number, amp: number) {
  const n = 28
  const pts: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const x = 6 + (i * 88) / n
    const env = Math.pow(Math.sin((Math.PI * i) / n), 0.9)
    const y = 50 + amp * env * Math.sin(i * 0.78 - t * 5.2) + amp * 0.35 * env * Math.sin(i * 1.9 + t * 3.1) + JITTER[i] * (0.6 + amp * 0.05)
    pts.push([x, y])
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += ` Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`
  }
  const last = pts[pts.length - 1]
  return `${d} L${last[0].toFixed(1)},${last[1].toFixed(1)}`
}

export function Orb({ size = 40, mode = 'idle', level = 0, line = 'var(--orb-line)', fill = 'var(--orb)', draw = true }: {
  size?: number
  mode?: OrbMode
  level?: number
  line?: string
  fill?: string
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
      el.setAttribute('d', wavePath(0.6, 1.8))
      return
    }
    let raf = 0
    let amp = 1.8
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      const target = mode === 'listening' ? 2.2 + Math.min(1, lvl.current * 2.4) * 15 : mode === 'thinking' ? 4 + Math.sin(t * 4) * 2 : 7 + Math.sin(t * 2.2) * 3
      amp += (target - amp) * 0.14
      el.setAttribute('d', wavePath(mode === 'thinking' ? t * 1.6 : t, amp))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className={draw ? 'u-orb-draw' : undefined}>
      <defs>
        <radialGradient id={`og${id}`} cx="38%" cy="34%" r="70%">
          <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle className="u-orb-dot" cx="50" cy="50" r="23" fill={fill} />
      <circle cx="50" cy="50" r="23" fill={`url(#og${id})`} />
      <path ref={path} d={wavePath(0.6, 1.8)} fill="none" stroke={line} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="u-orb-line" />
    </svg>
  )
}
