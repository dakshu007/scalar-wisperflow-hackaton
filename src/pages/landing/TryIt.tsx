/**
 * "Try it here": pick a sentence or type one, and see what Unisay does with it.
 * The real offline engine runs on a sample home kept in memory (see engine.ts).
 * A note is read aloud only when its play button is tapped, with the device's own voice.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import type { Helper, Lang } from '../../lib/types'
import { LANGS, langStyle } from '../../lib/i18n'
import { jobLabel } from '../../lib/jobs'
import { rupees, type Notice } from '../../lib/notice'
import { speak, stopSpeaking, voiceState } from '../../lib/speech'
import { Avatar } from '../../app/ui/kit'
import { IAsk, ICheck, IMic, IPlay, IReceipt, ISend, ISpark, IStop } from '../../app/ui/Icons'
import { accept, sampleHome, understand, type Outcome } from './engine'
import { APK, Arrow } from './bits'

const EXAMPLES = [
  {
    id: 'tanglish',
    label: 'Tamil + English',
    text: 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.',
    means: 'We are away Friday to Sunday, so no milk, no paper. Two days paid leave for Sunita. Raju, iron only the school uniform.',
  },
  {
    id: 'hinglish',
    label: 'Hindi + English',
    text: 'Kal guests aa rahe hain, Sunita didi 6 roti extra banana. Ramesh bhaiya kal 1 packet extra doodh dena.',
    means: 'Guests are coming tomorrow. Sunita, make 6 extra rotis. Ramesh, bring 1 extra packet of milk tomorrow.',
  },
  {
    id: 'kanglish',
    label: 'Kannada + English',
    text: 'Naale haalu beda, paper beda. Sunita ge eradu dina raje.',
    means: 'No milk and no paper tomorrow. Two days leave for Sunita.',
  },
  { id: 'english', label: 'English', text: 'Give Sunita 500 advance and tell the milkman no milk tomorrow.', means: '' },
  { id: 'question', label: 'A question', text: 'How much do I owe Sunita this month?', means: '' },
] as const

/** Long enough for a whole household in one breath; the count shows near the end. */
const MAX = 600

const hears = (h: Helper) => `${jobLabel(h)} · hears ${LANGS[h.lang].name}`
/** The same words the app puts on the button: "Add paid leave", "Tell Sunita". */
const offerLabel = (n: Notice) => (n.kind === 'forgot' ? `Add ${n.offer}` : n.offer.charAt(0).toUpperCase() + n.offer.slice(1))

function safe(text: string, home: ReturnType<typeof sampleHome>): Outcome {
  try {
    return understand(text, home)
  } catch (e) {
    console.warn(e)
    return { kind: 'none', said: text.trim(), ms: 0 }
  }
}

/** One play button at a time; the device voice reads the words, and only after a tap. */
function useReader() {
  const [playing, setPlaying] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const timer = useRef(0)
  const stop = () => {
    window.clearTimeout(timer.current)
    stopSpeaking()
    setPlaying(null)
  }
  const read = (id: string, text: string, lang: Lang) => {
    if (playing === id) return stop()
    stop()
    const state = voiceState(lang)
    const name = LANGS[lang].name
    if (state === 'none') {
      setNote(`This browser has no voice that can read ${name}. The Android app reads every note aloud with a natural voice.`)
      return
    }
    setNote(state === 'hindi' ? `This device has no ${name} voice, so its Hindi voice is reading the same words. The app does the same on a phone like this.` : '')
    setPlaying(id)
    speak(text, lang, { onEnd: () => setPlaying((p) => (p === id ? null : p)) })
    // Some browsers never say that the voice has finished: the button must not stay on "stop".
    timer.current = window.setTimeout(() => setPlaying((p) => (p === id ? null : p)), Math.min(30000, 4000 + text.length * 110))
  }
  useEffect(() => () => { window.clearTimeout(timer.current); stopSpeaking() }, [])
  // Escape stops the voice, as it stops most things.
  useEffect(() => {
    if (!playing) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { window.clearTimeout(timer.current); stopSpeaking(); setPlaying(null) } }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [playing])
  return { playing, read, stop, note, clearNote: () => setNote('') }
}

