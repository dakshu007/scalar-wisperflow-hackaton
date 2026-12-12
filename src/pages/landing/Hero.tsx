/**
 * The first screen's picture: one spoken sentence becomes four notes, each in its helper's language.
 *
 * The words come in as if spoken, the parts for each person light up in that person's colour,
 * then one line per person runs from the orb to a card where the note writes itself in her script.
 * The notes and the money are the real offline engine's answer for the demo sentence (engine.ts),
 * so this picture can never claim more than the app does. With "reduce motion" on, the end state shows at once.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from 'framer-motion'
import type { Helper, Lang } from '../../lib/types'
import { LANGS, langStyle } from '../../lib/i18n'
import { rupees } from '../../lib/notice'
import { Orb } from '../../app/ui/Orb'
import { Avatar } from '../../app/ui/kit'
import { sampleHome, understand } from './engine'

export const DEMO = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.'

/** Which words of the sentence belong to whom (word index ranges, inclusive). "when" is the shared time. */
const PARTS: { who: string; from: number; to: number }[] = [
  { who: 'when', from: 0, to: 2 },
  { who: 'ramesh', from: 9, to: 10 },
  { who: 'manoj', from: 11, to: 12 },
  { who: 'sunita', from: 13, to: 19 },
  { who: 'raju', from: 20, to: 25 },
]

/** The four people in the order the sentence names them, a deeper line colour for each, and a short English label. */
const WHO: { id: string; line: string; label: string }[] = [
  { id: 'ramesh', line: '#2f9e63', label: 'No milk, Friday to Sunday' },
  { id: 'manoj', line: '#3a7fd0', label: 'No paper, Friday to Sunday' },
  { id: 'sunita', line: '#a04fd0', label: 'Paid leave, Friday and Saturday' },
  { id: 'raju', line: '#c98d00', label: 'Iron only the school uniform' },
]

/** Used only if the engine cannot run in this browser: the same notes without the date. */
const FALLBACK: Record<string, { name: string; lang: Lang; native: string; color: string; role: string }> = {
  ramesh: { name: 'Ramesh', lang: 'hi', native: 'शुक्रवार से रविवार तक दूध मत देना।', color: '#CFF5DC', role: 'milkman' },
  manoj: { name: 'Manoj', lang: 'te', native: 'శుక్రవారం నుండి ఆదివారం వరకు పేపర్ వద్దు.', color: '#C9E4FF', role: 'paper' },
  sunita: { name: 'Sunita', lang: 'bn', native: 'শুক্রবার থেকে শনিবার পর্যন্ত আপনার ছুটি, টাকা কাটা হবে না।', color: '#F0D7FF', role: 'cook' },
  raju: { name: 'Raju', lang: 'or', native: 'କେବଳ ସ୍କୁଲ ୟୁନିଫର୍ମ ଇସ୍ତ୍ରି କରନ୍ତୁ।', color: '#FFE58A', role: 'press' },
}

/** Bar heights of the little voice wave on each card. */
const BARS = [6, 11, 16, 9, 14, 7, 12, 17, 10, 6]

interface Note { helper: Helper; native: string; line: string; label: string }

function useNotes(): { notes: Note[]; saved: number } {
  return useMemo(() => {
    let cards: { helper: Helper; native: string }[] = []
    let saved = 204
    try {
      const o = understand(DEMO, sampleHome())
      if (o.kind === 'notes') {
        cards = o.cards.map((c) => ({ helper: c.helper, native: c.draft.native ?? '' }))
        saved = o.impact.saved
      }
    } catch { /* falls back below */ }
    const notes = WHO.map(({ id, line, label }) => {
      const hit = cards.find((c) => c.helper.id === id && c.native)
      const f = FALLBACK[id]
      const helper = hit?.helper ?? ({ id, name: f.name, lang: f.lang, color: f.color, role: f.role, pay: { kind: 'monthly', amount: 0 } } as unknown as Helper)
      // The card already shows the name, so the note starts after "Ramesh, ".
      const native = (hit?.native ?? f.native).replace(new RegExp(`^${helper.name}\\s*[,،]\\s*`), '')
      return { helper, native, line, label }
    })
    return { notes, saved }
  }, [])
}

