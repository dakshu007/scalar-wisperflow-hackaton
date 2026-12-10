/**
 * The pay slip a helper opens from WhatsApp: the month's work and pay in their own language,
 * read aloud by one big button, with every number. It is theirs to keep and to show.
 * The slip is carried inside the link (after the #): no account, no app, no server.
 */
import { useEffect, useMemo, useState } from 'react'
import { ICheck, IPause as Pause, IPlay as Play, IShare, IWhatsApp } from '../app/ui/Icons'
import { Orb } from '../app/ui/Orb'
import { usePlayer } from '../app/ui/kit'
import { langStyle } from '../lib/i18n'
import { SLIP_UI, decodeSlip, slipMonth } from '../lib/slip'
import { site, waUrl } from '../lib/whatsapp'
import { stopPlayback } from '../lib/voice'

const inr = (n: number) => `₹${Math.abs(n).toLocaleString('en-IN')}`

export default function SlipPage() {
  const [hash, setHash] = useState(() => location.hash)
  const slip = useMemo(() => decodeSlip(hash), [hash])
  const { playing, toggle } = usePlayer()

  useEffect(() => {
    const on = () => setHash(location.hash)
    window.addEventListener('hashchange', on)
    return () => { window.removeEventListener('hashchange', on); stopPlayback() }
  }, [])
  useEffect(() => { document.title = slip ? `Unisay - pay slip for ${slip.n}` : 'Unisay' }, [slip])

  if (!slip) {
    return (
      <main className="u-listen">
        <div className="u-listen-brand"><Orb size={34} /> Unisay</div>
        <h1>This pay slip could not be opened.</h1>
        <p className="u-muted">The link looks incomplete. Ask for it to be sent again.</p>
      </main>
    )
  }

  const ui = SLIP_UI[slip.l]
  const en = SLIP_UI.en
  const own = langStyle(slip.l)
  const month = slipMonth(slip.m, slip.l)
  const both = (k: keyof typeof ui) => (slip.l === 'en' ? null : <small>{en[k]}</small>)
  const rows: { k: keyof typeof ui; v: string; minus?: boolean }[] = [
    { k: slip.k === 'days' ? 'days' : 'count', v: slip.k === 'days' ? String(slip.work) : `${slip.work}${slip.u ? ` ${slip.u}` : ''}` },
    ...(slip.paid ? [{ k: 'paid' as const, v: String(slip.paid) }] : []),
    ...(slip.unpaid ? [{ k: 'unpaid' as const, v: String(slip.unpaid) }] : []),
    ...(slip.extra ? [{ k: 'extra' as const, v: `+${slip.extra}` }] : []),
    ...(slip.adv ? [{ k: 'adv' as const, v: inr(slip.adv), minus: true }] : []),
  ]
  const said = `🧾 ${month} · ₹${slip.total.toLocaleString('en-IN')}`
  return (
    <main className="u-listen u-slip" lang={slip.l}>
      <div className="u-listen-brand"><Orb size={34} /> Unisay</div>

      <article className="u-slip-card">
        <header>
          <div>
            <h1 style={own}>{ui.title}{both('title')}</h1>
            <p style={own}>{month}</p>
            {slip.e && <p className="est" style={own}>{ui.est}{both('est')}</p>}
          </div>
          <button type="button" className={`u-slip-play${playing ? ' playing' : ''}`} aria-label={playing ? 'Stop' : 'Listen'} onClick={() => void toggle(slip.s, slip.l)}>
            {playing ? <Pause size={30} fill="currentColor" strokeWidth={0} /> : <Play size={30} fill="currentColor" strokeWidth={0} style={{ marginLeft: 3 }} />}
          </button>
        </header>

        <p className="u-slip-who"><b>{slip.n}</b>{slip.j ? ` · ${slip.j}` : ''}{slip.f ? <><br /><span>{slip.f}</span></> : null}</p>

        <dl>
          {rows.map((r) => (
            <div key={r.k}>
              <dt style={own}>{ui[r.k]}{both(r.k)}</dt>
              <dd>{r.minus ? '−' : ''}{r.v}</dd>
            </div>
          ))}
          <div className="total">
            <dt style={own}>{ui.total}{both('total')}</dt>
            <dd>{slip.total < 0 ? '−' : ''}{inr(slip.total)}</dd>
          </div>
        </dl>

        <p className="u-slip-say" style={own}>{slip.s}</p>

        {slip.lines.length > 0 && (
          <ul className="u-slip-lines" lang="en">
            {slip.lines.map(([label, amount], i) => <li key={i}><span>{label}</span><b>{amount < 0 ? '−' : ''}{inr(amount)}</b></li>)}
          </ul>
        )}
        {slip.d && <p className="u-slip-made" lang="en">Made on {new Date(`${slip.d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} from the home's Unisay ledger</p>}
      </article>

      {slip.r && (
        <div className="u-listen-reply">
          {/* Both answers go back to the employer on WhatsApp, so each side has the other's word. */}
          <a className="ok" href={waUrl(slip.r, `✅ ${said}\n${ui.ok}`)} target="_blank" rel="noreferrer" style={own}><ICheck size={24} strokeWidth={2.6} /> {ui.ok}</a>
          <a href={waUrl(slip.r, `⚠️ ${said}\n${ui.wrong}: `)} target="_blank" rel="noreferrer" style={own}><IWhatsApp size={24} /> {ui.wrong}</a>
        </div>
      )}

      <p className="u-slip-keep" style={own}>{ui.keep}</p>
      <button type="button" className="u-chip u-slip-save" onClick={() => window.print()}><IShare size={16} /> Save or print</button>

      <a className="u-slip-share" href={waUrl(null, `Unisay: ${en.share}\n${site()}`)} target="_blank" rel="noreferrer" style={own}>{ui.share}</a>
      <p className="u-listen-foot">Speak once. Run the home.</p>
    </main>
  )
}
