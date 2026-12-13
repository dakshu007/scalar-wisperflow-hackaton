/** Ledger: the month written by voice - calendar, bill, UPI and every entry with who said it. */
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import QRCode from 'qrcode'
import { ICheck, IMic as Mic, ISend as Send, ITrash as Trash2, ISpeaker as Volume2, IWallet as Wallet, IWhatsApp } from '../ui/Icons'
import { setState, uid, useStore } from '../../lib/store'
import type { Helper, LedgerEntry } from '../../lib/types'
import { MONTHS, WEEKDAYS_SHORT, fromIso, today } from '../../lib/dates'
import { LANGS, billSentence, langStyle } from '../../lib/i18n'
import { MONTH_PAID, computeBill, daysWorked, isMonthPaid, upiLink, type DayCell } from '../../lib/ledger'
import { sendBill } from '../../lib/actions'
import { recordVoices } from '../../lib/voice'
import { haptic } from '../../lib/native'
import { waHref } from '../../lib/whatsapp'
import { makeSlip, slipLink, slipWaHref } from '../../lib/slip'
import { getState } from '../../lib/store'
import { ArtLedger } from '../ui/Art'
import { Avatar, usePlayer, useToast } from '../ui/kit'
import { useFlow } from '../flow/Flow'

function Cell({ c, h }: { c: DayCell; h: Helper }) {
  const cls = ['u-day-cell']
  if (c.status === 'future') cls.push('future')
  if (c.status === 'leave') cls.push('leave')
  if (c.status === 'leave-unpaid') cls.push('unpaid')
  if (c.status === 'paused') cls.push('paused')
  if (c.isToday) cls.push('today')
  const qty = h.pay.kind !== 'monthly' && c.qty > 0 && c.status !== 'future'
  return (
    <div className={cls.join(' ')} title={`${c.date} · ${c.status}`}>
      <span>{c.day}</span>
      {c.status === 'present' && h.pay.kind === 'monthly' && <span className="dot" />}
      {qty && <span className="q">{c.qty}</span>}
      {c.extra > 0 && <span className="x">+{c.extra}</span>}
      {c.advance > 0 && <span className="adv">₹{c.advance}</span>}
    </div>
  )
}

const TYPE: Record<LedgerEntry['type'], string> = { leave: 'Leave', pause: 'Paused', extra: 'Extra', count: 'Clothes', advance: 'Advance' }

