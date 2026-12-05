/**
 * Live stage for demos on a projector: the employer's phone on the left and
 * three helpers' phones on the right, all live and in sync (BroadcastChannel).
 */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { loadDemo, useStore } from '../lib/store'
import { LANGS, ROLES } from '../lib/i18n'
import { Orb } from '../app/ui/Orb'
import './stage.css'

const APK = 'https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk'
const BASE = import.meta.env.BASE_URL
const STAGE_W = 1520
const STAGE_H = 860

function Phone({ src, w, h, label, sub, main }: { src: string; w: number; h: number; label: string; sub: string; main?: boolean }) {
  return (
    <figure className={`st-phone${main ? ' main' : ''}`}>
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

function useFitScale() {
  const calc = () => Math.min(1, (window.innerWidth - 48) / STAGE_W, (window.innerHeight - 200) / STAGE_H)
  const [s, setS] = useState(calc)
  useEffect(() => {
    const on = () => setS(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return Math.max(0.45, s)
}

export default function Stage() {
  const helpers = useStore((s) => s.helpers)
  const scale = useFitScale()
  const [qr, setQr] = useState('')
  const [armed, setArmed] = useState(false)
  const timer = useRef<number>()

  useEffect(() => {
    void QRCode.toDataURL(APK, { margin: 1, width: 220, color: { dark: '#16183d', light: '#ffffff' } }).then(setQr)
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
    loadDemo()
  }

  const order = ['sunita', 'raju', 'ramesh']
  const shown = [...order.map((id) => helpers.find((h) => h.id === id)), ...helpers.filter((h) => !order.includes(h.id))]
    .filter((h): h is NonNullable<typeof h> => Boolean(h))
    .slice(0, 3)

  return (
    <div className="st">
      <header className="st-head">
        <Link to="/" className="st-brand" aria-label="Unisay home">
          <Orb size={40} line="#f2f1ec" fill="#8c90f2" />
          <span>Unisay</span>
        </Link>
        <span className="st-tag">Speak once. Run the home.</span>
        <button className={`st-reset${armed ? ' armed' : ''}`} onClick={reset}>
          {armed ? 'Tap again to reset' : 'Reset demo'}
        </button>
      </header>

      <h1 className="st-title">One voice. <em>Every language.</em></h1>
      <p className="st-sub">Speak on the left. Each helper hears it on their own phone, in their own language.</p>

      <main className="st-stage" style={{ height: STAGE_H * scale + 40 }}>
        <div className="st-row" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}>
          <Phone main src={`${BASE}app?embed=1`} w={400} h={780} label="You" sub="Speak English, Tamil, Hindi or a mix" />
          <div className="st-helpers">
            {shown.map((h) => (
              <Phone key={h.id} src={`${BASE}h/${h.id}?embed=1`} w={300} h={620} label={`${h.name} · ${ROLES[h.role].label}`} sub={`Hears ${LANGS[h.lang].native} · ${LANGS[h.lang].name}`} />
            ))}
          </div>
        </div>
      </main>

      {qr && (
        <aside className="st-qr">
          <img src={qr} alt="QR code to download the Unisay Android app" />
          <div>
            <b>Try it now</b>
            <span>Scan to install the Android app</span>
          </div>
        </aside>
      )}

      <div className="st-mobile">
        <p>Open the stage on a laptop to see every phone side by side. On a phone, open each screen on its own:</p>
        <Link to="/app" className="st-link primary">You · speak</Link>
        {helpers.map((h) => (
          <Link key={h.id} to={`/h/${h.id}`} className="st-link">{h.name} · {ROLES[h.role].label} · {LANGS[h.lang].native}</Link>
        ))}
      </div>
    </div>
  )
}