function SayButton({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className={`lp-say${on ? ' on' : ''}`} aria-label={on ? 'Stop' : label} aria-pressed={on} onClick={onClick}>
      {on ? <IStop size={20} /> : <IPlay size={22} />}
    </button>
  )
}

function Receipt({ o }: { o: Extract<Outcome, { kind: 'notes' }> }) {
  const i = o.impact
  if (!i.people) return null
  return (
    <p className="lp-receipt" aria-label="What this one sentence changes">
      <span><b>1</b> sentence</span>
      <span><b>{i.people}</b> {i.people === 1 ? 'person' : 'people'}</span>
      <span><b>{i.languages}</b> {i.languages === 1 ? 'language' : 'languages'}</span>
      {i.saved > 0 && <span className="good"><b>{rupees(i.saved)}</b> off the bills</span>}
      {i.added > 0 && <span><b>{rupees(i.added)}</b> more for extras</span>}
      {i.advance > 0 && <span><b>{rupees(i.advance)}</b> advance recorded</span>}
    </p>
  )
}

export function TryIt() {
  const home = useMemo(sampleHome, [])
  const still = useReducedMotion()
  const [text, setText] = useState<string>(EXAMPLES[0].text)
  const [picked, setPicked] = useState<string | null>(EXAMPLES[0].id)
  const [out, setOut] = useState<Outcome>(() => safe(EXAMPLES[0].text, home))
  const [run, setRun] = useState(0)
  const result = useRef<HTMLDivElement>(null)
  const reader = useReader()

  const go = (said: string, id: string | null) => {
    if (!said.trim()) return
    reader.stop()
    reader.clearNote()
    setPicked(id)
    setOut(safe(said, home))
    setRun((r) => r + 1)
    // On a phone the answer sits under the box: bring it into view.
    requestAnimationFrame(() => {
      const el = result.current
      if (!el) return
      const top = el.getBoundingClientRect().top
      if (top > window.innerHeight * 0.6 || top < 0) el.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
    })
  }

  const example = EXAMPLES.find((e) => e.id === picked)
  const rise = (i: number) => (still ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.05 + i * 0.07, duration: 0.4, ease: [0.2, 0.7, 0.2, 1] as const } })

  return (
    <div className="lp-try">
      <div className="lp-try-in">
        <form
          className="lp-try-box"
          onSubmit={(e) => { e.preventDefault(); go(text, EXAMPLES.find((x) => x.text === text.trim())?.id ?? null) }}
        >
          <p className="lp-try-label" id="lp-home-label">The sample home</p>
          <ul className="lp-home" aria-labelledby="lp-home-label">
            {home.helpers.map((h) => (
              <li key={h.id}>
                <Avatar helper={h} size={38} />
                <span><b>{h.name}</b><small>{jobLabel(h)} · {LANGS[h.lang].name}</small></span>
              </li>
            ))}
          </ul>

          <p className="lp-try-label" id="lp-ex-label">Pick a sentence</p>
          <div className="lp-examples" role="group" aria-labelledby="lp-ex-label">
            {EXAMPLES.map((e) => (
              <button key={e.id} type="button" className={`u-chip${picked === e.id ? ' on' : ''}`} aria-pressed={picked === e.id} onClick={() => { setText(e.text); go(e.text, e.id) }}>
                {e.label}
              </button>
            ))}
          </div>

          <label className="lp-try-label" htmlFor="lp-say-box">Or type your own</label>
          <div className="lp-try-input">
            <textarea
              id="lp-say-box"
              value={text}
              rows={3}
              maxLength={MAX}
              aria-describedby="lp-say-fine"
              placeholder="Lakshmi, no need to come tomorrow"
              onChange={(e) => { setText(e.target.value); setPicked(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit() } }}
            />
            {text.length >= MAX - 100 && <p className="lp-try-count" role="status">{text.length} / {MAX}</p>}
            <button type="submit" className="u-btn accent" disabled={!text.trim()}><ISend size={20} /> Show what happens</button>
          </div>
          <p className="lp-try-fine" id="lp-say-fine">This page uses the offline reader only: no key, no network, nothing saved or sent. In the Android app, Claude reads every sentence when the phone is online.</p>
        </form>

        <div className="lp-try-out" ref={result} aria-live="polite">
          <div className="lp-try-said">
            <p className="lp-who right"><b>You</b> said once</p>
            <p className="lp-bubble">{out.said}</p>
            {example?.means && <p className="lp-means">In English: {example.means}</p>}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={run} className="lp-try-result" {...(still ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } })}>
              {out.kind === 'notes' && (
                <>
                  <p className="lp-who"><span className="lp-who-dot" /><b>Unisay</b> {out.cards.length > 1 ? `wrote ${out.cards.length} notes, each in its own language` : out.cards.length ? `wrote 1 note${out.cards[0].draft.native ? `, in ${LANGS[out.cards[0].helper.lang].name}` : ''}` : out.asks.length ? 'has a question first' : 'noticed something'}</p>
                  <Receipt o={out} />
                  {out.asks.map((a, i) => (
                    <motion.p key={a.id} className="lp-askcard" {...rise(i)}>
                      <b>Unisay would ask:</b> {a.text} <span>In the app you answer with one tap before anything goes.</span>
                    </motion.p>
                  ))}
                  <div className="lp-cards">
                    {out.cards.map(({ helper: h, draft: d, added }, i) => (
                      <motion.article key={h.id} className="lp-card" {...rise(i)}>
                        <header>
                          <Avatar helper={h} size={44} />
                          <div className="who"><b>{h.name}</b><span>{hears(h)}{added ? ' · added by you' : ''}</span></div>
                          <SayButton
                            on={reader.playing === h.id}
                            label={`Play ${h.name}'s note in ${LANGS[d.native ? h.lang : 'en'].name}`}
                            onClick={() => reader.read(h.id, d.native || d.en, d.native ? h.lang : 'en')}
                          />
                        </header>
                        {d.native
                          ? <p className="native" lang={h.lang} style={langStyle(h.lang)}>{d.native}</p>
                          : <p className="native plain">{d.en}</p>}
                        {d.native
                          ? <p className="en">{d.en}</p>
                          : <p className="en">A free note like this has no checked wording. With a key, or the free translation service, the app writes it in {LANGS[h.lang].name} before you approve it.</p>}
                      </motion.article>
                    ))}
                  </div>
                  {out.notices.length > 0 && (
                    <motion.section className="lp-noticed" aria-label="Unisay noticed" {...rise(out.cards.length)}>
                      <p className="lp-noticed-head"><ISpark size={16} /> Unisay noticed</p>
                      {out.notices.map(({ notice: n, helper: h }) => (
                        <div key={n.id} className="lp-noticed-row">
                          <Avatar helper={h} size={34} />
                          <p>{n.text}</p>
                          {n.action
                            ? <button type="button" className="u-btn primary" onClick={() => { setOut(accept(out, n.id, home)) }} aria-label={`${offerLabel(n)} for ${h.name}`}>{offerLabel(n)}</button>
                            : <span className="lp-noticed-offer">One tap in the app: {n.offer}</span>}
                        </div>
                      ))}
                    </motion.section>
                  )}
                  {out.remindAt && <p className="lp-try-fine">In the app your phone also rings at {out.remindAt}, so you send it at the right time.</p>}
                </>
              )}

              {out.kind === 'answer' && (
                <>
                  <p className="lp-who"><span className="lp-who-dot" /><b>Unisay</b> answers from the home's records</p>
                  <motion.div className="lp-answer" {...rise(0)}>
                    <p>{out.text}</p>
                    <SayButton on={reader.playing === 'answer'} label="Play the answer" onClick={() => reader.read('answer', out.text, 'en')} />
                  </motion.div>
                  <p className="lp-try-fine"><ICheck size={15} /> A question is answered to you. It is never sent to a helper as a note.</p>
                </>
              )}

              {out.kind === 'people' && (
                <>
                  <p className="lp-who"><span className="lp-who-dot" /><b>Unisay</b> hears a new person, not an instruction</p>
                  <div className="lp-cards">
                    {out.people.map((p, i) => (
                      <motion.article key={p.name + i} className="lp-card" {...rise(i)}>
                        <header>
                          <span className="lp-newav" aria-hidden>{p.name[0]?.toUpperCase()}</span>
                          <div className="who">
                            <b>{p.name}</b>
                            <span>{jobLabel(p)} · {p.lang ? `hears ${LANGS[p.lang].name}` : 'language: the app asks'}{p.paySaid ? ` · ${p.pay.kind === 'monthly' ? `${rupees(p.pay.amount)} a month` : p.pay.kind === 'perUnit' ? `${rupees(p.pay.unitPrice)} each` : `${rupees(p.pay.rate)} a piece`}` : ''}</span>
                          </div>
                        </header>
                        <p className="en">In the app this opens "Add people" with the details filled in. People are added by voice too.</p>
                      </motion.article>
                    ))}
                  </div>
                </>
              )}

              {out.kind === 'fact' && (
                <>
                  <p className="lp-who"><span className="lp-who-dot" /><b>Unisay</b> would remember this about your home</p>
                  <motion.div className="lp-answer" {...rise(0)}><p>{out.text}</p></motion.div>
                  <p className="lp-try-fine"><ICheck size={15} /> A fact is kept on the phone. Nobody is messaged.</p>
                </>
              )}

              {out.kind === 'reminder' && (
                <>
                  <p className="lp-who"><span className="lp-who-dot" /><b>Unisay</b> hears a reminder for you</p>
                  <motion.div className="lp-answer" {...rise(0)}><p>{out.text}</p></motion.div>
                  <p className="lp-try-fine">Timed reminders ring in the Android app. Nobody is messaged.</p>
                </>
              )}

              {out.kind === 'none' && (
                <motion.div className="lp-none" {...rise(0)}>
                  <p><b>The offline reader could not tell who this is for.</b></p>
                  <p>It knows this sample home: Sunita the cook, Ramesh the milkman, Raju the press-wala, Lakshmi the house help and Manoj for the newspaper. Name one of them, say "no milk tomorrow", or tap one of the examples.</p>
                  <p>In the app, Claude reads the sentences the offline reader cannot.</p>
                </motion.div>
              )}

              {reader.note && <p className="lp-voice-note" role="status">{reader.note}</p>}
              {out.kind !== 'none' && (
                <p className="lp-try-meta">Understood on this page in {out.ms} ms · offline · nothing sent</p>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="lp-try-next">
            <p>This is a sample home. In the app you add your own people by voice, check each note, and send with one tap per helper on WhatsApp.</p>
            <div>
              <Link className="u-btn primary" to="/app"><IMic size={19} /> Speak it in the web app</Link>
              <a className="lp-textlink" href={APK}>Get the Android app <Arrow /></a>
            </div>
          </div>
        </div>
      </div>

      <ul className="lp-three" aria-label="Three things Unisay does after it has read the sentence">
        <li>
          <span className="lp-ic"><ISpark size={20} /></span>
          <p><b>It notices who you forgot</b>Away for the weekend but named four of five helpers? Unisay asks, and one tap adds the note.</p>
        </li>
        <li>
          <span className="lp-ic"><IReceipt size={20} /></span>
          <p><b>It shows the money receipt</b>Before you send: how many people, how many languages, and how many rupees come off the month's bills.</p>
        </li>
        <li>
          <span className="lp-ic"><IAsk size={20} /></span>
          <p><b>A question is answered, not sent</b>"How much do I owe Sunita?" is answered from your own records, out loud. Nobody gets it as a note.</p>
        </li>
      </ul>
    </div>
  )
}