/* The timeline, in milliseconds from the start. */
const WORD_MS = 64
const START = 300
const LIGHT = START + 27 * WORD_MS + 200
const BRANCH = LIGHT + 450
const STEP = 300
const WRITE = 420
const RECEIPT = BRANCH + 4 * STEP + 500
const END = RECEIPT + 900

export function HeroScene() {
  const still = useReducedMotion()
  const { notes, saved } = useNotes()
  const words = useMemo(() => DEMO.split(' '), [])
  const [ms, setMs] = useState(still ? Infinity : 0)
  const [run, setRun] = useState(0)
  const t0 = useRef(0)

  useEffect(() => {
    if (still) { setMs(Infinity); return }
    setMs(0)
    let timer = 0
    const begin = window.setTimeout(() => {
      t0.current = performance.now()
      timer = window.setInterval(() => {
        const t = performance.now() - t0.current
        setMs(t)
        if (t > END) { window.clearInterval(timer); setMs(Infinity) }
      }, 60)
    }, run ? 0 : 350)
    return () => { window.clearTimeout(begin); window.clearInterval(timer) }
  }, [still, run])

  const shown = Math.floor((ms - START) / WORD_MS) + 1
  const speaking = !still && ms > START && ms < LIGHT
  const lit = ms >= LIGHT
  const partOf = (i: number) => PARTS.find((p) => i >= p.from && i <= p.to)?.who
  const counted = ms >= RECEIPT ? Math.min(saved, Math.round(saved * Math.min(1, (ms - RECEIPT) / 600))) : 0
  const done = ms === Infinity

  return (
    <figure className="lp-scene" data-branch={ms >= BRANCH - 250 || undefined} aria-label="One sentence in Tamil and English becomes four notes: Hindi for Ramesh, Telugu for Manoj, Bengali for Sunita and Odia for Raju">
      <div className="lp-scene-head">
        <span className="lp-scene-orb" data-on={speaking || undefined}>
          <Orb size={64} mode={speaking ? 'speaking' : 'idle'} draw={false} />
        </span>
        <p className="lp-scene-said" data-lit={lit || undefined}>
          {words.map((w, i) => {
            const who = partOf(i)
            // Inside one person's part the space is coloured too, so the part reads as one stretch.
            const joined = who && i < words.length - 1 && partOf(i + 1) === who
            return (
              <span key={i}>
                <span className="w" data-on={i < shown || undefined} data-who={who}>{w}{joined ? ' ' : ''}</span>
                {!joined && i < words.length - 1 ? ' ' : ''}
              </span>
            )
          })}
        </p>
      </div>

      <ol className="lp-scene-notes">
        {notes.map((n, i) => {
          const at = BRANCH + i * STEP
          const on = ms >= at
          const written = ms >= at + WRITE
          const talking = !still && ms >= at + WRITE && ms < at + WRITE + 1400
          return (
            <li key={n.helper.id} data-on={on || undefined} style={{ '--c': n.line, '--soft': n.helper.color } as CSSProperties}>
              <span className="lp-branch" aria-hidden />
              <div className="lp-note-card">
                <div className="lp-note-top">
                  <Avatar helper={n.helper} size={40} />
                  <span className="lp-note-who"><b>{n.helper.name} <span className="lp-note-lang">{LANGS[n.helper.lang].name}</span></b><span>{n.label}</span></span>
                  <span className="lp-wave" data-on={talking || undefined} aria-hidden>
                    {BARS.map((h, k) => <i key={k} style={{ height: h, animationDelay: `${k * 0.06}s` }} />)}
                  </span>
                </div>
                <p className="lp-note-native" data-on={written || undefined} lang={n.helper.lang} style={langStyle(n.helper.lang)}>{n.native}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <p className="lp-scene-receipt" data-on={ms >= RECEIPT || undefined}>
        <span><b>4</b> people</span>
        <span><b>4</b> languages</span>
        <span className="good"><b>{rupees(done ? saved : counted)}</b> off the bills</span>
        {done && !still && (
          <button type="button" className="lp-replay" onClick={() => setRun((r) => r + 1)} aria-label="Play the picture again">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.2 4.6v3.6h3.6" /></svg>
            Replay
          </button>
        )}
      </p>
    </figure>
  )
}
