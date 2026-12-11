/**
 * Check before sending: one card per person, in their language, read back aloud.
 * Nothing goes out while a question is open, and money is never guessed.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CircleAlert } from 'lucide-react'
import { IMic as Mic, IPencil as Pencil, IPhone, ISend as Send, ISpark, ITrash as Trash2 } from '../ui/Icons'
import type { Action, Clarification, Draft, Helper } from '../../lib/types'
import { LANGS, actionSentence, canTemplate, composeMessage, langStyle } from '../../lib/i18n'
import { jobLabel } from '../../lib/jobs'
import { parseOffline } from '../../lib/parser'
import { describeDates } from '../../lib/dates'
import { findNumber } from '../../lib/numbers'
import { listenForYesNo } from '../../lib/speech'
import { translateText } from '../../lib/ai'
import { setState, useStore } from '../../lib/store'
import { sendTo, useTr } from '../../lib/uiText'
import { usePrefs } from '../../lib/prefs'
import { iso, today } from '../../lib/dates'
import { draftFromNotice, impactOf, noticeAll, rupees, type Impact, type Notice } from '../../lib/notice'
import { haptic } from '../../lib/native'
import { play, stopPlayback } from '../../lib/voice'
import { Avatar, PlayButton, Sheet, useToast } from '../ui/kit'

type SetList<T> = (v: T[] | ((v: T[]) => T[])) => void

/** Which brain understood the sentence, and how long it took. */
export interface Understood { by: 'ai' | 'phone' | 'fallback'; name?: string; ms: number }

