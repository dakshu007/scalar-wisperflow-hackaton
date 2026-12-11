/** Talk together: one phone between two people, each speaking their own language. */
import { useEffect, useRef, useState } from 'react'
import type { Helper, Lang } from '../../lib/types'
import { LANGS, langStyle } from '../../lib/i18n'
import { useStore, uid } from '../../lib/store'
import { useVoice } from '../../lib/speech'
import { play, stopPlayback } from '../../lib/voice'
import { agreement, interpret, type TalkLine } from '../../lib/talk'
import { haptic } from '../../lib/native'
import { useFlow } from '../flow/Flow'
import { useFitHint } from '../ui/fitHint'
import { IMic } from '../ui/Icons'
import { useToast } from '../ui/kit'

export function TalkPanel({ helper, onDone }: { helper: Helper; onDone: () => void }) {
  const recog = useStore((s) => s.settings.recogLang)
  const mine: Lang = recog === 'ta-IN' ? 'ta' : recog === 'hi-IN' ? 'hi' : 'en'
  const you = useVoice({ lang: recog })
  const her = useVoice({ lang: LANGS[helper.lang].bcp })
  const [lines, setLines] = useState<TalkLine[]>([])
  const [busy, setBusy] = useState<'you' | 'her' | null>(null)
  const [typed, setTyped] = useState('')
  const typeBox = useFitHint<HTMLInputElement>('Or type what you want to say')
  const [closing, setClosing] = useState(false)
  const flow = useFlow()
  const toast = useToast()
  const end = useRef<HTMLDivElement>(null)
  const alive = useRef(true)

  // Set on every mount: in development React mounts twice, and a ref left false would silence the panel for good.
  useEffect(() => { alive.current = true; return () => { alive.current = false; you.cancel(); her.cancel(); stopPlayback() } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [lines.length, busy])

  const add = async (by: 'you' | 'her', said: string) => {
    const text = said.trim()
    if (!text) return
    const from = by === 'you' ? mine : helper.lang
    const to = by === 'you' ? helper.lang : mine === 'en' ? 'en' : mine
    setBusy(by)
    const heard = await interpret(text, from, to)
    if (!alive.current) return
    setBusy(null)
    setLines((ls) => [...ls, { id: uid(), by, said: text, lang: from, heard: heard ?? text, heardLang: heard ? to : from, ...(heard ? {} : { plain: true }) }])
    if (heard) void play(heard, to)
    else toast('No translation right now (no internet, or "Keep everything on this phone" is on). The words are kept as said.')
  }

  const speak = async (by: 'you' | 'her') => {
    const v = by === 'you' ? you : her
    const other = by === 'you' ? her : you
    if (v.listening) { v.stop(); return }
    if (other.listening || busy) return
    stopPlayback()
    haptic('medium')
    const r = await v.start()
    if (!alive.current) return
    if (r.error === 'mic-denied' || r.error === 'not-allowed') { toast('Unisay needs the microphone. Allow it in settings, or type below.'); return }
    if (r.error === 'no-recognition') { toast('This phone cannot listen here. Type below instead.'); return }
    if (r.error === 'strong-failed') { toast('The stronger listener did not answer. Tap again: this time the phone listens by itself.'); return }
    if (!r.transcript.trim()) { toast('I could not hear that. Try once more, a little closer.'); return }
    await add(by, r.transcript)
  }

  const keep = async () => {
    if (closing || !lines.length) return
    setClosing(true)
    const text = await agreement(lines, helper)
    if (!alive.current) return
    setClosing(false)
    if (!text) { toast('Nothing to keep yet. Say what you agreed, like "paid leave on Friday".'); return }
    haptic('success')
    onDone()
    setTimeout(() => void flow.understand(text), 280)
  }

  const live = you.listening ? you.interim : her.listening ? her.interim : ''
  return (
    <div className="u-together">
      <p className="u-muted" style={{ margin: '0 4px 12px', fontSize: 14.5 }}>Keep the phone between you. Tap your side and speak. Unisay says it aloud in the other language.</p>

      <div className="u-talk-lines" aria-live="polite">
        {!lines.length && !busy && !live && <p className="u-talk-empty">Nothing said yet.</p>}
        {lines.map((l) => (
          <div key={l.id} className={`u-talk-line ${l.by}`}>
            <small>{l.by === 'you' ? 'You' : helper.name}</small>
            <p style={langStyle(l.lang)}>{l.said}</p>
            {!l.plain && <p className="heard" style={langStyle(l.heardLang)} onClick={() => void play(l.heard, l.heardLang)}>{l.heard}</p>}
          </div>
        ))}
        {live && <div className={`u-talk-line ${you.listening ? 'you' : 'her'} live`}><p>{live}</p></div>}
        {busy && <div className={`u-talk-line ${busy} live`}><p>...</p></div>}
        <div ref={end} />
      </div>

      <div className="u-talk-sides">
        <button className={`u-talk-side you${you.listening ? ' on' : ''}`} onClick={() => void speak('you')} disabled={her.listening || Boolean(busy)}>
          <IMic size={24} />
          <b>{you.listening ? 'Tap when done' : 'You speak'}</b>
          <small>{LANGS[mine].name}{mine === 'en' ? ' mix' : ''}</small>
        </button>
        <button className={`u-talk-side her${her.listening ? ' on' : ''}`} onClick={() => void speak('her')} disabled={you.listening || Boolean(busy)}>
          <IMic size={24} />
          <b>{her.listening ? 'Tap when done' : `${helper.name} speaks`}</b>
          <small style={langStyle(helper.lang)}>{LANGS[helper.lang].native}</small>
        </button>
      </div>

      <form className="u-talk-type" onSubmit={(e) => { e.preventDefault(); if (busy) return; const t = typed; setTyped(''); void add('you', t) }}>
        <input ref={typeBox} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or type what you want to say" aria-label="Type what you want to say" />
        <button className="u-chip" disabled={!typed.trim() || Boolean(busy)}>Say</button>
      </form>

      <button className="u-btn primary block" style={{ marginTop: 14 }} disabled={!lines.length || closing} onClick={() => void keep()}>{closing ? 'Reading what you agreed...' : 'Keep what we agreed'}</button>
      <small className="u-hint" style={{ textAlign: 'center' }}>It becomes a normal note for {helper.name}: you check it, then send it.</small>
    </div>
  )
}
