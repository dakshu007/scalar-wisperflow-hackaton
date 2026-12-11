/** Home: your month at a glance, then a clear conversation with your household. */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ISend, ITalk, ICheck, IChevron, IMic, IPlus, IBasket, ISpark, IClose } from '../ui/Icons'
import { getState, loadDemo, setState, useStore } from '../../lib/store'
import type { Helper, Message } from '../../lib/types'
import { LANGS, langStyle } from '../../lib/i18n'
import { addDays, today } from '../../lib/dates'
import { greetingIn, useTr } from '../../lib/uiText'
import { todayStatus } from '../../lib/ledger'
import { applyChip } from '../../lib/actions'
import { findNumber } from '../../lib/numbers'
import { haptic } from '../../lib/native'
import { recognitionSupported, useVoice } from '../../lib/speech'
import { computeInsights, inr, localSummary, summarize } from '../../lib/insights'
import { usePrefs } from '../../lib/prefs'
import { useFlow } from '../flow/Flow'
import { useShell } from '../shell/Shell'
import { ArtHome, ArtPeople } from '../ui/Art'
import { Orb } from '../ui/Orb'
import { Avatar, PlayButton, useToast } from '../ui/kit'
import { WhatsAppButton, WhatsAppNext, useWhatsApp } from '../ui/WhatsApp'
import { HelperSheet } from './HelperSheet'
import { useFitHint } from '../ui/fitHint'

export const EXAMPLES = [
  { tag: 'Tanglish', text: 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.' },
  { tag: 'Hinglish', text: 'Kal guests aa rahe hain, Sunita didi 6 roti extra banana. Ramesh bhaiya kal 1 packet extra doodh dena.' },
  { tag: 'Advance', text: 'Lakshmi ku advance kudukanum.' },
  { tag: 'Misheard', text: 'Ramessh tomorrow no milk.' },
  { tag: 'Ask', text: 'How much do I owe Sunita this month?' },
]

const dayLabel = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  const diff = Math.round((today().getTime() - d.getTime()) / 86400000)
  return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })
}
const time = (t: number) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

type Block =
  | { kind: 'batch'; id: string; at: number; said?: string; items: Message[] }
  | { kind: 'reply'; id: string; at: number; m: Message }

function buildBlocks(messages: Message[]): Block[] {
  const since = addDays(today(), -6).getTime()
  const out: Block[] = []
  for (const m of [...messages].filter((x) => x.createdAt >= since).sort((a, b) => a.createdAt - b.createdAt)) {
    if (m.from === 'helper') {
      out.push({ kind: 'reply', id: m.id, at: m.createdAt, m })
      continue
    }
    const last = out[out.length - 1]
    const key = m.batchId ?? `${m.kind}-${Math.floor(m.createdAt / 4000)}`
    if (last?.kind === 'batch' && last.id === key) {
      last.items.push(m)
      if (m.said) last.said = m.said
    } else {
      out.push({ kind: 'batch', id: key, at: m.createdAt, said: m.said, items: [m] })
    }
  }
  return out
}

/** Only a note from the last few seconds animates in; older ones are simply there (a long chat re-animating made Home stutter). */
const fresh = (at: number) => (Date.now() - at < 5000 ? { opacity: 0, y: 10 } : false)

const joinNames = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/* ---------------- Conversation ---------------- */

function Speaker({ who, at, side = 'left', avatar }: { who: string; at: number; side?: 'left' | 'right'; avatar?: React.ReactNode }) {
  return (
    <div className={`u-speaker ${side}`}>
      {avatar}
      <b>{who}</b>
      <span>{time(at)}</span>
    </div>
  )
}

