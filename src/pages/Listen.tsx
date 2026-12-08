/**
 * The page a helper opens from WhatsApp: one big play button that reads the note
 * aloud in their language. The note is carried inside the link (after the #),
 * so it works with no account, no app and no server.
 */
import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { ICheck, IMic, IPause as Pause, IPlay as Play } from '../app/ui/Icons'
import { Orb } from '../app/ui/Orb'
import { Wave, usePlayer } from '../app/ui/kit'
import { UI, langStyle } from '../lib/i18n'
import { decodeNote, waUrl } from '../lib/whatsapp'
import { stopPlayback } from '../lib/voice'

export default function Listen() {
  const [hash, setHash] = useState(() => location.hash)
  const note = useMemo(() => decodeNote(hash), [hash])
  const { playing, toggle } = usePlayer()
  const [played, setPlayed] = useState(false)

  useEffect(() => {
    const on = () => setHash(location.hash)
    window.addEventListener('hashchange', on)
    return () => { window.removeEventListener('hashchange', on); stopPlayback() }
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
        onClick={() => { setPlayed(true); void toggle(note.t, note.l) }}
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
          <a href={waUrl(note.r, '')} target="_blank" rel="noreferrer" style={langStyle(note.l)}>
            <IMic size={24} /> {ui.reply}
          </a>
        </div>
      )}

      <p className="u-listen-foot">Speak once. Run the home.</p>
    </main>
  )
}
