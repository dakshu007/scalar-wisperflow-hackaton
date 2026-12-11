/**
 * The grey hint in a box is never cut. A browser clips a hint that is wider than its box, with no "...":
 * "Who helps at home?" became "Who helps at". On a narrow phone the hint is set a little smaller, until all of it fits.
 * Use: `const box = useFitHint<HTMLInputElement>(hint)` and `<input ref={box} placeholder={hint} />`.
 * The size is handed to CSS as `--hint` (see `::placeholder` in app.css).
 */
import { useLayoutEffect, useState } from 'react'

const SMALLEST = 12

export function useFitHint<T extends HTMLInputElement | HTMLTextAreaElement>(hint: string) {
  // A callback ref, kept in state: the box may appear later than the screen around it (the talk panel does).
  const [el, setEl] = useState<T | null>(null)
  useLayoutEffect(() => {
    if (!el) return
    const fit = () => {
      const cs = getComputedStyle(el)
      const have = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2
      const ctx = document.createElement('canvas').getContext('2d')
      if (!ctx || have <= 0) return
      const size = parseFloat(cs.fontSize)
      ctx.font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`
      const need = ctx.measureText(hint).width
      el.style.setProperty('--hint', need > have ? `${Math.max(SMALLEST, Math.floor((size * have * 10) / need) / 10)}px` : `${size}px`)
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    void document.fonts?.ready.then(fit)
    return () => watch.disconnect()
  }, [el, hint])
  return setEl
}
