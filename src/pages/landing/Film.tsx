/** A video that shows its poster and one big play button, and only starts loading when it is asked to play. */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { IPlay } from '../../app/ui/Icons'

export interface FilmHandle { play: () => void }

export const Film = forwardRef<FilmHandle, {
  src: string
  poster: string
  /** What the play button says to a screen reader: "Play the film". */
  label: string
  width?: number
  height?: number
  /** The picture above the fold loads first; one lower down waits until it is near the screen. */
  eager?: boolean
  /** Told once the visitor starts the film, so the page can move its own decorations off the picture. */
  onPlay?: () => void
}>(function Film({ src, poster, label, width = 1920, height = 1080, eager, onPlay }, ref) {
  const video = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'poster' | 'playing' | 'error'>('poster')
  // A poster below the fold is only fetched when the video is close to the screen.
  const [near, setNear] = useState(Boolean(eager) || typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const v = video.current
    if (near || !v) return
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) setNear(true) }, { rootMargin: '500px 0px' })
    o.observe(v)
    return () => o.disconnect()
  }, [near])

  const play = () => {
    const v = video.current
    if (!v || state === 'error') return
    setState('playing')
    onPlay?.()
    v.controls = true
    // A browser may refuse sound without a tap; the controls are there, so the visitor can press play.
    void v.play().catch(() => {})
    v.focus({ preventScroll: true })
  }
  useImperativeHandle(ref, () => ({
    play: () => {
      video.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      play()
    },
  }))

  return (
    <div className="lp-film" data-state={state}>
      <video
        ref={video}
        src={src}
        poster={near ? poster : undefined}
        preload="none"
        playsInline
        width={width}
        height={height}
        controls={state === 'playing'}
        tabIndex={state === 'playing' ? 0 : -1}
        aria-label={label.replace(/^Play /, '')}
        onError={() => setState('error')}
      />
      {state === 'poster' && (
        <button type="button" className="lp-film-play" onClick={play} aria-label={label}>
          <span className="lp-film-btn"><IPlay size={38} /></span>
        </button>
      )}
      {state === 'error' && (
        <p className="lp-film-err" role="status">
          This video could not load here. <a href={src}>Open the file</a>
        </p>
      )}
    </div>
  )
})