function BatchBlock({ b, helpers, onOpen }: { b: Extract<Block, { kind: 'batch' }>; helpers: Helper[]; onOpen: (h: Helper) => void }) {
  const people = b.items.map((m) => helpers.find((h) => h.id === m.helperId)).filter(Boolean) as Helper[]
  const langs = [...new Set(b.items.map((m) => LANGS[m.nativeLang].native))]
  const bill = b.items.every((m) => m.kind === 'bill')
  const heard = b.items.filter((m) => m.heard).length
  const onWa = b.items.filter((m) => m.wa).length
  const n = b.items.length
  const wa = useWhatsApp()
  return (
    <motion.div className="u-thread" initial={fresh(b.at)} animate={{ opacity: 1, y: 0 }}>
      {b.said && (
        <>
          <Speaker who="You" at={b.at} side="right" />
          <p className="u-bubble you">{b.said}</p>
        </>
      )}
      <Speaker who="Unisay" at={b.at} avatar={<span className="u-speaker-orb"><Orb size={26} draw={false} /></span>} />
      <div className="u-bubble ai">
        <p>
          {bill
            ? `Sent this month’s bill to ${joinNames(people.map((p) => p.name))}, read aloud in their language.`
            : `Sent to ${joinNames(people.map((p) => p.name))} - in ${joinNames(langs)}.`}
        </p>
        <div className="u-recipients">
          {b.items.map((m) => {
            const h = helpers.find((x) => x.id === m.helperId)
            if (!h) return null
            return (
              <div key={m.id} className="u-recipient" role="button" tabIndex={0} onClick={() => { haptic('light'); onOpen(h) }} onKeyDown={(e) => e.key === 'Enter' && onOpen(h)}>
                <Avatar helper={h} size={36} />
                <div className="txt">
                  <b>{h.name}</b>
                  <span style={langStyle(m.nativeLang)}>{m.native}</span>
                </div>
                <PlayButton text={m.native} lang={m.nativeLang} audio={m.audio} size={36} soft />
                <WhatsAppButton m={m} helper={h} wa={wa} />
              </div>
            )
          })}
        </div>
        <div className="u-delivery">
          <p className={`u-heard${heard ? ' some' : ''}`}>
            <ICheck size={15} /> {heard === n ? 'Heard by everyone' : heard ? `Heard by ${heard} of ${n}` : onWa ? `On WhatsApp: ${onWa} of ${n}` : n === 1 ? 'Voice note ready' : `${n} voice notes ready`}
          </p>
          <WhatsAppNext items={b.items} helpers={helpers} wa={wa} />
        </div>
      </div>
    </motion.div>
  )
}

