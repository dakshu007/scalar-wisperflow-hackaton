/**
 * The helper's side. Everything is in their language and works without reading:
 * big play buttons for each note, one big mic to reply, and their own bill.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronDown, IndianRupee } from 'lucide-react'
import { IBack as ChevronLeft, IMic as Mic, IPause as Pause, IPlay as Play, IStop as Square } from '../ui/Icons'
import { useStore } from '../../lib/store'
import type { Lang, Message } from '../../lib/types'
import { LANGS, UI, billSentence, langStyle } from '../../lib/i18n'
import { jobLabel } from '../../lib/jobs'
import { chime, useVoice } from '../../lib/speech'
import { addReply, markHeard } from '../../lib/actions'
import { freeTranslate, hasAI, understandReply } from '../../lib/ai'
import { replyChips } from '../../lib/parser'
import { computeBill, daysWorked } from '../../lib/ledger'
import { today } from '../../lib/dates'
import { haptic } from '../../lib/native'
import { play, stopPlayback } from '../../lib/voice'
import { Avatar, Wave, usePlayer } from '../ui/kit'

const PRESETS: Record<string, { native: string; en: string }[]> = {
  sunita: [
    { native: 'দিদি, গ্যাস প্রায় শেষ, আর আমার ৫০০ টাকা অ্যাডভান্স লাগবে।', en: 'Didi, the gas is almost finished, and I need a ₹500 advance.' },
    { native: 'কাল আমি আসতে পারব না, শরীর খারাপ।', en: 'I can’t come tomorrow, I’m not feeling well.' },
  ],
  ramesh: [
    { native: 'भैया, कल से दूध का रेट 32 रुपये हो जाएगा।', en: 'From tomorrow the milk rate becomes ₹32.' },
    { native: 'ठीक है, समझ गया।', en: 'Okay, understood.' },
  ],
  raju: [
    { native: 'ଆଜି 14ଟି ଲୁଗା ନେଲି।', en: 'I took 14 clothes today.' },
    { native: 'ଠିକ ଅଛି, କେବଳ ୟୁନିଫର୍ମ ଇସ୍ତ୍ରି କରିବି।', en: 'Okay, I’ll iron only the uniforms.' },
  ],
  lakshmi: [
    { native: 'அம்மா, சோப்பு தீர்ந்து போச்சு, நாளைக்கு லீவு வேணும்.', en: 'Amma, the soap is finished, and I need leave tomorrow.' },
    { native: 'சரி அம்மா, புரிஞ்சுது.', en: 'Okay amma, understood.' },
  ],
  manoj: [{ native: 'సరే సార్, ఆదివారం వరకు పేపర్ వేయను.', en: 'Okay sir, I won’t deliver the paper until Sunday.' }],
}

const RECOG: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN', or: 'or-IN', ta: 'ta-IN', te: 'te-IN', kn: 'kn-IN' }

function Note({ m }: { m: Message }) {
  const { playing, toggle } = usePlayer()
  const bill = m.kind === 'bill'
  return (
    <motion.article className={`u-note${bill ? ' bill' : ''}`} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      {!m.heard && <span className="new" aria-label="New" />}
      <div className="u-row" style={{ gap: 16 }}>
        <button className="u-note-play" aria-label={playing ? 'Stop' : 'Play'} onClick={async () => {
          await toggle(m.native, m.nativeLang, m.audio)
          if (!m.heard) markHeard(m.id)
        }}>
          {playing ? <Pause size={32} fill="currentColor" strokeWidth={0} /> : <Play size={32} fill="currentColor" strokeWidth={0} style={{ marginLeft: 4 }} />}
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          {bill ? (
            <div className="u-row" style={{ gap: 2, fontSize: 40, fontWeight: 500, letterSpacing: '-0.02em' }}>
              <IndianRupee size={28} />{m.native.match(/₹([\d,]+)/g)?.pop()?.replace('₹', '') ?? ''}
            </div>
          ) : (
            <Wave seed={m.createdAt % 97} playing={playing} />
          )}
          <div className="u-muted" style={{ fontSize: 13, marginTop: 4 }}>{new Date(m.createdAt).toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</div>
        </div>
      </div>
      <p style={langStyle(m.nativeLang)}>{m.native}</p>
    </motion.article>
  )
}

export default function HelperPhone() {
  const { id } = useParams()
  const nav = useNavigate()
  const helper = useStore((s) => s.helpers.find((h) => h.id === id))
  const messages = useStore((s) => s.messages)
  const ledger = useStore((s) => s.ledger)
  const voice = useVoice({ lang: helper ? RECOG[helper.lang] : 'en-IN', record: true })
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [demo, setDemo] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  /** When a demo reply was last tapped. A double tap must not send it twice, and its second tap must not start the mic.
   *  (Kept up here: a hook below the "No one here." return would blank the page when the person appears or goes.) */
  const lastPreset = useRef(0)
  const embed = new URLSearchParams(location.search).has('embed')
  const thread = useMemo(() => messages.filter((m) => m.helperId === id).sort((a, b) => a.createdAt - b.createdAt), [messages, id])

  // Scroll this phone's own page (not a parent stage page) so the newest note sits above the mic.
  useEffect(() => {
    if (!thread.length) return
    const t = window.setTimeout(() => {
      const sc = document.getElementById('u-page') ?? document.scrollingElement
      sc?.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' })
    }, 120)
    return () => window.clearTimeout(t)
  }, [thread.length])
  useEffect(() => () => stopPlayback(), [])

  if (!helper) {
    return (
      <main className="u-screen" style={{ textAlign: 'center' }}>
        <h1 className="u-title">No one here.</h1>
        <button className="u-btn primary" style={{ marginTop: 20 }} onClick={() => nav('/app')}>Back to Unisay</button>
      </main>
    )
  }
  const ui = UI[helper.lang]

  const submit = async (native: string, audio?: string, presetEn?: string) => {
    setStatus('sending')
    let en = presetEn ?? ''
    let chips = replyChips(`${native} ${presetEn ?? ''}`, helper)
    let translated: Message['translated'] = presetEn ? 'preset' : 'none'
    if (!presetEn && native) {
      if (hasAI()) {
        try {
          const r = await understandReply(native, helper)
          en = r.en
          chips = r.chips
          translated = 'ai'
        } catch { /* fall back below */ }
      }
      if (!en) {
        const t = helper.lang === 'en' ? native : await freeTranslate(native, helper.lang, 'en')
        if (t) {
          en = t
          translated = 'free'
          chips = replyChips(`${native} ${t}`, helper)
        }
      }
    }
    addReply({ helperId: helper.id, en: en || 'Voice reply', native: native || '🎤', nativeLang: helper.lang, audio, chips, translated })
    haptic('success')
    chime()
    setStatus('sent')
    void play(ui.received, helper.lang, { device: true })
    setTimeout(() => setStatus('idle'), 2400)
  }

  const record = async () => {
    if (voice.listening) return voice.stop()
    if (Date.now() - lastPreset.current < 900) return
    stopPlayback()
    haptic('medium')
    const r = await voice.start()
    if (!r.transcript && !r.audio) {
      setStatus(r.durationMs < 800 ? 'idle' : 'error')
      if (r.durationMs >= 800) setTimeout(() => setStatus('idle'), 2500)
      return
    }
    void submit(r.transcript, r.audio)
  }

  const t = today()
  const bill = computeBill(helper, ledger, t.getFullYear(), t.getMonth(), true)
  const presets = PRESETS[helper.id] ?? []

  return (
    <div className="u-hp">
      <header className="u-hp-head">
        {!embed && (
          <button className="u-round" style={{ width: 46, height: 46 }} aria-label="Back to Unisay" onClick={() => { haptic('light'); nav(-1) }}>
            <ChevronLeft size={24} />
          </button>
        )}
        <Avatar helper={helper} size={46} />
        <div className="u-hp-who" style={{ flex: 1, minWidth: 0, lineHeight: 1.2 }}>
          <div style={{ fontSize: 18, fontWeight: 500, ...langStyle(helper.lang) }}>{ui.from}</div>
          <div className="u-muted" style={{ fontSize: 13 }}>{helper.name} · {jobLabel(helper)} · {LANGS[helper.lang].native}</div>
        </div>
        <button className="u-chip on" aria-label={ui.hisaab} style={langStyle(helper.lang)} onClick={() => void play(billSentence(helper, helper.lang, daysWorked(helper, bill), bill.advance, bill.total), helper.lang, { rate: 0.9 })}>
          <IndianRupee size={15} /> <span className="lbl">{ui.hisaab}</span>
        </button>
      </header>

      <section className="u-hp-list" aria-label="Voice notes">
        {!thread.length && <p className="u-muted" style={{ textAlign: 'center', marginTop: 50, ...langStyle(helper.lang) }}>{ui.noMsgs}</p>}
        <AnimatePresence initial={false}>
          {thread.map((m) => m.from === 'employer'
            ? <Note key={m.id} m={m} />
            : <motion.p key={m.id} className="u-mine" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}><span style={langStyle(helper.lang)}>{m.native}</span></motion.p>)}
        </AnimatePresence>
        <div ref={end} />
      </section>

      <footer className="u-hp-foot">
        <p role="status" style={{ margin: 0, minHeight: 24, fontSize: 16, fontWeight: 500, color: status === 'sent' ? 'var(--accent-text)' : 'var(--text-2)', ...langStyle(helper.lang) }}>
          {voice.listening ? ui.listening : status === 'sending' ? '…' : status === 'sent' ? `✓ ${ui.received}` : status === 'error' ? '🎤 ?' : ui.reply}
        </p>
        <button className={`u-big-mic${voice.listening ? ' live' : ''}`} aria-label={ui.reply} disabled={status === 'sending'} onClick={() => void record()}>
          {voice.listening && <span className="ring" />}
          {voice.listening ? <Square size={34} fill="currentColor" strokeWidth={0} /> : <Mic size={42} />}
        </button>
        {presets.length > 0 && (
          <div style={{ width: '100%', maxWidth: 520 }}>
            <button className="u-row u-muted" style={{ margin: '0 auto', gap: 4, fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }} onClick={() => { haptic('tick'); setDemo(!demo) }}>
              Demo replies <ChevronDown size={14} style={{ transform: demo ? 'rotate(180deg)' : undefined, transition: 'transform .2s' }} />
            </button>
            <AnimatePresence>
              {demo && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                  <div style={{ display: 'grid', gap: 8, paddingTop: 10 }}>
                    {presets.map((p) => (
                      <button key={p.native} className="u-card" style={{ textAlign: 'left', padding: '10px 14px' }} onClick={() => { if (Date.now() - lastPreset.current < 1000) return; lastPreset.current = Date.now(); haptic('light'); setDemo(false); void submit(p.native, undefined, p.en) }}>
                        <span style={{ fontSize: 15, ...langStyle(helper.lang) }}>{p.native}</span>
                        <span className="u-muted" style={{ display: 'block', fontSize: 12.5 }}>{p.en}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </footer>
    </div>
  )
}


