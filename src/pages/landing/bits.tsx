/** Small shared pieces of the landing page: links, scroll reveal, section heading, phone frame. */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { useReducedMotion } from 'framer-motion'
import QRCode from 'qrcode'

export const APK = 'https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk'
export const REPO = 'https://github.com/dakshu007/scalar-wisperflow-hackaton'
export const YOUTUBE = 'https://youtu.be/7w3tCbQ9ejs'
/** Everything is served under the Pages sub-path, so every asset URL starts here. */
export const base = import.meta.env.BASE_URL

const FONT = '500 20px "Google Sans Variable"'
const FONT_WORDS = 'Speak once. Run the home.'

/**
 * The page shows itself when its main font is in, so the first screen does not jump when the font swaps.
 * It never waits longer than 0.7 seconds, and a browser that cannot tell is not made to wait at all.
 */
export function useFontIn(): boolean {
  const [ready, setReady] = useState(() => {
    try {
      return !document.fonts?.load || document.fonts.check(FONT, FONT_WORDS)
    } catch {
      return true
    }
  })
  useLayoutEffect(() => {
    if (ready) return
    let live = true
    const show = () => { if (live) setReady(true) }
    document.fonts.load(FONT, FONT_WORDS).then(show, show)
    const t = window.setTimeout(show, 700)
    return () => { live = false; window.clearTimeout(t) }
  }, [ready])
  return ready
}

export function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    const read = () => setDark(document.documentElement.dataset.theme === 'dark')
    read()
    const o = new MutationObserver(read)
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => o.disconnect()
  }, [])
  return dark
}

/*
 * Scroll reveal that can never leave the page blank.
 * Every block is on the page from the start. Only when the visitor really scrolls are the blocks that
 * sit fully below the screen hidden, and each one rises into place as it comes up. A page that is
 * never scrolled (a full-page picture, a print, a browser whose frames have stalled) shows everything.
 */
const parked = new Set<HTMLElement>()
const waiting = new Set<HTMLElement>()
let scrolled = false
let frame = 0
let watcher: IntersectionObserver | null = null

function letIn(el: HTMLElement) {
  if (!waiting.delete(el)) return
  watcher?.unobserve(el)
  el.dataset.rv = 'in'
  // When the rise has finished the block is an ordinary block again, with its own hover and focus styles.
  const ms = 750 + 1000 * (parseFloat(el.style.getPropertyValue('--rv-d')) || 0)
  window.setTimeout(() => { if (el.dataset.rv === 'in') delete el.dataset.rv }, ms)
}

function step() {
  frame = 0
  const h = window.innerHeight
  if (scrolled) {
    for (const el of [...parked]) {
      parked.delete(el)
      // Never hide something that is already on the screen.
      if (el.getBoundingClientRect().top < h) continue
      el.dataset.rv = 'wait'
      waiting.add(el)
      if (typeof IntersectionObserver !== 'undefined') {
        watcher ??= new IntersectionObserver((seen) => { for (const e of seen) if (e.isIntersecting) letIn(e.target as HTMLElement) }, { rootMargin: '0px 0px -6% 0px' })
        watcher.observe(el)
      }
    }
  }
  // The observer does the work; this second look covers a browser where it stays silent.
  for (const el of [...waiting]) if (el.getBoundingClientRect().top < h * 0.94) letIn(el)
}
const look = () => { if (!frame) frame = requestAnimationFrame(step) }
const onScroll = () => { scrolled = true; look() }

function park(el: HTMLElement) {
  if (!parked.size && !waiting.size) {
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', look)
  }
  parked.add(el)
  if (scrolled) look()
  return () => {
    parked.delete(el)
    waiting.delete(el)
    watcher?.unobserve(el)
    delete el.dataset.rv
    if (!parked.size && !waiting.size) {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', look)
      scrolled = false
    }
  }
}

/** Content rises into place the first time it scrolls into view. With "reduce motion" on it is simply there. */
export function Reveal({ children, className, delay = 0, y = 22 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  const still = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    if (still || !el) return
    return park(el)
  }, [still])
  if (still) return <div className={className}>{children}</div>
  return (
    <div ref={box} className={className ? `lp-rv ${className}` : 'lp-rv'} style={{ '--rv-d': `${delay}s`, '--rv-y': `${y}px` } as CSSProperties}>
      {children}
    </div>
  )
}

