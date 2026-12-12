/**
 * The Unisay mark: a marigold speech bubble with five voice bars inside.
 * At rest the bars are still; while listening they follow your voice,
 * while thinking they ripple from left to right, and while speaking they sway.
 * (The name Orb is kept so every screen that shows the mark stays the same.)
 */
import { useEffect, useId, useRef } from 'react'

export type OrbMode = 'idle' | 'listening' | 'thinking' | 'speaking'

const BUBBLE = 'M34,24 H66 A14,14 0 0 1 80,38 V56 A14,14 0 0 1 66,70 H47 L31,81 L35,70 H34 A14,14 0 0 1 20,56 V38 A14,14 0 0 1 34,24 Z'
const XS = [35, 42.5, 50, 57.5, 65]
const REST = [7, 13, 19, 13, 7]
const MID = 47

function barsPath(h: number[]) {
  return XS.map((x, i) => {
    const half = Math.max(1.2, h[i] / 2)
    return `M${x},${(MID - half).toFixed(1)} V${(MID + half).toFixed(1)}`
  }).join(' ')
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
      el.setAttribute('d', barsPath(REST))
      return
    }
    let raf = 0
    const cur = [...REST]
    const start = performance.now()
    const tick = (now: number) => {
      const t = (now - start) / 1000
      for (let i = 0; i < 5; i++) {
        const shape = 1 - Math.abs(i - 2) * 0.22
        const target = mode === 'listening'
          ? 5 + Math.min(1, lvl.current * 2.4) * 26 * shape * (0.75 + 0.25 * Math.sin(t * 9 + i * 1.7))
          : mode === 'thinking'
            ? 6 + 12 * Math.max(0, Math.sin(t * 5 - i * 0.9))
            : 8 + 12 * shape * (0.55 + 0.45 * Math.sin(t * 6.5 + i * 1.3))
        cur[i] += (target - cur[i]) * 0.2
      }
      el.setAttribute('d', barsPath(cur))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [mode])

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden className={draw ? 'u-orb-draw' : undefined}>
      <defs>
        <linearGradient id={`og${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path className="u-orb-dot" d={BUBBLE} fill={fill} strokeLinejoin="round" />
      <path d={BUBBLE} fill={`url(#og${id})`} />
      <path ref={path} d={barsPath(REST)} fill="none" stroke={line} strokeWidth="4.6" strokeLinecap="round" pathLength={1} className="u-orb-line" />
    </svg>
  )
}
