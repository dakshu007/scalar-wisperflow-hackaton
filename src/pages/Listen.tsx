/**
 * The page a helper opens from WhatsApp: one big play button that reads the note
 * aloud in their language. The note is carried inside the link (after the #),
 * so it works with no account, no app and no server.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ICheck, IMic, IPause as Pause, IPlay as Play, ISpeaker, IWhatsApp } from '../app/ui/Icons'
import { Orb } from '../app/ui/Orb'
import { Wave, usePlayer } from '../app/ui/kit'
import { LANGS, UI, langStyle } from '../lib/i18n'
import { decodeNote, waUrl } from '../lib/whatsapp'
import { stopPlayback } from '../lib/voice'
import { voiceState } from '../lib/speech'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any
const dictation = (): (new () => SR) | undefined => {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
  return w.SpeechRecognition || w.webkitSpeechRecognition
}

export default function Listen() {
  const [hash, setHash] = useState(() => location.hash)
  const note = useMemo(() => decodeNote(hash), [hash])
  const { playing, toggle } = usePlayer()
  const [played, setPlayed] = useState(false)
  // Her spoken answer, as words: it reaches the employer as text they can read (and Unisay can translate).
  const [words, setWords] = useState('')
  const [hearing, setHearing] = useState(false)
  const [noDictation, setNoDictation] = useState(false)
  const [silent, setSilent] = useState(false)
  const rec = useRef<SR | null>(null)
  const back = usePlayer()

  useEffect(() => {
    const on = () => setHash(location.hash)
    window.addEventListener('hashchange', on)
    return () => { window.removeEventListener('hashchange', on); stopPlayback(); try { rec.current?.abort() } catch { /* not listening */ } }
  }, [])
  useEffect(() => { document.title = note?.n ? `Unisay - a note for ${note.n}` : 'Unisay' }, [note])

  if (!note) {
    return (
      <main className="u-listen">
        <div className="u-listen-brand"><Orb size={34} /> Unisay</div>
        <h1>This note could not be opened.</h1>
        <p className="u-muted">The link looks incomplete. Ask for the message to be sent again.</p>
      </main>
    )
  }

  const ui = UI[note.l]
  const Recognition = dictation()
  const hear = () => {
    if (rec.current) { try { rec.current.stop() } catch { /* already stopped */ } return }
    if (!Recognition) return
    stopPlayback()
    const r = new Recognition()
    let alive = false
    // Some browsers have the recogniser but it never starts: after a while the button goes back to a WhatsApp voice note.
    const watchdog = window.setTimeout(() => {
      if (alive || rec.current !== r) return
      try { r.abort() } catch { /* never started */ }
      rec.current = null
      setHearing(false)
      setNoDictation(true)
    }, 10_000)
    const over = () => { window.clearTimeout(watchdog); if (rec.current === r) { rec.current = null; setHearing(false) } }
    r.lang = LANGS[note.l].bcp
    r.interimResults = true
    r.continuous = false
    r.onstart = r.onaudiostart = () => { alive = true }
    r.onresult = (e: SR) => {
      alive = true
      let t = ''
      for (let i = 0; i < e.results.length; i++) t += `${e.results[i][0].transcript} `
      setWords(t.trim().slice(0, 600))
    }
    // No microphone, or the phone cannot hear this language: the button goes back to a WhatsApp voice note.
    r.onerror = (e: SR) => { alive = true; if (e.error !== 'no-speech' && e.error !== 'aborted') setNoDictation(true) }
    r.onend = over
    try {
      rec.current = r
      r.start()
      setWords('')
      setHearing(true)
    } catch {
      over()
      setNoDictation(true)
    }
  }
  const speakReply = Boolean(Recognition) && !noDictation
  const amount = note.k === 'bill' ? note.t.match(/₹([\d,]+)/g)?.pop() : undefined
  return (
    <main className="u-listen" lang={note.l}>
      <div className="u-listen-brand"><Orb size={34} /> Unisay</div>
      <p className="u-listen-from" style={langStyle(note.l)}>{ui.from}{note.f ? ` · ${note.f}` : ''}</p>

      <motion.button
        className={`u-listen-play${playing ? ' playing' : ''}${played ? '' : ' invite'}`}
        aria-label={playing ? 'Stop' : ui.listen}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        onClick={() => { setPlayed(true); setSilent(voiceState(note.l) === 'none'); void toggle(note.t, note.l) }}
      >
        <span className="ring" />
        {playing ? <Pause size={64} fill="currentColor" strokeWidth={0} /> : <Play size={64} fill="currentColor" strokeWidth={0} style={{ marginLeft: 8 }} />}
      </motion.button>
      <p className="u-listen-cta" style={langStyle(note.l)}>{ui.listen}</p>

      <motion.article className="u-listen-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        {amount ? <div className="amount">{amount}</div> : <Wave seed={note.t.length % 97} n={34} playing={playing} />}
        <p style={langStyle(note.l)}>{note.t}</p>
      </motion.article>

      {note.r && (
        <div className="u-listen-reply">
          {/* Both answers go back on WhatsApp, the app the helper already has open. */}
          <a className="ok" href={waUrl(note.r, `👍 ${ui.ok}`)} target="_blank" rel="noreferrer" style={langStyle(note.l)}>
            <ICheck size={24} strokeWidth={2.6} /> {ui.ok}
          </a>
          {speakReply ? (
            <button type="button" className={hearing ? 'hearing' : ''} onClick={hear} style={langStyle(note.l)} aria-pressed={hearing}>
              <IMic size={24} /> {hearing ? ui.listening : ui.reply}
            </button>
          ) : (
            <a href={waUrl(note.r, '')} target="_blank" rel="noreferrer" style={langStyle(note.l)}>
              <IMic size={24} /> {ui.reply}
            </a>
          )}
          {words && (
            <div className="u-listen-said">
              <p style={langStyle(note.l)}>{words}</p>
              <div className="row">
                <button type="button" className="again" aria-label={back.playing ? 'Stop' : ui.listen} onClick={() => void back.toggle(words, note.l)}>
                  {back.playing ? <Pause size={22} fill="currentColor" strokeWidth={0} /> : <Play size={22} fill="currentColor" strokeWidth={0} style={{ marginLeft: 2 }} />}
                </button>
                <a className="go" href={waUrl(note.r, words)} target="_blank" rel="noreferrer" style={langStyle(note.l)}>
                  <IWhatsApp size={24} /> {ui.tapStop}
                </a>
              </div>
            </div>
          )}
          {/* This phone has no voice that can read the note: one tap asks the sender for a voice message. */}
          {silent && (
            <a className="wide" aria-label="Ask for a voice message" href={waUrl(note.r, '🔇 My phone could not read the note aloud. Please send it as a voice message.')} target="_blank" rel="noreferrer">
              <ISpeaker size={24} /> <IWhatsApp size={24} />
            </a>
          )}
        </div>
      )}

      <p className="u-listen-foot">Speak once. Run the home.</p>
    </main>
  )
}
