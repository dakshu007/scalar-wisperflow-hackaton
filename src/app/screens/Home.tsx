/** Home: a conversation with your household. */
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ISend as ArrowUp, ITalk as AudioLines, ICheck as Check, IChevron as ChevronRight, IMic as Mic, IPlus as Plus, IBasket as ShoppingBasket, ISpark as Sparkles, IClose as X } from '../ui/Icons'
import { setState, useStore } from '../../lib/store'
import type { Helper, Message } from '../../lib/types'
import { LANGS, langStyle } from '../../lib/i18n'
import { addDays, greeting, today } from '../../lib/dates'
import { todayStatus } from '../../lib/ledger'
import { applyChip } from '../../lib/actions'
import { haptic } from '../../lib/native'
import { recognitionSupported, useVoice } from '../../lib/speech'
import { useFlow } from '../flow/Flow'
import { useShell } from '../shell/Shell'
import { ArtHome } from '../ui/Art'
import { Avatar, PlayButton, useToast } from '../ui/kit'
import { ConnectCard } from '../sheets/ConnectAI'
import { HelperSheet } from './HelperSheet'

export const EXAMPLES = [
  { tag: 'Tanglish', text: 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.' },
  { tag: 'Hinglish', text: 'Kal guests aa rahe hain, Sunita didi 6 roti extra banana. Ramesh bhaiya kal 1 packet extra doodh dena.' },
  { tag: 'Advance', text: 'Lakshmi ku advance kudukanum.' },
  { tag: 'Misheard', text: 'Ramessh tomorrow no milk.' },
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
  const since = addDays(today(), -3).getTime()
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

function joinNames(xs: string[]) {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`
}

function BatchBlock({ b, helpers, onOpen }: { b: Extract<Block, { kind: 'batch' }>; helpers: Helper[]; onOpen: (h: Helper) => void }) {
  const people = b.items.map((m) => helpers.find((h) => h.id === m.helperId)).filter(Boolean) as Helper[]
  const langs = [...new Set(b.items.map((m) => LANGS[m.nativeLang].native))]
  const bill = b.items.every((m) => m.kind === 'bill')
  const heard = b.items.filter((m) => m.heard).length
  return (
    <motion.div className="u-msgs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      {b.said && <p className="u-bubble me">{b.said}</p>}
      <p className="u-bubble">
        {bill
          ? `Sent this month’s bill to ${joinNames(people.map((p) => p.name))}, read aloud in their language.`
          : `Sent to ${joinNames(people.map((p) => p.name))}${langs.length > 1 ? ` — in ${joinNames(langs)}` : ` in ${langs[0]}`}.`}
      </p>
      <div className="u-recipients">
        {b.items.map((m) => {
          const h = helpers.find((x) => x.id === m.helperId)
          if (!h) return null
          return (
            <div key={m.id} className="u-recipient" role="button" tabIndex={0} onClick={() => { haptic('light'); onOpen(h) }} onKeyDown={(e) => e.key === 'Enter' && onOpen(h)}>
              <Avatar helper={h} size={38} />
              <div className="txt">
                <b>{h.name}</b>
                <span style={langStyle(m.nativeLang)}>{m.native}</span>
              </div>
              {m.heard && <Check size={17} style={{ color: 'var(--accent)' }} aria-label="Heard" />}
              <PlayButton text={m.native} lang={m.nativeLang} size={36} soft />
            </div>
          )
        })}
      </div>
      <div className="u-outline-card" style={{ marginTop: 4, padding: '12px 16px', fontSize: 15 }}>
        <span className="u-check-circle" style={{ width: 26, height: 26 }}><Check size={14} /></span>
        <span style={{ flex: 1 }}>{heard === b.items.length ? 'Heard by everyone' : `Heard by ${heard} of ${b.items.length}`}</span>
        <span className="u-muted" style={{ fontSize: 13 }}>{time(b.at)}</span>
      </div>
    </motion.div>
  )
}

function ReplyBlock({ m, helper }: { m: Message; helper: Helper }) {
  const toast = useToast()
  return (
    <motion.div className="u-reply" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="who">
        <Avatar helper={helper} size={30} />
        <span style={{ flex: 1 }}>{helper.name} replied in {LANGS[m.nativeLang].name}</span>
        <span className="u-muted" style={{ fontWeight: 400 }}>{time(m.createdAt)}</span>
      </div>
      <p className="en">{m.translated === 'none' ? 'Couldn’t translate this one — tap play to listen.' : `“${m.en}”`}</p>
      <div className="orig">
        <PlayButton text={m.native} lang={m.nativeLang} audio={m.audio} size={34} />
        <span style={{ ...langStyle(m.nativeLang), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.native}</span>
      </div>
      {!!m.chips?.length && (
        <div className="chips">
          {m.chips.map((c) => (
            <button
              key={c.id}
              className={`u-chip ${c.done ? 'done' : 'on'}`}
              disabled={c.done || (c.kind === 'advance' && !c.amount)}
              onClick={() => {
                applyChip(m.id, c, helper)
                haptic('success')
                toast(c.kind === 'shopping' ? `${c.item} added to the shopping list` : c.kind === 'advance' ? `₹${c.amount} advance written in ${helper.name}’s ledger` : 'Done — ledger updated')
              }}
            >
              {c.done ? <Check size={15} /> : c.kind === 'shopping' ? <ShoppingBasket size={15} /> : <Sparkles size={15} />}
              {c.label}
            </button>
          ))}
        </div>
      )}
    </motion.div>
  )
}

function Composer() {
  const { talk, understand, phase } = useFlow()
  const lang = useStore((s) => s.settings.recogLang)
  const dictation = useVoice({ lang })
  const [text, setText] = useState('')
  const [tray, setTray] = useState(false)
  const busy = phase === 'thinking'
  const submit = async () => {
    const t = text.trim()
    if (!t) return
    haptic('medium')
    setText('')
    await understand(t)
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
      <form className="u-composer" onSubmit={(e) => { e.preventDefault(); void submit() }}>
        <button type="button" className="u-icon-btn" aria-label={tray ? 'Close examples' : 'Examples'} aria-expanded={tray} onClick={() => { haptic('tick'); setTray(!tray) }}>
          {tray ? <X size={24} /> : <Plus size={26} strokeWidth={1.8} />}
        </button>
        <textarea
          rows={1}
          value={text}
          disabled={busy}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void submit() } }}
          placeholder={busy ? 'Understanding…' : dictation.listening ? 'Listening…' : 'Tell your home…'}
          aria-label="Message your household"
        />
        {recognitionSupported() && !text.trim() && (
          <button type="button" className="u-icon-btn" aria-label={dictation.listening ? 'Stop dictation' : 'Dictate'} onClick={async () => {
            if (dictation.listening) return dictation.stop()
            haptic('light')
            const r = await dictation.start()
            if (r.transcript) setText((t) => `${t} ${r.transcript}`.trim())
          }}>
            <Mic size={23} style={dictation.listening ? { color: 'var(--warm)' } : undefined} />
          </button>
        )}
        {text.trim() ? (
          <button className="u-send" aria-label="Review and send" disabled={busy}><ArrowUp size={23} /></button>
        ) : (
          <button type="button" className="u-talk" onClick={talk} disabled={busy}>
            <AudioLines size={19} /> Talk
          </button>
        )}
      </form>
    </div>
  )
}

export default function Home() {
  const helpers = useStore((s) => s.helpers)
  const messages = useStore((s) => s.messages)
  const ledger = useStore((s) => s.ledger)
  const shopping = useStore((s) => s.shopping)
  const name = useStore((s) => s.settings.employerName)
  const { understand } = useFlow()
  const shell = useShell()
  const [hideConnect, setHideConnect] = useState(() => sessionStorage.getItem('unisay:hide-connect') === '1')
  const [open, setOpen] = useState<Helper | null>(null)
  const blocks = useMemo(() => buildBlocks(messages), [messages])
  const end = useRef<HTMLDivElement>(null)
  const toBuy = shopping.filter((s) => !s.done)

  // Seeing Home counts as reading replies.
  useEffect(() => {
    if (messages.some((m) => m.from === 'helper' && !m.heard)) {
      setState((s) => ({ ...s, messages: s.messages.map((m) => (m.from === 'helper' && !m.heard ? { ...m, heard: true } : m)) }))
    }
  }, [messages])

  const count = blocks.length
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [count])

  let lastDay = ''
  return (
    <main className="u-screen with-composer">
      <p className="u-eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <h1 className="u-title">{greeting()},<br />{name.trim() || 'there'}.</h1>

      <div className="u-quick" style={{ margin: '18px -18px 0', padding: '4px 18px 8px', gap: 14 }} aria-label="Today at home">
        {helpers.map((h) => {
          const st = todayStatus(h, ledger)
          return (
            <button key={h.id} onClick={() => { haptic('light'); setOpen(h) }} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, width: 66, flexShrink: 0 }}>
              <Avatar helper={h} size={54} ring={st.tone === 'off' ? 'off' : 'ok'} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>{h.name}</span>
              <span style={{ fontSize: 11, color: st.tone === 'off' ? 'var(--warm-ink)' : 'var(--muted)', marginTop: -6, textAlign: 'center', lineHeight: 1.2 }}>{st.tone === 'off' ? st.label.replace(' today', '') : st.tone === 'note' ? st.label.replace(' today', '') : 'Today'}</span>
            </button>
          )
        })}
      </div>

      <AnimatePresence>
        {!hideConnect && (
          <div style={{ marginTop: 16 }}>
            <ConnectCard onDismiss={() => { sessionStorage.setItem('unisay:hide-connect', '1'); setHideConnect(true) }} />
          </div>
        )}
      </AnimatePresence>

      {toBuy.length > 0 && (
        <button className="u-outline-card" style={{ width: '100%', marginTop: 16, textAlign: 'left' }} onClick={() => { haptic('light'); shell.open('shopping') }}>
          <span className="u-check-circle"><ShoppingBasket size={16} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            {toBuy.length} to buy
            <span className="u-muted" style={{ display: 'block', fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{toBuy.map((s) => s.name).join(', ')}</span>
          </span>
          <span className="u-muted" style={{ fontSize: 15 }}>See list</span>
          <ChevronRight size={18} className="u-muted" />
        </button>
      )}

      {!blocks.length ? (
        <section style={{ textAlign: 'center', marginTop: 26 }} className="u-fade-in">
          <ArtHome style={{ width: '82%', height: 'auto' }} />
          <h2 style={{ fontSize: 24, fontWeight: 500, margin: '12px 0 4px' }}>What’s happening at home?</h2>
          <p className="u-muted" style={{ margin: '0 0 18px' }}>Say it once in any language. Everyone hears it in theirs.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {EXAMPLES.slice(0, 2).map((ex) => (
              <button key={ex.tag} className="u-outline-card" style={{ textAlign: 'left', fontSize: 15 }} onClick={() => { haptic('light'); void understand(ex.text) }}>
                <span className="u-pill ok">{ex.tag}</span>
                <span style={{ flex: 1 }}>{ex.text}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 14 }} aria-label="Conversation">
          {blocks.map((b) => {
            const d = dayLabel(b.at)
            const showDay = d !== lastDay
            lastDay = d
            return (
              <Fragment key={b.id}>
                {showDay && <p className="u-day">{d}</p>}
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
          <div ref={end} />
        </section>
      )}

      <Composer />
      <HelperSheet helper={open} onClose={() => setOpen(null)} />
    </main>
  )
}
