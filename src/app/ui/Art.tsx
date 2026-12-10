/**
 * Line-art illustrations in a single warm stroke, drawn for Unisay.
 * They inherit theme colours through CSS variables, so they work in light and dark.
 */
import { useId, type SVGProps } from 'react'

/** A gentle displacement so strokes wobble like ink. */
function Sketch({ id }: { id: string }) {
  return (
    <defs>
      <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  )
}

const line = {
  fill: 'none',
  stroke: 'var(--illus)',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/** The Unisay mark: a roof over voice bars; one warm bar is the voice speaking. */
export function Mark({ size = 28, color = 'currentColor', voice = 'var(--warm)' }: { size?: number; color?: string; voice?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 108 108" aria-hidden>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={8}>
        <path d="M30 52 L54 32 L78 52" stroke={color} />
        <path d="M40 63v8" stroke={color} />
        <path d="M50 56v22" stroke={voice} />
        <path d="M60 60v14" stroke={color} />
        <path d="M70 64v6" stroke={color} />
      </g>
    </svg>
  )
}

/** Speaking into a home: a house, a voice bubble and three ripples reaching people. */
export function ArtHome(props: SVGProps<SVGSVGElement>) {
  const f = useId().replace(/:/g, '')
  return (
    <svg className="u-draw" viewBox="0 0 260 170" width={260} height={170} aria-hidden {...props}>
      <Sketch id={f} />
      <g {...line} filter={`url(#${f})`}>
        <path pathLength={1} className="s" style={{ animationDelay: '0.12s' }} d="M40 150 H222" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.21s' }} d="M62 150 V86 L112 48 L162 86 V150" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.30s' }} d="M54 92 L112 46 L170 92" />
        <rect pathLength={1} className="s" style={{ animationDelay: '0.39s' }} x="98" y="112" width="28" height="38" rx="3" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.48s' }} d="M76 104 h18 v16 h-18z" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.57s' }} d="M134 104 h18 v16 h-18z" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.66s' }} d="M138 62 v-16 h10 v24" />
        {/* voice bubble */}
        <path pathLength={1} className="s" style={{ animationDelay: '0.75s' }} d="M178 30 h50 a12 12 0 0 1 12 12 v18 a12 12 0 0 1 -12 12 h-30 l-12 10 v-10 h-8 a12 12 0 0 1 -12 -12 v-18 a12 12 0 0 1 12 -12z" />
        {/* plant */}
        <path pathLength={1} className="s" style={{ animationDelay: '0.93s' }} d="M196 150 v-26" />
        <path pathLength={1} className="s" style={{ animationDelay: '1.02s' }} d="M196 132 c-10 -2 -14 -10 -12 -18 c8 2 12 8 12 18z" />
        <path pathLength={1} className="s" style={{ animationDelay: '1.11s' }} d="M196 126 c8 -4 14 -2 16 -10 c-8 -2 -14 2 -16 10z" />
        <path pathLength={1} className="s" style={{ animationDelay: '1.20s' }} d="M30 150 c4 -10 10 -12 14 -8" />
      </g>
      {/* The parts that keep moving stay outside the wobble filter, so nothing repaints every frame. */}
      <g {...line}>
        <path pathLength={1} className="a" style={{ animationDelay: '0.84s' }} d="M192 50 v6 M202 44 v18 M212 47 v12 M222 51 v4" stroke="var(--illus-2)" />
      </g>
    </svg>
  )
}

/** Connecting a brain: a plug meeting its socket with a small spark. */
export function ArtConnect(props: SVGProps<SVGSVGElement>) {
  const f = useId().replace(/:/g, '')
  return (
    <svg className="u-draw" viewBox="0 0 260 150" width={260} height={150} aria-hidden {...props}>
      <Sketch id={f} />
      <g {...line} filter={`url(#${f})`}>
        <path pathLength={1} className="s" style={{ animationDelay: '0.12s' }} d="M20 96 C 52 96, 60 76, 92 76" />
        <rect pathLength={1} className="s" style={{ animationDelay: '0.21s' }} x="92" y="60" width="34" height="32" rx="8" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.30s' }} d="M126 68 h14 M126 84 h14" />
        <rect pathLength={1} className="s" style={{ animationDelay: '0.39s' }} x="156" y="58" width="36" height="36" rx="10" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.48s' }} d="M168 70 v4 M180 70 v4" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.57s' }} d="M192 76 C 216 76, 226 104, 246 104" />
      </g>
      {/* The parts that keep moving stay outside the wobble filter, so nothing repaints every frame. */}
      <g {...line}>
        <path pathLength={1} className="a" style={{ animationDelay: '0.66s' }} d="M146 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" stroke="var(--illus-2)" />
        <path pathLength={1} className="a" style={{ animationDelay: '0.75s' }} d="M124 28 v8 M120 32 h8" stroke="var(--illus-2)" />
      </g>
    </svg>
  )
}