const took = (ms: number) => (ms < 950 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`)

function UnderstoodBy({ via }: { via: Understood }) {
  return (
    <p className={`u-via ${via.by}`}>
      {via.by === 'ai' ? <ISpark size={14} /> : <IPhone size={14} />}
      {via.by === 'ai' && <span>Understood by <b>{via.name || 'AI'}</b> in {took(via.ms)}</span>}
      {via.by === 'phone' && <span>Understood <b>on this phone</b> in {took(via.ms)} · works offline</span>}
      {via.by === 'fallback' && <span>{via.name || 'AI'} didn’t answer, so <b>this phone</b> understood it in {took(via.ms)}</span>}
    </p>
  )
}

function shortSummary(d: Draft, h: Helper) {
  const parts = d.actions.map((a: Action) => {
    const dt = describeDates(a.dates)
    switch (a.type) {
      case 'leave': return `${a.paid === false ? 'unpaid ' : ''}leave ${dt}`
      case 'pause': return h.role === 'milkman' ? `no milk ${dt}` : h.role === 'paper' ? `no paper ${dt}` : `no need to come ${dt}`
      case 'extra': return `${a.qty} extra ${dt}`
      case 'count': return `${a.qty} clothes`
      case 'advance': return `${a.amount} rupees advance`
      case 'note': return a.noteKey === 'only_iron' ? `only ${a.item}` : a.noteKey === 'guests' ? 'guests are coming' : a.noteKey === 'leave_cancelled' ? 'leave cancelled' : a.noteKey === 'intro' ? 'an introduction' : a.noteKey === 'thanks' ? 'a thank you' : 'a note'
    }
  })
  return `${h.name}, ${parts.join(', ')}`
}

function summarySpeech(drafts: Draft[], helpers: Helper[], notices: Notice[] = []) {
  const lines = drafts.map((d) => shortSummary(d, helpers.find((h) => h.id === d.helperId)!))
  // What Unisay noticed is said before "yes", so a spoken yes never skips it by accident.
  const noticed = notices.length ? ` I noticed: ${notices.map((n) => n.text).join(' ')} Tap the button on screen if you want that.` : ''
  return `${drafts.length === 1 ? 'One message' : `${drafts.length} messages`}. ${lines.join('. ')}.${noticed} Say yes to send.`
}

/** What one sentence changes: people, languages, and the month's bills. */
export function ImpactLine({ impact, className = 'u-impact' }: { impact: Impact; className?: string }) {
  if (!impact.people) return null
  return (
    <p className={className} aria-label="What this sentence changes">
      <span><b>1</b> sentence</span>
      <span><b>{impact.people}</b> {impact.people === 1 ? 'person' : 'people'}</span>
      <span><b>{impact.languages}</b> {impact.languages === 1 ? 'language' : 'languages'}</span>
      {impact.saved > 0 && <span className="good"><b>{rupees(impact.saved)}</b> off the bills</span>}
      {impact.added > 0 && <span><b>{rupees(impact.added)}</b> more for extras</span>}
      {impact.advance > 0 && <span><b>{rupees(impact.advance)}</b> advance recorded</span>}
    </p>
  )
}

/** Numbers and days are highlighted so a misheard one stands out. */
function Highlight({ text }: { text: string }) {
  const parts = text.split(/(₹?\d[\d,]*|\b(?:today|tomorrow|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)\b)/g)
  return <>{parts.map((p, i) => (i % 2 ? <mark key={i} className="u-hl">{p}</mark> : <span key={i}>{p}</span>))}</>
}

export function ReviewSheet({ open, said, via, drafts, setDrafts, clarifications, setClarifications, onSend, onAgain, onClose }: {
  open: boolean
  said: string
  via?: Understood | null
  drafts: Draft[]
  setDrafts: SetList<Draft>
  clarifications: Clarification[]
  setClarifications: SetList<Clarification>
  onSend: () => void
  onAgain: () => void
  onClose: () => void
}) {
  const helpers = useStore((s) => s.helpers)
  const tl = useTr()
  const { appLang } = usePrefs()
  const [editing, setEditing] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [amount, setAmount] = useState('')
  const [voiceState, setVoiceState] = useState<'idle' | 'speaking' | 'awaiting'>('idle')
  const H = (id: string) => helpers.find((h) => h.id === id)!
  const blocking = clarifications.length > 0
  const languages = new Set(drafts.map((d) => H(d.helperId)?.lang)).size
  // Helpers the user already answered for: a card removed, or "No" to a suggestion. Starts again with every new sentence.
  const [skip, setSkip] = useState<string[]>([])
  useEffect(() => setSkip([]), [said])
  const ledger = useStore((s) => s.ledger)
  const toast = useToast()
  const notices = useMemo(() => noticeAll(said, drafts, { helpers, ledger }, skip), [said, drafts, helpers, ledger, skip])
  const impact = useMemo(() => impactOf(drafts, helpers), [drafts, helpers])
  const skipKey = (n: Notice) => (n.kind === 'pay' || n.kind === 'unleave' ? `${n.kind}:${n.helperId}` : n.helperId)
  const acceptNotice = (list: Notice[]) => {
    haptic('light')
    for (const n of list) {
      const h = H(n.helperId)
      if (!h) continue
      if (n.kind === 'pay' && n.amount) {
        // A new salary counts from now; a new price per packet or piece starts tomorrow, and what came up to today keeps the old price.
        const until = iso(today())
        setState((s) => ({ ...s, helpers: s.helpers.map((x) => (x.id !== h.id ? x
          : x.pay.kind === 'monthly' ? { ...x, pay: { ...x.pay, amount: n.amount! } }
          : x.pay.kind === 'perUnit' ? { ...x, pay: { ...x.pay, unitPrice: n.amount!, was: { price: x.pay.unitPrice, until } } }
          : { ...x, pay: { ...x.pay, rate: n.amount!, was: { price: x.pay.rate, until } } })) }))
        toast(h.pay.kind === 'monthly' ? `${h.name}'s salary is now ${rupees(n.amount)}.` : `${h.name}'s new price is ${rupees(n.amount)} from tomorrow.`)
      } else if (n.kind === 'unleave' && n.dates?.length) {
        const days = new Set(n.dates)
        setState((s) => ({ ...s, ledger: s.ledger.filter((e) => !(e.helperId === h.id && e.type === 'leave' && days.has(e.date))) }))
        // Her card now says it plainly, in her language: the leave is cancelled, come as usual.
        const card = draftFromNotice({ ...n, action: { type: 'note', noteKey: 'leave_cancelled', dates: n.dates } }, h)
        setDrafts((ds) => (ds.some((d) => d.helperId === h.id) ? ds.map((d) => (d.helperId === h.id ? card : d)) : [...ds, card]))
        toast(`${h.name}'s leave is off the ledger.`)
      } else if (n.action) {
        const card = draftFromNotice(n, h)
        setDrafts((ds) => (ds.some((d) => d.helperId === h.id) ? ds : [...ds, card]))
      }
      setSkip((x) => [...x, skipKey(n)])
    }
  }
  const offerLabel = (n: Notice) => (n.kind === 'forgot' ? `Add ${n.offer}` : n.offer.charAt(0).toUpperCase() + n.offer.slice(1))

  // Read back, then listen for “yes / seri / haan” or “no / venaam”.
  const latest = useRef({ drafts, clarifications, helpers, onSend, onAgain, notices })
  latest.current = { drafts, clarifications, helpers, onSend, onAgain, notices }
  const spokeFor = useRef('')
  const cancelListen = useRef<() => void>(() => {})
  const key = open && drafts.length ? drafts.map((d) => d.helperId + d.en).join('|') + '#' + clarifications.length : ''
  useEffect(() => {
    if (!key || spokeFor.current === key) return
    spokeFor.current = key
    cancelListen.current()
    const { drafts: ds, clarifications: cs, helpers: hs, notices: ns } = latest.current
    const question = cs[0]
    setVoiceState('speaking')
    void play(question ? `One question before I send. ${question.text.replace(/[“”]/g, '')}` : summarySpeech(ds, hs, ns), 'en').then(() => {
      if (question || spokeFor.current !== key) return setVoiceState('idle')
      setVoiceState('awaiting')
      const l = listenForYesNo(7000)
      cancelListen.current = l.cancel
      void l.promise.then((v) => {
        setVoiceState('idle')
        if (spokeFor.current !== key) return
        if (v === 'yes') latest.current.onSend()
        else if (v === 'no') latest.current.onAgain()
      })
    })
  }, [key])

  useEffect(() => {
    if (open) return
    spokeFor.current = ''
    cancelListen.current()
    stopPlayback()
    setVoiceState('idle')
    setEditing(null)
  }, [open])

  const resolveWho = (c: Extract<Clarification, { kind: 'who' }>, helperId: string | null) => {
    haptic('light')
    setClarifications((cs) => cs.filter((x) => x.id !== c.id))
    if (c.guessId && helperId === null) return setDrafts((ds) => ds.filter((d) => d.helperId !== c.guessId))
    if (c.guessId && helperId === c.guessId) return setDrafts((ds) => ds.map((d) => (d.helperId === c.guessId ? { ...d, confidence: 0.95 } : d)))
    if (helperId && c.actions.length) {
      const h = H(helperId)
      if (!h) return
      // Read the sentence again now that we know who it is for: "leave tomorrow" becomes a real leave entry.
      const again = parseOffline(`${h.name}, ${c.segment}`, [h]).drafts[0]
      const actions = again?.actions.length ? again.actions : c.actions
      const has = drafts.find((d) => d.helperId === helperId)
      const all = [...(has?.actions ?? []), ...actions]
      const en = has ? `${has.en} ${again ? again.en.replace(`${h.name}, `, '').replace(/^./, (x) => x.toUpperCase()) : c.segment}` : again?.en ?? `${h.name}, ${c.segment}`
      const templ = all.every(canTemplate)
      const next: Draft = { helperId, actions: all, en: templ ? composeMessage(h, all, 'en') : en, native: templ ? composeMessage(h, all, h.lang) : '', confidence: 0.9, translated: templ ? 'template' : 'none' }
      setDrafts((ds) => (ds.some((d) => d.helperId === helperId) ? ds.map((d) => (d.helperId === helperId ? next : d)) : [...ds, next]))
      // The whole message is translated again, so the helper hears the added part too.
      if (!templ) void translateText(next.en, h.lang).then((t) => t && setDrafts((ds) => ds.map((d) => (d.helperId === helperId && d.en === next.en ? { ...d, native: t.text, translated: t.via } : d))))
    }
  }

  const resolveAmount = (c: Extract<Clarification, { kind: 'amount' }>, value: number) => {
    haptic('light')
    const h = H(c.helperId)
    setClarifications((cs) => cs.filter((x) => x.id !== c.id))
    setAmount('')
    if (!h) return
    const action: Action = { type: 'advance', dates: c.dates, amount: value }
    setDrafts((ds) => {
      const has = ds.find((d) => d.helperId === h.id)
      if (has) {
        const actions = [...has.actions, action]
        // A card made only of known wording is rebuilt; a freer one keeps its text and gains the advance sentence in both languages.
        if (actions.every(canTemplate)) return ds.map((d) => (d.helperId === h.id ? { ...d, actions, en: composeMessage(h, actions, 'en'), native: composeMessage(h, actions, h.lang), translated: 'template' as const } : d))
        return ds.map((d) => (d.helperId === h.id ? { ...d, actions, en: `${d.en} ${actionSentence(action, h, 'en')}`, native: d.native ? `${d.native} ${actionSentence(action, h, h.lang)}` : d.native } : d))
      }
      return [...ds, { helperId: h.id, actions: [action], en: composeMessage(h, [action], 'en'), native: composeMessage(h, [action], h.lang), confidence: 0.95, translated: 'template' }]
    })
  }

  const saveEdit = async (d: Draft) => {
    const h = H(d.helperId)
    const text = editText.trim()
    setEditing(null)
    if (!h || !text || text === d.en) return
    // Read the edited words again, so the ledger records what the card now says (a new day, a new amount).
    // If they no longer match anything we know, the card becomes a plain note and records nothing.
    const again = parseOffline(new RegExp(`\\b${h.name.split(/\s+/)[0]}\\b`, 'i').test(text) ? text : `${h.name}, ${text}`, [h])
    const re = again.drafts[0]
    if (re && !again.clarifications.length && re.actions.every(canTemplate)) {
      setDrafts((ds) => ds.map((x) => (x.helperId === d.helperId ? { ...x, actions: re.actions, en: re.en, native: re.native, translated: 'template', confidence: 0.95 } : x)))
      return
    }
    // Partly recognised ("... and no need to come on Friday"): keep those entries, send the words as typed.
    const actions: Action[] = re && !again.clarifications.length ? re.actions : [{ type: 'note', dates: [], noteText: text }]
    setDrafts((ds) => ds.map((x) => (x.helperId === d.helperId ? { ...x, actions, en: text, native: '', translated: 'none' } : x)))
    const t = await translateText(text, h.lang)
    setDrafts((ds) => ds.map((x) => (x.helperId === d.helperId && x.en === text ? { ...x, native: t?.text ?? '', translated: t?.via ?? 'none' } : x)))
  }

  return (
    <Sheet open={open} onClose={onClose} label="Review messages" title={tl('review')}>
      {said && <p className="u-bubble me" style={{ marginBottom: 14 }}>{said}</p>}
      <p className="u-eyebrow" style={{ margin: '0 4px 6px' }}>
        {drafts.length ? `${drafts.length} ${drafts.length === 1 ? 'message' : 'messages'} · ${languages} ${languages === 1 ? 'language' : 'languages'}` : 'Nothing to send yet'}
      </p>
      {via && <UnderstoodBy via={via} />}
      <ImpactLine impact={impact} />

      <AnimatePresence initial={false}>
        {clarifications.map((c) => (
          <motion.div key={c.id} className="u-ask" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0, padding: 0 }}>
            <p><CircleAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} /> {c.text}</p>
            {c.kind === 'who' && c.guessId && (
              <div className="u-row" style={{ gap: 8 }}>
                <button className="u-btn primary" style={{ height: 44 }} onClick={() => resolveWho(c, c.guessId!)}>Yes, {H(c.guessId)?.name}</button>
                <button className="u-btn ghost" style={{ height: 44 }} onClick={() => resolveWho(c, null)}>No, remove</button>
              </div>
            )}
            {c.kind === 'who' && !c.guessId && (
              <div className="u-quick" style={{ flexWrap: 'wrap', margin: 0 }}>
                {helpers.map((h) => (
                  <button key={h.id} className="u-chip" onClick={() => resolveWho(c, h.id)}><Avatar helper={h} size={24} /> {h.name}</button>
                ))}
                <button className="u-chip" onClick={() => resolveWho(c, null)}>Skip</button>
              </div>
            )}
            {c.kind === 'amount' && (
              <>
                <div className="u-quick" style={{ flexWrap: 'wrap', margin: '0 0 10px' }}>
                  {[200, 500, 1000].map((v) => <button key={v} className="u-chip" onClick={() => resolveAmount(c, v)}>₹{v}</button>)}
                </div>
                <form className="u-paste" style={{ height: 52 }} onSubmit={(e) => { e.preventDefault(); const n = findNumber(amount); if (n) resolveAmount(c, n) }}>
                  <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="text" placeholder="Amount, e.g. 750 or dhai sau" aria-label="Advance amount" style={{ paddingLeft: 10 }} />
                  <button className="u-btn primary" style={{ height: 40 }}>Set</button>
                </form>
                <button className="u-chip" style={{ marginTop: 10 }} onClick={() => { haptic('light'); setClarifications((cs) => cs.filter((x) => x.id !== c.id)) }}>No advance - skip</button>
              </>
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {notices.length > 0 && !blocking && (
          <motion.section key="notice" className="u-notice" aria-label="Unisay noticed" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0, padding: 0 }}>
            <p className="u-notice-head"><ISpark size={16} /> Unisay noticed</p>
            {notices.map((n) => {
              const h = H(n.helperId)
              if (!h) return null
              return (
                <div key={n.id} className="u-notice-row">
                  <Avatar helper={h} size={34} />
                  <p>{n.text}</p>
                  <div className="u-notice-btns">
                    <button className="u-btn primary" onClick={() => acceptNotice([n])} aria-label={`${offerLabel(n)} for ${h.name}`}>{offerLabel(n)}</button>
                    <button className="u-btn ghost" onClick={() => { haptic('tick'); setSkip((x) => [...x, skipKey(n)]) }} aria-label={`No, not for ${h.name}`}>No</button>
                  </div>
                </div>
              )
            })}
            {notices.length > 1 && notices.every((n) => n.kind === 'forgot') && <button className="u-chip" onClick={() => acceptNotice(notices)}>Add all {notices.length}</button>}
          </motion.section>
        )}
      </AnimatePresence>

      {drafts.map((d, i) => {
        const h = H(d.helperId)
        if (!h) return null
        return (
          <motion.article key={d.helperId} className="u-review-card" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 300, damping: 28 }}>
            <div className="u-review-head">
              <Avatar helper={h} size={42} />
              <div style={{ flex: 1, lineHeight: 1.2 }}>
                <div style={{ fontWeight: 500, fontSize: 17 }}>{h.name}</div>
                <div className="u-muted" style={{ fontSize: 13.5 }}>{jobLabel(h)} · hears {LANGS[h.lang].native}</div>
              </div>
              {d.confidence < 0.7 && <span className="u-pill off">Unsure</span>}
              <button className="u-icon-btn" style={{ width: 40, height: 40 }} aria-label={`Edit message to ${h.name}`} onClick={() => { haptic('tick'); setEditing(editing === d.helperId ? null : d.helperId); setEditText(d.en) }}><Pencil size={17} /></button>
              <button className="u-icon-btn" style={{ width: 40, height: 40 }} aria-label={`Remove ${h.name}`} onClick={() => { haptic('light'); setSkip((x) => [...x, d.helperId]); setDrafts((ds) => ds.filter((x) => x.helperId !== d.helperId)) }}><Trash2 size={17} /></button>
            </div>
            <div className="u-review-body">
              {editing === d.helperId ? (
                <form onSubmit={(e) => { e.preventDefault(); void saveEdit(d) }}>
                  <label className="u-field"><textarea rows={3} value={editText} onChange={(e) => setEditText(e.target.value)} autoFocus aria-label="Message" /></label>
                  <div className="u-row" style={{ marginTop: 10, gap: 8 }}>
                    <button className="u-btn primary" style={{ minHeight: 44, height: 'auto', padding: '6px 18px', lineHeight: 1.15 }}>Save & translate</button>
                    <button type="button" className="u-btn ghost" style={{ height: 44 }} onClick={() => setEditing(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div style={{ fontSize: 16, color: 'var(--text-2)' }}><Highlight text={d.en} /></div>
              )}
              <div className="u-native">
                {d.native ? (
                  <>
                    <PlayButton text={d.native} lang={h.lang} />
                    <p style={langStyle(h.lang)}>{d.native}</p>
                  </>
                ) : (
                  <p className="u-muted" style={{ fontSize: 14 }}>No translation offline for this sentence. Connect AI in Settings to translate anything - {h.name} hears it in English for now.</p>
                )}
              </div>
            </div>
          </motion.article>
        )
      })}

      {!drafts.length && !clarifications.length && !notices.length && (
        <div style={{ textAlign: 'center', padding: '20px 10px' }}>
          <p style={{ fontSize: 20, margin: 0 }}>I couldn’t tell who that was for.</p>
          <p className="u-muted">Mention a name or a job - “Sunita”, “milk”, “press”.</p>
        </div>
      )}

      <div className="u-sticky-actions wrap">
        <div role="status">
          {voiceState === 'speaking' && 'Reading it back…'}
          {voiceState === 'awaiting' && <>Say <b style={{ color: 'var(--text)' }}>“yes”</b>, <b style={{ color: 'var(--text)' }}>“seri”</b> or <b style={{ color: 'var(--text)' }}>“haan”</b></>}
          {voiceState === 'idle' && blocking && 'Answer the question first'}
        </div>
        <button className="u-btn ghost" style={{ height: 50, padding: '0 16px' }} onClick={() => { haptic('light'); onAgain() }} aria-label="Say it again"><Mic size={18} /></button>
        <button className="u-btn primary" disabled={blocking || !drafts.length} onClick={onSend}>
          <Send size={17} /> {drafts.length ? sendTo(drafts.length, appLang) : tl('send')}
        </button>
      </div>
    </Sheet>
  )
}
