/**
 * Lighter effects for older phones. Glass (a blur of what is behind the bars) is lovely on a strong phone
 * and costs frames on a weak one. A phone with little memory or few cores, one that asks for reduced motion
 * or data saving, or one that turns out to draw slowly, gets solid bars and fewer moving parts instead.
 * The slow-drawing finding is kept for three days, so the next start is light at once.
 */
import { useEffect, useState } from 'react'

const KEY = 'unisay:lite'
const KEEP_MS = 3 * 24 * 3600 * 1000

function remembered(): boolean {
  try {
    const at = Number(localStorage.getItem(KEY) || 0)
    return at > 0 && Date.now() - at < KEEP_MS
  } catch {
    return false
  }
}

/** What the phone says about itself. */
export function weakDevice(): boolean {
  if (typeof window === 'undefined') return false
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true
  if (window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches) return true
  if (n.connection?.saveData) return true
  if (typeof n.deviceMemory === 'number' && n.deviceMemory < 4) return true
  if (typeof n.hardwareConcurrency === 'number' && n.hardwareConcurrency > 0 && n.hardwareConcurrency < 4) return true
  return false
}

/**
 * After the first screen has settled, count 90 frames. If the middle frame took longer than 28 ms
 * (fewer than about 35 frames a second while nothing heavy is happening), this phone draws slowly.
 */
function measureFrames(onSlow: () => void) {
  let cancelled = false
  const start = window.setTimeout(() => {
    if (document.hidden) return
    const times: number[] = []
    let last = 0
    const tick = (now: number) => {
      if (cancelled || document.hidden) return
      if (last) times.push(now - last)
      last = now
      if (times.length < 90) return void requestAnimationFrame(tick)
      times.sort((a, b) => a - b)
      if (times[Math.floor(times.length / 2)] > 28) onSlow()
    }
    requestAnimationFrame(tick)
  }, 2500)
  return () => { cancelled = true; clearTimeout(start) }
}

/** True when this phone should get the lighter look. Measures once per start (not inside the stage's frames). */
export function useLite(): boolean {
  const [lite, setLite] = useState(() => weakDevice() || remembered())
  useEffect(() => {
    if (lite || window.top !== window) return
    return measureFrames(() => {
      try { localStorage.setItem(KEY, String(Date.now())) } catch { /* storage full: light for this start only */ }
      setLite(true)
    })
  }, [lite])
  return lite
}
