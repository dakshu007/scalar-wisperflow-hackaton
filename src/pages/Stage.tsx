/**
 * Live stage for demos on a projector: the employer's phone on the left and
 * three helpers' phones on the right, all live and in sync (BroadcastChannel).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { loadDemo, useStore } from '../lib/store'
import { LANGS } from '../lib/i18n'
import { jobLabel } from '../lib/jobs'
import { impactOf, rupees } from '../lib/notice'
import { isSwitchedForSpeed, useAI } from '../lib/brain'
import { Orb } from '../app/ui/Orb'
import './stage.css'

// The QR opens the web app: it works on any phone (iPhone too) with no install warning. The Android app is linked from there.
const TRY = 'https://dakshu007.github.io/scalar-wisperflow-hackaton/app'
const BASE = import.meta.env.BASE_URL
const STAGE_W = 1720
const STAGE_H = 860

function Phone({ src, w, h, label, sub, main, landed }: { src: string; w: number; h: number; label: string; sub: string; main?: boolean; landed?: string }) {
  // A soft glow when a new note lands on this phone.
  const [glow, setGlow] = useState(false)
  const seen = useRef(landed)
  useEffect(() => {
    if (landed === seen.current) return
    seen.current = landed
    if (!landed) return
    setGlow(true)
    const t = window.setTimeout(() => setGlow(false), 2600)
    return () => window.clearTimeout(t)
  }, [landed])
  return (
    <figure className={`st-phone${main ? ' main' : ''}${glow ? ' landed' : ''}`}>
      {glow && <span className="st-new">New note</span>}
      <div className="st-frame" style={{ width: w + 20 }}>
        <div className="st-screen" style={{ width: w, height: h }}>
          <iframe title={label} src={src} allow="microphone; autoplay" />
        </div>
      </div>
      <figcaption>
        <b>{label}</b>
        <span>{sub}</span>
      </figcaption>
    </figure>
  )
}

/** Before the demo, at a glance: is the AI on, which voices will play, is the internet there. */
function Preflight() {
  const ai = useAI()
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  const model = ai.brain?.model ?? ''
  const name = ai.brain?.provider !== 'claude' ? (ai.brain ? 'on' : '')
    : isSwitchedForSpeed() && /opus/.test(model) ? 'Claude Sonnet (faster)'
    : /opus/.test(model) ? 'Claude Opus' : /sonnet/.test(model) ? 'Claude Sonnet' : /haiku/.test(model) ? 'Claude Haiku' : 'Claude'
  return (
    <div className="st-pre" aria-label="Demo check">
      <span className={ai.brain ? 'ok' : 'warn'} title={ai.brain ? 'Sentences are understood by AI, with the offline reader as backup' : 'No AI key in this browser: the offline reader understands everyday sentences'}><i />{ai.brain ? `AI: ${name}` : 'AI: offline reader'}</span>
      <span className={ai.voice ? 'ok' : 'warn'} title={ai.voice ? 'Natural voice in every language' : 'This browser may read Bengali and Odia in a Hindi voice: paste the ElevenLabs key in Settings'}><i />{ai.voice ? 'Voices: ElevenLabs' : 'Voices: this laptop'}</span>
      <span className={online ? 'ok' : 'warn'}><i />{online ? 'Online' : 'Offline: everyday sentences still work'}</span>
    </div>
  )
}

const STAGE_PAD = 26 // space between the status line and the phones

/**
 * The phones are scaled to the room left under the header, measured on the page itself,
 * so the whole stage fits any projector without a scrollbar.
 */