export default function Ledger() {
  const helpers = useStore((s) => s.helpers)
  const ledger = useStore((s) => s.ledger)
  const [sel, setSel] = useState<string | undefined>(helpers[0]?.id)
  const [qr, setQr] = useState('')
  const toast = useToast()
  const player = usePlayer()
  const { talk } = useFlow()
  const h = helpers.find((x) => x.id === sel) ?? helpers[0]
  const t = useMemo(() => today(), [])
  const bill = useMemo(() => (h ? computeBill(h, ledger, t.getFullYear(), t.getMonth(), true) : null), [h, ledger, t])
  const sofar = useMemo(() => (h ? computeBill(h, ledger, t.getFullYear(), t.getMonth(), false) : null), [h, ledger, t])
  const entries = useMemo(() => ledger.filter((e) => e.helperId === h?.id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt).slice(0, 14), [ledger, h])
  const total = bill?.total ?? 0
  // Month end in one place: every person's total, and one tap each to send the pay slip.
  const everyone = useMemo(() => helpers.map((x) => ({ x, total: computeBill(x, ledger, t.getFullYear(), t.getMonth(), true).total })), [helpers, ledger, t])
  const [slipped, setSlipped] = useState<string[]>([])

  useEffect(() => {
    if (!h) return
    void QRCode.toDataURL(upiLink(h, total), { margin: 1, width: 240, color: { dark: '#1B1B1A', light: '#FFFFFF' } }).then(setQr)
  }, [h, total])

  if (!h || !bill || !sofar) {
    return (
      <main className="u-screen" style={{ textAlign: 'center' }}>
        <ArtLedger style={{ width: '80%', height: 'auto', marginTop: 40 }} />
        <h2 style={{ fontWeight: 600 }}>Add people to start a ledger</h2>
        <p className="u-muted" style={{ margin: '0 auto 18px', maxWidth: 320 }}>Every leave, extra and advance you say is written here, for both of you to hear.</p>
        <button className="u-btn primary" onClick={() => talk('people')}><Mic size={20} /> Say who helps at home</button>
      </main>
    )
  }

  const first = fromIso(bill.cells[0].date).getDay()
  const voiceBill = billSentence(h, h.lang, daysWorked(h, bill), bill.advance, bill.total)

  return (
    <main className="u-screen">
      <p className="u-eyebrow">{MONTHS[t.getMonth()]} {t.getFullYear()}</p>
      <h1 className="u-title">Ledger</h1>
      <p className="u-muted" style={{ margin: '6px 0 0' }}>Written by voice. Heard by both sides.</p>

      <div className="u-quick" style={{ margin: '18px -18px 0', padding: '0 18px 4px' }} role="tablist" aria-label="Person">
        {helpers.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === h.id} className={`u-chip${x.id === h.id ? ' on' : ''}`} style={{ paddingLeft: 5, height: 42 }} onClick={() => { haptic('tick'); setSel(x.id) }}>
            <Avatar helper={x} size={30} /> {x.name}
          </button>
        ))}
      </div>

      <motion.section key={h.id + bill.total} className="u-bill" style={{ marginTop: 16 }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ fontSize: 14, opacity: 0.85 }}>Bill on 1 {MONTHS[(t.getMonth() + 1) % 12]}</div>
        <div className="total">₹{bill.total.toLocaleString('en-IN')}</div>
        <div style={{ fontSize: 14, opacity: 0.85 }}>So far: ₹{sofar.total.toLocaleString('en-IN')}</div>
        <ul className="lines">
          {bill.lines.map((l) => (
            <li key={l.label}><span>{l.label}</span><b style={{ fontWeight: 500 }}>{l.amount < 0 ? '−' : ''}₹{Math.abs(l.amount).toLocaleString('en-IN')}</b></li>
          ))}
        </ul>
        <div className="say">
          <div style={{ fontSize: 12.5, opacity: 0.8, marginBottom: 4 }}>{h.name} hears, in {LANGS[h.lang].name}</div>
          <span style={langStyle(h.lang)}>{voiceBill}</span>
        </div>
        <div className="acts">
          <button onClick={() => void player.toggle(voiceBill, h.lang)}><Volume2 size={17} /> {player.playing ? 'Stop' : 'Play'}</button>
          <button className="soft" onClick={() => { const r = sendBill(h); void recordVoices([r.message.id]); haptic('success'); toast(r.again ? `${h.name} already has this bill.` : `Bill sent to ${h.name} in ${LANGS[h.lang].name}.`) }}><Send size={16} /> Send to {h.name}</button>
        </div>
        {/* Paid for the month: the bill goes to zero and the payment is written in the ledger. The person stays: next month starts fresh. */}
        {bill.total > 0 ? (
          <button type="button" className="u-bill-paid" onClick={() => {
            const month = MONTHS[t.getMonth()]
            if (!confirm(`Mark ${month} paid for ${h.name}? ₹${bill.total.toLocaleString('en-IN')} is written in the ledger and the bill goes to ₹0.`)) return
            haptic('success')
            const e: LedgerEntry = { id: uid(), helperId: h.id, date: `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, type: 'advance', amount: bill.total, note: MONTH_PAID, source: 'manual', createdAt: Date.now() }
            setState((s) => ({ ...s, ledger: [...s.ledger, e] }))
            toast(`${month} paid for ${h.name}. ${MONTHS[(t.getMonth() + 1) % 12]} starts fresh.`)
          }}><ICheck size={17} /> Mark {MONTHS[t.getMonth()]} paid</button>
        ) : bill.settled ? (
          <div className="u-bill-paid done">
            <span><ICheck size={17} /> {MONTHS[t.getMonth()]} paid</span>
            <button type="button" onClick={() => {
              haptic('light')
              const ym = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`
              setState((s) => ({ ...s, ledger: s.ledger.filter((x) => !(x.helperId === h.id && isMonthPaid(x) && x.date.startsWith(ym))) }))
              toast('Payment taken off. The bill is back.')
            }}>Undo</button>
          </div>
        ) : null}
      </motion.section>

      <h2 className="u-h2">Calendar</h2>
      <div className="u-card" style={{ padding: 14 }}>
        <div className="u-cal">
          {WEEKDAYS_SHORT.map((d) => <div key={d} className="wd">{d.slice(0, 2)}</div>)}
          {Array.from({ length: first }).map((_, i) => <div key={`b${i}`} />)}
          {bill.cells.map((c) => <Cell key={c.date} c={c} h={h} />)}
        </div>
        <div className="u-row" style={{ flexWrap: 'wrap', gap: '6px 14px', marginTop: 14, fontSize: 12.5, color: 'var(--muted)' }}>
          <span className="u-row" style={{ gap: 6 }}><i className="u-day-cell leave" style={{ width: 14, height: 14, borderRadius: 4 }} /> Paid leave</span>
          <span className="u-row" style={{ gap: 6 }}><i className="u-day-cell unpaid" style={{ width: 14, height: 14, borderRadius: 4 }} /> Unpaid</span>
          <span className="u-row" style={{ gap: 6 }}><i className="u-day-cell paused" style={{ width: 14, height: 14, borderRadius: 4 }} /> Paused</span>
          <span className="u-row" style={{ gap: 6 }}><b style={{ background: 'var(--warm)', color: '#2a1803', borderRadius: 6, padding: '0 4px', fontSize: 10 }}>+1</b> Extra</span>
        </div>
      </div>

      <h2 className="u-h2">Pay</h2>
      <div className="u-card u-row" style={{ padding: 14, gap: 16 }}>
        {/* A Pay QR only for a real UPI id: a made-up one would fail in the payer's app. */}
        {qr && h.upi && <img src={qr} alt={`UPI QR code for ₹${bill.total}`} width={112} height={112} style={{ borderRadius: 14, background: '#fff', padding: 4 }} />}
        <div style={{ minWidth: 0, display: 'grid', gap: 8 }}>
          <div><b style={{ fontWeight: 500 }}>UPI</b><div className="u-muted" style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.upi || `Add ${h.name}'s UPI ID in People to show a Pay QR`}</div></div>
          {h.upi && <a className="u-chip on" href={upiLink(h, bill.total)} onClick={() => haptic('light')}><Wallet size={15} /> Pay ₹{bill.total.toLocaleString('en-IN')}</a>}
          <a className="u-chip" target="_blank" rel="noreferrer" onClick={() => haptic('light')} href={waHref({ native: voiceBill, nativeLang: h.lang, kind: 'bill' }, h)}><IWhatsApp size={15} /> WhatsApp</a>
        </div>
      </div>

      <h2 className="u-h2">Pay slip for {h.name}</h2>
      <div className="u-card u-slip-offer">
        <p>{h.name} gets this month as a page in {LANGS[h.lang].name}: days worked, leave, advance and the total, read aloud. A record you both agree on, and one {h.name} can keep and show. Best sent on the last day of the month: before that it says "whole month, if nothing changes".</p>
        <div className="u-row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <a className="u-chip on" target="_blank" rel="noreferrer" href={slipWaHref(h, makeSlip(h, getState()))} onClick={() => { haptic('success'); toast(`Pay slip ready for ${h.name}. Press send in WhatsApp.`) }}><IWhatsApp size={15} /> Send pay slip</a>
          <a className="u-chip" target="_blank" rel="noreferrer" href={slipLink(makeSlip(h, getState()))} onClick={() => haptic('light')}>See what {h.name} gets</a>
        </div>
      </div>

      {helpers.length > 1 && (
        <>
          <h2 className="u-h2">Month end, everyone</h2>
          <p className="u-muted" style={{ margin: '-4px 2px 10px', fontSize: 14 }}>
            {MONTHS[t.getMonth()]} for {helpers.length} people: ₹{everyone.reduce((a, e) => a + e.total, 0).toLocaleString('en-IN')}. One tap each: WhatsApp opens with that person's pay slip, in their language.
          </p>
          <div className="u-list u-monthend">
            {everyone.map(({ x, total: sum }) => (
              <div key={x.id} className="u-item" style={{ cursor: 'default', minHeight: 60 }}>
                <Avatar helper={x} size={34} />
                <span style={{ flex: 1, minWidth: 0 }}>{x.name}<small>₹{sum.toLocaleString('en-IN')} · {LANGS[x.lang].name}</small></span>
                <a className={`u-chip${slipped.includes(x.id) ? '' : ' on'}`} target="_blank" rel="noreferrer" href={slipWaHref(x, makeSlip(x, getState()))} aria-label={`Send ${x.name}'s pay slip on WhatsApp`} onClick={() => { haptic('light'); setSlipped((ids) => (ids.includes(x.id) ? ids : [...ids, x.id])) }}>
                  {slipped.includes(x.id) ? <><ICheck size={15} /> Opened</> : <><IWhatsApp size={15} /> Slip</>}
                </a>
              </div>
            ))}
          </div>
        </>
      )}

      <h2 className="u-h2">Every entry, and who said it</h2>
      <div className="u-list">
        {entries.map((e) => (
          <div key={e.id} className="u-item" style={{ cursor: 'default', minHeight: 58 }}>
            <span style={{ width: 54, flexShrink: 0, whiteSpace: 'nowrap', fontSize: 14, color: 'var(--muted)' }}>{fromIso(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
            <span style={{ flex: 1, fontSize: 16 }}>
              {isMonthPaid(e) ? 'Paid for the month' : TYPE[e.type]}{e.qty ? ` · ${e.qty}` : ''}{e.amount ? ` · ₹${e.amount}` : ''}{e.type === 'leave' && e.paid === false ? ' · unpaid' : ''}
            </span>
            <span className={`u-pill ${e.source === 'voice' ? 'ok' : e.source === 'reply' ? 'note' : ''}`} style={e.source === 'seed' || e.source === 'manual' ? { background: 'var(--bubble)', color: 'var(--muted)' } : undefined}>
              {e.source === 'voice' ? <><Mic size={11} /> You said</> : e.source === 'reply' ? <>{h.name} said</> : isMonthPaid(e) ? 'You marked' : 'Earlier'}
            </span>
            <button className="u-icon-btn" style={{ width: 38, height: 38 }} aria-label="Remove entry" onClick={() => {
              haptic('light')
              setState((s) => ({ ...s, ledger: s.ledger.filter((x) => x.id !== e.id) }))
              toast('Entry removed. The bill is updated.')
            }}><Trash2 size={16} /></button>
          </div>
        ))}
        {!entries.length && <div className="u-item u-muted" style={{ cursor: 'default' }}>No changes this month - normal days.</div>}
      </div>
    </main>
  )
}
