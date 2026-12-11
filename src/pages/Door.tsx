/**
 * "Her door": the page a helper opens from the link she keeps on WhatsApp, to tell the
 * home something first. One mic, six picture buttons. Each choice is read aloud in her
 * language before she sends it, so she never has to read.
 */
import { useEffect, useMemo, useState } from 'react'
import { IMic, IPause as Pause, IPlay as Play, IWhatsApp } from '../app/ui/Icons'
import { Orb } from '../app/ui/Orb'
import { usePlayer } from '../app/ui/kit'
import { LANGS, UI, langStyle } from '../lib/i18n'
import { DOOR_SAYS, DOOR_UI, decodeDoor, doorMessage } from '../lib/door'
import { waUrl } from '../lib/whatsapp'
import { stopPlayback } from '../lib/voice'
import { useDictation } from './useDictation'

export default function DoorPage() {
  const [hash, setHash] = useState(() => location.hash)
  const door = useMemo(() => decodeDoor(hash), [hash])
  const [picked, setPicked] = useState('')
  const back = usePlayer()
  const { works, hearing, words, setWords, toggle: hear } = useDictation(door ? LANGS[door.l].bcp : 'en-IN')

  useEffect(() => {
    const on = () => setHash(location.hash)
    window.addEventListener('hashchange', on)
    return () => { window.removeEventListener('hashchange', on); stopPlayback() }
  }, [])
  useEffect(() => { document.title = door?.f ? `Unisay - tell ${door.f}` : 'Unisay' }, [door])
  // Speaking replaces a picture choice, and the other way round.
  useEffect(() => { if (words) setPicked('') }, [words])

  if (!door) {
    return (
      <main className="u-listen">
        <div className="u-listen-brand"><Orb size={34} /> Unisay</div>
        <h1>This link could not be opened.</h1>
        <p className="u-muted">It looks incomplete. Ask for it to be sent again.</p>
      </main>
    )
  }

  const ui = UI[door.l]
  const say = picked ? DOOR_SAYS.find((s) => s.key === picked)?.text[door.l] ?? '' : words
  const send = picked ? doorMessage(picked, door.l) : words
  return (
    <main className="u-listen u-door" lang={door.l}>
      <div className="u-listen-brand"><Orb size={34} /> Unisay</div>
      <p className="u-listen-from" style={langStyle(door.l)}>{DOOR_UI[door.l].title}{door.f ? ` · ${door.f}` : ''}</p>

      {works ? (
        <button type="button" className={`u-door-mic${hearing ? ' hearing' : ''}`} onClick={hear} aria-pressed={hearing} style={langStyle(door.l)}>
          <IMic size={30} /> {hearing ? ui.listening : ui.reply}
        </button>
      ) : (
        <a className="u-door-mic" href={waUrl(door.r ?? null, '')} target="_blank" rel="noreferrer" style={langStyle(door.l)}>
          <IMic size={30} /> {ui.reply}
        </a>
      )}

      <div className="u-door-grid">
        {DOOR_SAYS.map((s) => (
          <button key={s.key} type="button" className={picked === s.key ? 'on' : ''} aria-pressed={picked === s.key} style={langStyle(door.l)} disabled={hearing}
            onClick={() => { setWords(''); setPicked(s.key); void back.toggle(s.text[door.l], door.l) }}>
            <span className="pic" aria-hidden>{s.emoji}</span>
            <span>{s.text[door.l]}</span>
          </button>
        ))}
      </div>

      {say && (
        <div className="u-listen-reply">
          <div className="u-listen-said">
            <p style={langStyle(door.l)}>{say}</p>
            <div className="row">
              <button type="button" className="again" aria-label={back.playing ? 'Stop' : ui.listen} onClick={() => void back.toggle(say, door.l)}>
                {back.playing ? <Pause size={22} fill="currentColor" strokeWidth={0} /> : <Play size={22} fill="currentColor" strokeWidth={0} style={{ marginLeft: 2 }} />}
              </button>
              <a className="go" href={waUrl(door.r ?? null, send)} target="_blank" rel="noreferrer" style={langStyle(door.l)}>
                <IWhatsApp size={24} /> {ui.tapStop}
              </a>
            </div>
          </div>
        </div>
      )}

      <p className="u-listen-foot">Speak once. Run the home.</p>
    </main>
  )
}