function useFitScale(stage: React.RefObject<HTMLElement>) {
  const calc = () => {
    const top = stage.current ? stage.current.getBoundingClientRect().top + window.scrollY : 190
    return Math.min(1, (window.innerWidth - 48) / STAGE_W, (window.innerHeight - top - STAGE_PAD - 6) / STAGE_H)
  }
  const [s, setS] = useState(calc)
  useLayoutEffect(() => {
    const on = () => setS(calc())
    on()
    window.addEventListener('resize', on)
    // Fonts arriving change the height of the title: measure again.
    void document.fonts?.ready.then(on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return Math.max(0.45, s)
}

export default function Stage() {
  const helpers = useStore((s) => s.helpers)
  const messages = useStore((s) => s.messages)
  const stageRef = useRef<HTMLElement>(null)
  const scale = useFitScale(stageRef)
  const [qr, setQr] = useState('')
  const [armed, setArmed] = useState(false)
  const timer = useRef<number>()
  // Each reset loads every phone again from the start (a new key remounts the iframes), so the stage visibly starts over.
  const [gen, setGen] = useState(0)
  const [fresh, setFresh] = useState(false)
  const freshTimer = useRef<number>()

  useEffect(() => {
    void QRCode.toDataURL(TRY, { margin: 1, width: 220, color: { dark: '#17171a', light: '#ffffff' } }).then(setQr)
    // An empty household on the stage means nothing to show: start from the sample one.
    if (!helpers.length) loadDemo()
  }, [])

  const reset = () => {
    if (!armed) {
      setArmed(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setArmed(false), 3000)
      return
    }
    setArmed(false)
    window.clearTimeout(timer.current)
    loadDemo()
    setGen((g) => g + 1)
    setFresh(true)
    window.clearTimeout(freshTimer.current)
    freshTimer.current = window.setTimeout(() => setFresh(false), 2600)
  }

  // The latest thing said on stage: how many people it reached, in how many languages, and who has heard it.
  const sent = messages.filter((m) => m.from === 'employer' && m.batchId && !m.id.startsWith('seed-'))
  const lastBatch = sent.length ? sent.filter((m) => m.batchId === sent[sent.length - 1].batchId) : []
  const live = lastBatch.length
    ? {
        people: lastBatch.length,
        langs: new Set(lastBatch.map((m) => m.nativeLang)).size,
        heard: lastBatch.filter((m) => m.heard).length,
        wa: lastBatch.filter((m) => m.wa).length,
        replies: messages.filter((m) => m.from === 'helper' && m.createdAt > lastBatch[0].createdAt).length,
        saved: impactOf(lastBatch, helpers).saved,
      }
    : null
  const newest = (id: string) => sent.filter((m) => m.helperId === id).pop()?.id

  // Four helpers, Lakshmi among them: she is the one Unisay notices in the demo line.
  const order = ['sunita', 'lakshmi', 'raju', 'ramesh']
  const shown = [...order.map((id) => helpers.find((h) => h.id === id)), ...helpers.filter((h) => !order.includes(h.id))]
    .filter((h): h is NonNullable<typeof h> => Boolean(h))
    .slice(0, 4)

  return (
    <div className="st">
      <header className="st-head">
        <Link to="/" className="st-brand" aria-label="Unisay home">
          <Orb size={38} line="#17171a" fill="#8c90f2" />
          <span>Unisay</span>
        </Link>
        <span className="st-tag">Speak once. Run the home.</span>
        <Preflight />
        <button className={`st-reset${armed ? ' armed' : ''}${fresh && !armed ? ' fresh' : ''}`} onClick={reset} aria-live="polite">
          {armed ? 'Tap again to reset' : fresh ? 'Fresh demo ready' : 'Reset demo'}
        </button>
      </header>

      <h1 className="st-title">One voice. <em>Every language.</em></h1>
      {live ? (
        <p className="st-sub st-live" role="status" key={lastBatch[0].batchId}>
          <span><i /> Sent to <b>{live.people}</b> {live.people === 1 ? 'person' : 'people'} in <b>{live.langs}</b> {live.langs === 1 ? 'language' : 'languages'}</span>
          {live.heard ? <span className="on">Heard by <b>{live.heard}</b> of {live.people}</span> : <span><b>{live.people}</b> voice {live.people === 1 ? 'note' : 'notes'} ready</span>}
          {live.saved > 0 && <span className="on"><b>{rupees(live.saved)}</b> off the bills</span>}
          {live.wa > 0 && <span className="on wa"><b>{live.wa}</b> on WhatsApp</span>}
          {live.replies > 0 && <span className="on">{live.replies} {live.replies === 1 ? 'reply' : 'replies'} back</span>}
        </p>
      ) : (
        <p className="st-sub">Speak on the left. Each helper hears it on their own phone, in their own language.</p>
      )}

      <main className="st-stage" ref={stageRef} style={{ height: STAGE_H * scale + STAGE_PAD }}>
        <div className="st-row" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}>
          <Phone key={`you-${gen}`} main src={`${BASE}app?embed=1`} w={400} h={780} label="You" sub="Speak English, Tamil, Hindi or a mix" />
          <div className="st-helpers">
            {shown.map((h) => (
              <Phone key={`${h.id}-${gen}`} src={`${BASE}h/${h.id}?embed=1`} w={276} h={600} label={`${h.name} · ${jobLabel(h)}`} sub={`Hears ${LANGS[h.lang].native} · ${LANGS[h.lang].name}`} landed={newest(h.id)} />
            ))}
          </div>
        </div>
      </main>

      {qr && (
        <aside className="st-qr">
          <img src={qr} alt="QR code to open the Unisay web app" />
          <div>
            <b>Try it now</b>
            <span>Scan to open it on your phone</span>
          </div>
        </aside>
      )}

      <div className="st-mobile">
        <p>Open the stage on a laptop to see every phone side by side. On a phone, open each screen on its own:</p>
        <Link to="/app" className="st-link primary">You · speak</Link>
        {helpers.map((h) => (
          <Link key={h.id} to={`/h/${h.id}`} className="st-link">{h.name} · {jobLabel(h)} · {LANGS[h.lang].native}</Link>
        ))}
      </div>
    </div>
  )
}