/** `split`: on a wide screen the heading sits on the left and its sentence on the right. */
export function Head({ eyebrow, title, sub, center, split, id }: { eyebrow: string; title: ReactNode; sub?: ReactNode; center?: boolean; split?: boolean; id?: string }) {
  return (
    <Reveal className={`lp-head${center ? ' center' : ''}${split ? ' split' : ''}`}>
      <div>
        <p className="lp-eyebrow">{eyebrow}</p>
        <h2 className="lp-h2" id={id}>{title}</h2>
      </div>
      {sub && <p className="lp-sub">{sub}</p>}
    </Reveal>
  )
}

/** A real screenshot of the app in a phone frame; it follows the light or dark theme. */
export function Phone({ shot, alt, tilt = 0 }: { shot: string; alt: string; tilt?: number }) {
  const dark = useDark()
  return (
    <div className="lp-phone" style={tilt ? { transform: `rotate(${tilt}deg)` } : undefined}>
      <img src={`${base}landing/shots/${dark ? 'dark' : 'light'}-${shot}.webp`} alt={alt} loading="lazy" decoding="async" width={520} height={960} />
    </div>
  )
}

/** A small arrow for links that leave the page or jump ahead. */
export const Arrow = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5.2 12.1c4.4-.2 8.8-.2 13.4 0" /><path d="M13.2 6.6c1.9 1.7 3.7 3.5 5.5 5.5-1.8 1.9-3.6 3.7-5.5 5.4" />
  </svg>
)

export const ILock = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M6.6 10.7c3.6-.3 7.2-.3 10.8 0 .5 2.9.5 5.7 0 8.5-3.6.4-7.2.4-10.8 0-.5-2.8-.5-5.6 0-8.5z" /><path d="M8.8 10.5c-.5-3.9.6-6.2 3.2-6.2s3.7 2.3 3.2 6.2" /><path d="M12 14.2v1.9" />
  </svg>
)

export const ICode = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8.4 7.4c-1.7 1.4-3.2 2.9-4.6 4.6 1.4 1.7 2.9 3.2 4.6 4.6" /><path d="M15.6 7.4c1.7 1.4 3.2 2.9 4.6 4.6-1.4 1.7-2.9 3.2-4.6 4.6" /><path d="M13.5 5.2c-1.1 4.5-2.1 9-3 13.6" />
  </svg>
)

/** A laptop with a mouse: the visitor cannot open an Android file here, so the app is offered as a code to scan. */
export function useDesk(): boolean {
  const [desk, setDesk] = useState(() => {
    try { return window.matchMedia('(min-width: 900px) and (pointer: fine)').matches } catch { return false }
  })
  useEffect(() => {
    let m: MediaQueryList
    try { m = window.matchMedia('(min-width: 900px) and (pointer: fine)') } catch { return }
    const on = () => setDesk(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return desk
}

/**
 * "Get the Android app". On a phone it is a plain link to the app file.
 * On a laptop it opens a small panel with a code to scan, because the file is of no use on the laptop itself.
 */
export function GetApp({ className, children, desk, place = 'down' }: { className: string; children: ReactNode; desk: boolean; place?: 'down' | 'up' | 'right' }) {
  const [open, setOpen] = useState(false)
  const [qr, setQr] = useState('')
  const wrap = useRef<HTMLSpanElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    if (!qr) void QRCode.toDataURL(APK, { margin: 1, width: 320, color: { dark: '#16183d', light: '#ffffff' } }).then(setQr, () => {})
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); wrap.current?.querySelector('button')?.focus() } }
    const out = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', key)
    document.addEventListener('pointerdown', out)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', out) }
  }, [open, qr])
  useEffect(() => { if (!desk) setOpen(false) }, [desk])

  if (!desk) return <a className={className} href={APK}>{children}</a>
  return (
    <span className="lp-get" ref={wrap}>
      <button type="button" className={className} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>{children}</button>
      {open && (
        <span className="lp-get-panel" id={id} data-place={place} role="group" aria-label="Get the Android app">
          <span className="lp-get-qr">{qr && <img src={qr} alt="QR code that downloads the Unisay Android app" width={160} height={160} />}</span>
          <span className="lp-get-text">
            <b>Scan with your Android phone</b>
            <span>The camera opens the download. Free, Android 7 or newer, no account.</span>
            <a href={APK}>Or download the file here <Arrow /></a>
          </span>
        </span>
      )}
    </span>
  )
}
