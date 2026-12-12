/** Small shared building blocks for the Unisay app. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useDragControls } from 'framer-motion'
import { IPause as Pause, IPlay as Play, ICook, IBroom, IMilk, IPaper, IIron, ICar, IUser } from './Icons'
import type { Helper, Lang } from '../../lib/types'
import { haptic } from '../../lib/native'
import { play, stopPlayback } from '../../lib/voice'
import { pushLayer } from '../../lib/back'
import { Layer, useLayer } from '../../lib/layers'
import { isFace } from '../../lib/photoPick'

/* ---------------- Avatar ---------------- */

const ROLE_ICON = { cook: ICook, maid: IBroom, milkman: IMilk, paper: IPaper, press: IIron, driver: ICar, other: IUser } as const

/** A photo, or a clean initial on a soft colour, with a small hand-drawn job badge. */
export function Avatar({ helper, size = 44, ring }: { helper: Helper; size?: number; ring?: 'ok' | 'off' }) {
  const Icon = ROLE_ICON[helper.role] ?? IUser
  const b = Math.max(18, Math.round(size * 0.42))
  return (
    <span className="u-av" style={{ width: size, height: size, background: helper.color, fontSize: size * 0.42 }} aria-hidden>
      {isFace(helper.photo) ? <img className="face" src={helper.photo} alt="" draggable={false} /> : helper.name[0]?.toUpperCase()}
      {/* On a very small avatar the job badge would cover the letter, so it is left out. */}
      {size >= 34 && (
        <span className={`role${ring === 'off' ? ' off' : ''}${helper.job?.emoji ? ' emoji' : ''}`} style={{ width: b, height: b, fontSize: Math.round(b * 0.62) }}>
          {helper.job?.emoji ? helper.job.emoji : <Icon size={Math.round(b * 0.7)} strokeWidth={2.1} />}
        </span>
      )}
    </span>
  )
}

/* ---------------- Sheet (drag down to close) ---------------- */

export function Sheet({ open, onClose, title, action, children, label }: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  action?: ReactNode
  label: string
  children: ReactNode
}) {
  const drag = useDragControls()
  useLayer('sheet', open)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const pop = pushLayer(onClose)
    return () => {
      window.removeEventListener('keydown', onKey)
      pop()
    }
  }, [open, onClose])
  return (
    <Layer>
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="u-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal
            aria-label={label}
            className="u-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) {
                haptic('tick')
                onClose()
              }
            }}
          >
            <div onPointerDown={(e) => drag.start(e)} style={{ touchAction: 'none', paddingTop: 2 }}>
              <div className="u-grabber" />
              <div className="u-sheet-head">
                {title && <h2>{title}</h2>}
                <div className="end">{action}</div>
              </div>
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
    </Layer>
  )
}

/* ---------------- Controls ---------------- */

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="u-switch"
      onClick={() => {
        haptic('tick')
        onChange(!checked)
      }}
    />
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="u-seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => {
            haptic('tick')
            onChange(o.value)
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------------- Voice playback ---------------- */

let stopOthers: (() => void) | null = null

export function usePlayer() {
  const [playing, setPlaying] = useState(false)
  const run = useRef(0)
  const toggle = useCallback(async (text: string, lang: Lang, audio?: string) => {
    if (playing) {
      stopPlayback()
      setPlaying(false)
      return { fallback: false }
    }
    stopOthers?.()
    const id = ++run.current
    stopOthers = () => setPlaying(false)
    setPlaying(true)
    haptic('light')
    const r = await play(text, lang, { audio, rate: 0.95 })
    if (run.current === id) setPlaying(false)
    return r
  }, [playing])
  useEffect(() => () => { run.current++ }, [])
  return { playing, toggle }
}

export function PlayButton({ text, lang, audio, soft, size = 40, onPlayed }: { text: string; lang: Lang; audio?: string; soft?: boolean; size?: number; onPlayed?: () => void }) {
  const { playing, toggle } = usePlayer()
  const toast = useToast()
  return (
    <button
      type="button"
      className={`u-play${soft ? ' soft' : ''}`}
      style={{ width: size, height: size }}
      aria-label={playing ? 'Stop' : 'Play'}
      onClick={async (e) => {
        e.stopPropagation()
        const r = await toggle(text, lang, audio)
        if (r.fallback && lang !== 'en') toast('No voice for this language on this phone - played in Hindi.')
        onPlayed?.()
      }}
    >
      {playing ? <Pause size={size * 0.42} fill="currentColor" strokeWidth={0} /> : <Play size={size * 0.42} fill="currentColor" strokeWidth={0} style={{ marginLeft: 2 }} />}
    </button>
  )
}

export function Wave({ seed = 1, n = 26, playing = false }: { seed?: number; n?: number; playing?: boolean }) {
  const bars = useMemo(() => Array.from({ length: n }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(seed * 3.7 + i * 1.3) * Math.cos(i * 0.41 + seed))), [n, seed])
  return (
    <span className={`u-wave${playing ? ' playing' : ''}`} aria-hidden>
      {bars.map((v, i) => (
        <i key={i} style={{ height: `${Math.max(16, v * 100)}%`, animationDelay: `${(i % 7) * 0.08}s` }} />
      ))}
    </span>
  )
}

/* ---------------- Toasts ---------------- */

interface ToastItem { id: number; text: string; action?: { label: string; run: () => void }; ms: number }
type Push = (text: string, opts?: { action?: ToastItem['action']; ms?: number }) => void
const ToastCtx = createContext<Push>(() => {})
export const useToast = () => useContext(ToastCtx)

export function Toasts({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const n = useRef(0)
  const push = useCallback<Push>((text, opts = {}) => {
    const id = ++n.current
    const ms = opts.ms ?? 3200
    setItems((x) => [...x.filter((i) => i.text !== text).slice(-1), { id, text, action: opts.action, ms }])
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), ms)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <Layer>
      <div className="u-toast-wrap" aria-live="polite">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} className="u-toast" initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.96 }}>
              <span>{t.text}</span>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    haptic('medium')
                    t.action!.run()
                    setItems((x) => x.filter((i) => i.id !== t.id))
                  }}
                >
                  {t.action.label}
                </button>
              )}
              <motion.span className="bar" initial={{ width: '100%' }} animate={{ width: 0 }} transition={{ duration: t.ms / 1000, ease: 'linear' }} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      </Layer>
    </ToastCtx.Provider>
  )
}