function ReplyBlock({ m, helper }: { m: Message; helper: Helper }) {
  const toast = useToast()
  return (
    <motion.div className="u-thread" initial={fresh(m.createdAt)} animate={{ opacity: 1, y: 0 }}>
      <Speaker who={`${helper.name} · in ${LANGS[m.nativeLang].name}`} at={m.createdAt} avatar={<Avatar helper={helper} size={26} />} />
      <div className="u-bubble helper" style={{ borderLeftColor: helper.color }}>
        <p className="en">{m.translated === 'none' ? 'Couldn’t translate this one - tap play to listen.' : `“${m.en}”`}</p>
        <div className="orig">
          <PlayButton text={m.native} lang={m.nativeLang} audio={m.audio} size={36} />
          <span style={langStyle(m.nativeLang)}>{m.native}</span>
        </div>
        {m.understood && (
          <p className={`u-understood ${m.understood}`}>
            {m.understood === 'yes' ? <><ICheck size={15} /> Understood your note</> : <>Check this reply. {m.understoodWhy}</>}
          </p>
        )}
        {!!m.chips?.length && (
          <div className="chips">
            {m.chips.map((c) => (
              <button
                key={c.id}
                className={`u-chip ${c.done ? 'done' : 'on'}`}
                disabled={c.done}
                onClick={() => {
                  if (c.kind === 'advance' && !c.amount) {
                    // No amount was said: ask, never guess.
                    const n = findNumber(window.prompt(`How much advance for ${helper.name}? (₹)`) ?? '')
                    if (!n || n <= 0) return
                    c = { ...c, amount: n }
                  }
                  applyChip(m.id, c, helper)
                  haptic('success')
                  toast(c.kind === 'shopping' ? `${c.item} added to the shopping list` : c.kind === 'advance' ? `₹${c.amount} advance written in ${helper.name}’s ledger` : 'Done - ledger updated')
                }}
              >
                {c.done ? <ICheck size={15} /> : c.kind === 'shopping' ? <IBasket size={15} /> : <ISpark size={15} />}
                {c.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  )
}

/* ---------------- Insights ---------------- */

function InsightsCard() {
  const state = useStore((s) => s)
  const i = useMemo(() => computeInsights(state), [state])
  const [lines, setLines] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [ai, setAi] = useState(false)
  // The tiles above follow the records live. A summary written before a note changed the numbers would contradict them.
  // Everything the summary is written from is in `i` (money, who is waiting, leave, the shopping count), so any change clears it.
  const stamp = JSON.stringify(i)
  useEffect(() => { setLines(null) }, [stamp])
  const run = async () => {
    haptic('medium')
    setBusy(true)
    const before = computeInsights(getState())
    const r = await summarize(before)
    // The records moved while the AI was writing: its summary is about the old numbers. Show this phone's summary of the new ones.
    const now = computeInsights(getState())
    const same = JSON.stringify(now) === JSON.stringify(before)
    setLines(same ? r.lines : localSummary(now))
    setAi(same && r.ai)
    setBusy(false)
    haptic('success')
  }
  return (
    <section className="u-insights" aria-label="This month">
      <div className="u-insights-head">
        <span>{i.month} at a glance</span>
        {i.pending.length > 0 && <span className="u-pill off">{i.pending.length} waiting</span>}
      </div>
      <div className="u-stats">
        <div><small>Month total</small><b>{inr(i.cost)}</b></div>
        <div><small>Already paid</small><b>{inr(i.paid)}</b></div>
        <div className="hl"><small>Still to give</small><b>{inr(i.toGive)}</b></div>
      </div>
      <AnimatePresence initial={false}>
        {lines && (
          <motion.ul className="u-summary" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            {lines.map((l, k) => (
              <motion.li key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * k }}>{l}</motion.li>
            ))}
            <li className="src">{ai ? 'Summarised by your AI' : 'Worked out on this phone'}</li>
          </motion.ul>
        )}
      </AnimatePresence>
      <button className="u-summarize" onClick={() => void run()} disabled={busy}>
        {busy ? <Orb size={26} mode="thinking" draw={false} /> : <ISpark size={18} />}
        {busy ? 'Summarising…' : lines ? 'Summarise again' : 'Summarise insights'}
      </button>
    </section>
  )
}

/* ---------------- Composer ---------------- */

function Composer({ easy }: { easy: boolean }) {
  const toast = useToast()
  const { talk, understand, phase } = useFlow()
  const lang = useStore((s) => s.settings.recogLang)
  const hasPeople = useStore((s) => s.helpers.length > 0)
  const tl = useTr()
  // With nobody at home yet, the same box and mic are used to say who helps.
  const dictation = useVoice({ lang })
  const [text, setText] = useState('')
  const [tray, setTray] = useState(false)
  const busy = phase === 'thinking'
  const hint = busy ? tl('understanding') : dictation.listening ? tl('listening') : hasPeople ? tl('tellHome') : tl('whoHelps')
  const box = useFitHint<HTMLTextAreaElement>(hint)
  const submit = async () => {
    const t = text.trim()
    if (!t) return
    haptic('medium')
    setText('')
    await understand(t)
  }
  if (easy) {
    return (
      <div className="u-composer-wrap">
        <button className="u-talk-big" onClick={() => talk()} disabled={busy} data-tip="talk">
          <IMic size={30} /> {busy ? tl('understanding') : hasPeople ? tl('tapSpeak') : tl('sayWho')}
        </button>
      </div>
    )
  }
  return (
    <div className="u-composer-wrap">
      <AnimatePresence>
        {tray && (
          <motion.div className="u-quick" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
            {EXAMPLES.map((ex) => (
              <button key={ex.tag} className="u-chip" onClick={() => { haptic('light'); setTray(false); void understand(ex.text) }}>
                <span className="u-pill ok" style={{ height: 22 }}>{ex.tag}</span>
                <span style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ex.text}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <form className={`u-composer${hasPeople ? '' : ' empty'}`} onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <button type="button" className="u-icon-btn" aria-label={tray ? 'Close examples' : 'Examples'} aria-expanded={tray} onClick={() => { haptic('tick'); setTray(!tray) }}>
          {tray ? <IClose size={24} /> : <IPlus size={26} />}
        </button>
        <textarea
          ref={box}
          rows={1}
          value={text}
          disabled={busy}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit() } }}
          placeholder={hint}
          aria-label="Message your household"
        />
        {recognitionSupported() && !text.trim() && (
          <button type="button" className="u-icon-btn u-dictate" aria-label={dictation.listening ? 'Stop dictation' : 'Dictate'} onClick={async () => {
            if (dictation.listening) return dictation.stop()
            haptic('light')
            const r = await dictation.start()
            if (r.transcript) setText((t) => `${t} ${r.transcript}`.trim())
            else if (r.error === 'strong-failed') toast('The stronger listener did not answer. Tap again: this time the phone listens by itself.')
          }}>
            <IMic size={23} style={dictation.listening ? { color: 'var(--warm)' } : undefined} />
          </button>
        )}
        {text.trim() ? (
          <button className="u-send" aria-label="Review and send" disabled={busy}><ISend size={23} /></button>
        ) : (
          <button type="button" className="u-talk" onClick={() => talk()} disabled={busy} data-tip="talk">
            <ITalk size={20} /> {tl('talk')}
          </button>
        )}
      </form>
    </div>
  )
}

/* ---------------- Screen ---------------- */

export default function Home() {
  const helpers = useStore((s) => s.helpers)
  const messages = useStore((s) => s.messages)
  const ledger = useStore((s) => s.ledger)
  const shopping = useStore((s) => s.shopping)
  const name = useStore((s) => s.settings.employerName)
  const { easy, appLang } = usePrefs()
  const { understand, talk, onManualAdd } = useFlow()
  const shell = useShell()
  const [open, setOpen] = useState<Helper | null>(null)
  const [adding, setAdding] = useState(false)
  useEffect(() => {
    onManualAdd(() => setAdding(true))
    return () => onManualAdd(null)
  }, [onManualAdd])
  const blocks = useMemo(() => buildBlocks(messages), [messages])
  const end = useRef<HTMLDivElement>(null)
  const toBuy = shopping.filter((s) => !s.done)

  // Seeing Home counts as reading replies.
  useEffect(() => {
    if (messages.some((m) => m.from === 'helper' && !m.heard)) {
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.from === 'helper' && !m.heard ? { ...m, heard: true } : m)) }))
    }
  }, [messages])

  // Coming back to Home jumps straight to the newest note; only a note that arrives while you watch scrolls smoothly.
  const count = blocks.length
  const seen = useRef(0)
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ behavior: seen.current && count > seen.current ? 'smooth' : 'auto', block: 'end' })
    seen.current = count
  }, [count])

  let lastDay = ''
  return (
    <main className="u-screen with-composer">
      <p className="u-eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="u-title">{name.trim() ? <>{greetingIn(appLang)},<br />{name.trim()}.</> : <>{greetingIn(appLang)}.</>}</h1>

      {!helpers.length ? (
        <section className="u-hero-card" style={{ marginTop: 20, textAlign: 'center' }}>
          <div className="u-hero-art"><ArtPeople style={{ width: '80%', height: 'auto' }} /></div>
          <h3>Who helps at home?</h3>
          <p>Just say it: “Sunita is my cook, she speaks Bengali, salary 6000. Ramesh is the milkman, Hindi.” Each one will hear you in their own language.</p>
          <button className="u-btn primary block" onClick={() => talk('people')} data-tip="add"><IMic size={20} /> Say who helps at home</button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
            <button className="u-btn ghost u-btn-two" onClick={() => { haptic('medium'); setAdding(true) }}>Fill a form instead</button>
            <button className="u-btn ghost u-btn-two" onClick={() => { haptic('light'); loadDemo() }}>Try a sample household</button>
          </div>
        </section>
      ) : (
        <>
          <div className="u-quick" style={{ margin: '18px -18px 0', padding: '4px 18px 8px', gap: 12 }} aria-label="Today at home">
            {helpers.map((h) => {
              const st = todayStatus(h, ledger)
              return (
                <button key={h.id} className="u-person" onClick={() => { haptic('light'); setOpen(h) }}>
                  <Avatar helper={h} size={56} ring={st.tone === 'off' ? 'off' : 'ok'} />
                  <span className="n">{h.name}</span>
                  <span className={`s ${st.tone}`}>{st.tone === 'ok' ? 'Coming' : st.label.replace(' today', '')}</span>
                </button>
              )
            })}
            <button className="u-person" onClick={() => { haptic('light'); setAdding(true) }} aria-label="Add a person">
              <span className="u-add-av"><IPlus size={24} /></span>
              <span className="n">Add</span>
            </button>
          </div>

          <InsightsCard />
        </>
      )}


      {toBuy.length > 0 && (
        <button className="u-outline-card" style={{ width: '100%', marginTop: 16, textAlign: 'left' }} onClick={() => { haptic('light'); shell.open('shopping') }}>
          <span className="u-check-circle"><IBasket size={16} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            {toBuy.length} to buy
            <span className="u-muted" style={{ display: 'block', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{toBuy.map((s) => s.name).join(', ')}</span>
          </span>
          <IChevron size={18} className="u-muted" />
        </button>
      )}

      {helpers.length > 0 && (
        !blocks.length ? (
          <section style={{ textAlign: 'center', marginTop: 26 }} className="u-fade-in">
            <ArtHome style={{ width: '82%', height: 'auto' }} />
            <h2 style={{ fontSize: 24, fontWeight: 500, margin: '12px 0 4px' }}>What’s happening at home?</h2>
            <p className="u-muted" style={{ margin: '0 0 18px' }}>Tap <b>Talk</b> and say it once, in any language. Everyone hears it in theirs.</p>
            {!easy && helpers.some((h) => h.id === 'sunita') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {EXAMPLES.slice(0, 2).map((ex) => (
                  <button key={ex.tag} className="u-outline-card" style={{ textAlign: 'left', fontSize: 15 }} onClick={() => { haptic('light'); void understand(ex.text) }}>
                    <span className="u-pill ok">{ex.tag}</span>
                    <span style={{ flex: 1 }}>{ex.text}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="u-conversation" aria-label="Conversation">
            {blocks.map((b) => {
              const d = dayLabel(b.at)
              const showDay = d !== lastDay
              lastDay = d
              return (
                <Fragment key={b.id}>
                  {showDay && <p className="u-day"><span>{d}</span></p>}
                  {b.kind === 'batch' ? (
                    <BatchBlock b={b} helpers={helpers} onOpen={setOpen} />
                  ) : (
                    (() => {
                      const h = helpers.find((x) => x.id === b.m.helperId)
                      return h ? <ReplyBlock m={b.m} helper={h} /> : null
                    })()
                  )}
                </Fragment>
              )
            })}
            <div ref={end} className="u-end" />
          </section>
        )
      )}

      <Composer easy={easy} />
      <HelperSheet helper={open} onClose={() => setOpen(null)} />
      <HelperSheet helper={null} adding={adding} onClose={() => setAdding(false)} />
    </main>
  )
}