/** People who keep a home running, each with a bubble in their own script. */
export function ArtPeople(props: SVGProps<SVGSVGElement>) {
  const f = useId().replace(/:/g, '')
  return (
    <svg className="u-draw" viewBox="0 0 260 160" width={260} height={160} aria-hidden {...props}>
      <Sketch id={f} />
      <g {...line} filter={`url(#${f})`}>
        <circle pathLength={1} className="s" style={{ animationDelay: '0.12s' }} cx="70" cy="92" r="16" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.21s' }} d="M42 146 c2 -22 14 -32 28 -32 s26 10 28 32" />
        <circle pathLength={1} className="s" style={{ animationDelay: '0.30s' }} cx="130" cy="84" r="18" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.39s' }} d="M98 146 c2 -26 16 -38 32 -38 s30 12 32 38" />
        <circle pathLength={1} className="s" style={{ animationDelay: '0.48s' }} cx="190" cy="92" r="16" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.57s' }} d="M162 146 c2 -22 14 -32 28 -32 s26 10 28 32" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.66s' }} d="M46 40 h44 a8 8 0 0 1 8 8 v12 a8 8 0 0 1 -8 8 h-26 l-8 8 v-8 h-10 a8 8 0 0 1 -8 -8 v-12 a8 8 0 0 1 8 -8z" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.84s' }} d="M170 28 h44 a8 8 0 0 1 8 8 v12 a8 8 0 0 1 -8 8 h-10 v8 l-8 -8 h-26 a8 8 0 0 1 -8 -8 v-12 a8 8 0 0 1 8 -8z" />
      </g>
      {/* The parts that keep moving stay outside the wobble filter, so nothing repaints every frame. */}
      <g {...line}>
        <path pathLength={1} className="a" style={{ animationDelay: '0.75s' }} d="M54 54 c6 -6 10 6 16 0 s10 6 16 0" stroke="var(--illus-2)" />
        <path pathLength={1} className="a" style={{ animationDelay: '0.93s' }} d="M178 42 c4 -6 8 4 12 -2 s8 4 12 -2 s6 4 8 0" stroke="var(--illus-2)" />
      </g>
    </svg>
  )
}

/** The ledger: an open book and a coin. */
export function ArtLedger(props: SVGProps<SVGSVGElement>) {
  const f = useId().replace(/:/g, '')
  return (
    <svg className="u-draw" viewBox="0 0 260 150" width={260} height={150} aria-hidden {...props}>
      <Sketch id={f} />
      <g {...line} filter={`url(#${f})`}>
        <path pathLength={1} className="s" style={{ animationDelay: '0.12s' }} d="M40 40 c26 -10 56 -10 86 6 v90 c-30 -16 -60 -16 -86 -6z" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.21s' }} d="M212 40 c-26 -10 -56 -10 -86 6 v90 c30 -16 60 -16 86 -6z" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.30s' }} d="M56 62 c16 -4 34 -2 52 6 M56 80 c16 -4 34 -2 52 6 M56 98 c16 -4 34 -2 52 6" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.39s' }} d="M144 68 c16 -8 34 -10 52 -6 M144 86 c16 -8 34 -10 52 -6" />
      </g>
      {/* The parts that keep moving stay outside the wobble filter, so nothing repaints every frame. */}
      <g {...line}>
        <circle pathLength={1} className="a" style={{ animationDelay: '0.48s' }} cx="196" cy="112" r="20" stroke="var(--illus-2)" />
        <path pathLength={1} className="a" style={{ animationDelay: '0.57s' }} d="M188 104 h16 M188 110 h16 M194 104 c8 0 8 12 0 12 l10 10" stroke="var(--illus-2)" />
      </g>
    </svg>
  )
}

/** A helper's phone: one big play button, nothing to read. */
export function ArtPhone(props: SVGProps<SVGSVGElement>) {
  const f = useId().replace(/:/g, '')
  return (
    <svg className="u-draw" viewBox="0 0 220 160" width={220} height={160} aria-hidden {...props}>
      <Sketch id={f} />
      <g {...line} filter={`url(#${f})`}>
        <rect pathLength={1} className="s" style={{ animationDelay: '0.12s' }} x="76" y="14" width="68" height="134" rx="14" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.21s' }} d="M100 24 h20" />
        <circle pathLength={1} className="s" style={{ animationDelay: '0.30s' }} cx="110" cy="74" r="20" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.57s' }} d="M40 60 c-8 8 -8 22 0 30 M28 52 c-14 14 -14 34 0 48" />
        <path pathLength={1} className="s" style={{ animationDelay: '0.66s' }} d="M180 60 c8 8 8 22 0 30 M192 52 c14 14 14 34 0 48" />
      </g>
      {/* The parts that keep moving stay outside the wobble filter, so nothing repaints every frame. */}
      <g {...line}>
        <path pathLength={1} className="a" style={{ animationDelay: '0.39s' }} d="M104 64 l14 10 -14 10z" stroke="var(--illus-2)" />
        <path pathLength={1} className="a" style={{ animationDelay: '0.48s' }} d="M92 108 v6 M100 104 v14 M108 100 v22 M116 104 v14 M124 108 v6" stroke="var(--illus-2)" />
      </g>
    </svg>
  )
}
