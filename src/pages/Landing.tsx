/** Unisay landing page - built from the app's own design system, with the real engine running in it. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { useTheme } from '../app/shell/Shell'
import { Orb } from '../app/ui/Orb'
import { ArtHome, ArtLedger, ArtPeople, ArtPhone } from '../app/ui/Art'
import { Handwritten } from '../app/onboarding/Welcome'
import { Avatar } from '../app/ui/kit'
import { ICheck, IChevron, IKey, IMic, IPeople, IPhone, IPlay, IReceipt, ISpark, ISpeaker, ITalk, IWhatsApp } from '../app/ui/Icons'
import { LANGS, langStyle } from '../lib/i18n'
import { APK, Arrow, base, GetApp, Head, ICode, ILock, Phone, REPO, Reveal, useDesk, useFontIn, YOUTUBE } from './landing/bits'
import { Film, type FilmHandle } from './landing/Film'
import { TryIt } from './landing/TryIt'
import { sampleHome, understand, type Card } from './landing/engine'
import './landing.css'

const FILM = `${base}demo/Unisay-Film.mp4`
const DECK = `${base}Unisay-Pitch-Deck.pdf`

const PROOF = [
  ['7', 'helper languages', 'Hindi, Kannada, Bengali, Odia, Tamil, Telugu, English'],
  ['1', 'sentence', 'for the whole household, in your own mix'],
  ['0', 'accounts', 'no sign-up, no backend of our own, starts with no key'],
  ['358', 'automated checks', 'on the engine that reads your sentence'],
] as const

const COMPARE = [
  ['It starts with', 'A form or a typed message: attendance, salary.', 'One sentence, said the way you talk at home.'],
  ['The helper', 'Is recorded: days, pay, a pay slip.', 'Hears it in her own language, read aloud.'],
  ['Her answer', 'None we found lets her hear or reply in her own language.', 'By voice or one tap, and you read it in English.'],
  ['The books', 'They are the product, kept by the employer.', 'A by-product of the talk. Both sides hear the same bill.'],
] as const

const STEPS = [
  { art: ArtHome, title: 'Speak once', body: 'Tap Talk and say it the way you talk at home: Tamil, Hindi, English, Kannada-English, or all of them in one sentence.' },
  { art: ArtPeople, title: 'Check before it goes', body: 'One card per person, read back to you. Unsure names are asked, money is never guessed, and every send has a 10-second undo.' },
  { art: ArtPhone, title: 'Everyone hears it in theirs', body: 'One tap per helper opens their WhatsApp chat with the note ready in their language and a tap-to-listen link. You press send.' },
  { art: ArtLedger, title: 'The month adds itself up', body: 'Leave, extra milk, paused papers and advances become one bill that both sides hear, each in their own language.' },
]

const HER = [
  {
    shot: 'listen', title: 'She hears it, and answers',
    alt: 'The page a helper opens from WhatsApp, in Bengali: one big play button, the note, a green Okay button and a mic to reply',
    body: 'The note lands on her own WhatsApp. One big play button reads it in her language. She taps Okay, or the mic to reply in her own voice. Nothing to install, nothing to read.',
  },
  {
    shot: 'slip', title: 'She keeps a pay slip she can hear',
    alt: 'A pay slip in Bengali with English beside it: days worked 30, paid leave 1, to be paid 6,000 rupees, and a play button',
    body: 'Days worked, leave, advance and the total, in her language. She taps "It is correct" or "Something is wrong". It is a record both sides agree on, not a bank document.',
  },
  {
    shot: 'door', title: 'She can speak first',
    alt: 'Her door, in Bengali: a mic button and six picture buttons such as I am not well today and I need leave tomorrow',
    body: 'A link she keeps, with a mic and six picture buttons: "I will come late today", "I need leave tomorrow". It reaches you in her words with the English beside them.',
  },
]

const FEATURES = [
  { icon: ITalk, title: 'Any language mix', body: 'Speak English, Tamil, Hindi, Kannada-English or a mix. Helpers hear Hindi, Kannada, Bengali, Odia, Tamil, Telugu or English.' },
  { icon: IPeople, title: 'Add people by voice', body: '"Sunita is my cook, she speaks Bengali, salary 6000." Any job works, from gardener to watchman, each with its own emoji.' },
  { icon: IWhatsApp, title: 'Delivered on WhatsApp', body: 'One tap per helper opens the chat with the note ready, and the Android app can attach the voice itself. You press send.' },
  { icon: IKey, title: 'AI built in, offline too', body: 'The Android app ships with Claude and natural ElevenLabs voices, nothing to paste. Those two need the internet; everyday sentences are understood on the phone without it.' },
  { icon: ILock, title: 'Private by choice', body: 'One switch keeps everything on the phone. No account. Back up the whole household as one line of text.' },
  { icon: IPhone, title: 'Easy mode', body: 'Bigger text and one big "Tap and speak" button, for parents and grandparents.' },
]
const MORE = ['Talk together, with Unisay in between', 'Festival sense', 'One word a day in her language', 'Timed reminders', 'Photo to notes', '"Remember that ..."', 'Shopping list to the shop']

const FAQ = [
  ['Does my helper need the app?', 'No. One tap per person opens their WhatsApp chat with the note ready: the words in their language, a tap-to-listen link, and from the Android app the voice itself. You press send. Nothing to install on their side.'],
  ['What if it mishears me?', 'You always see one card per person and hear it read back before anything goes. Unsure names are confirmed ("Did you mean Ramesh?"), numbers and days are highlighted, money is never guessed, and every send has a 10-second undo.'],
  ['Which languages work?', 'You can speak English, Tamil, Hindi or Kannada-English, or mix them. Helpers hear Hindi, Kannada, Bengali, Odia, Tamil, Telugu or English, in their own script and read aloud.'],
  ['Do I need an AI key?', 'No. The Android app already has Claude for understanding and ElevenLabs for natural voices built in. Those two run on their own servers and need the internet; without it, everyday sentences are still understood on the phone. Unisay has no account and no backend of its own, and this website runs with no key at all. With no key, a note that has no checked wording is translated by a free online service, unless you switch on "Keep everything on this phone".'],
  ['Is it fair to the helper?', 'You can send a new helper a short introduction first, in their own language: what Unisay is, how to reply by voice, and that saying no is fine. Each ledger entry shows who said it, both sides hear the same bill, and a helper can question anything by voice.'],
  ['Does it work on an iPhone?', 'The web app is an ordinary web page, so it should open in Safari on an iPhone, but we have not tested it there yet. The tested path is Chrome or Edge on Android or on a laptop. The full app, with WhatsApp voice notes, is for Android.'],
  ['What is not there yet?', 'Sending is one tap per helper, not automatic: that needs the WhatsApp Business API. A helper needs a smartphone with WhatsApp; a phone-call version comes next. There has been no pilot with real homes yet. The plan is one apartment community first, then city by city across India.'],
]

/** Two of the notes the engine itself writes for the demo sentence, in two scripts, for the first screen. */
function useHeard(): Card[] {
  return useMemo(() => {
    try {
      const away = understand('Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.', sampleHome())
      if (away.kind !== 'notes') return []
      return (['hi', 'bn'] as const).flatMap((lang) => away.cards.filter((c) => c.helper.lang === lang && c.draft.native).slice(0, 1))
    } catch {
      return []
    }
  }, [])
}

/** The two main buttons. On a laptop the web app comes first and the Android app is a code to scan. */
function Ctas({ desk, place }: { desk: boolean; place?: 'down' | 'up' }) {
  return (
    <div className="lp-ctas">
      {desk ? (
        <>
          <Link className="u-btn primary" to="/app"><IMic size={20} /> Try it in your browser</Link>
          <GetApp className="u-btn ghost" desk place={place}><IPhone size={20} /> Get the Android app</GetApp>
        </>
      ) : (
        <>
          <a className="u-btn primary" href={APK}><IPhone size={20} /> Download for Android</a>
          <Link className="u-btn ghost" to="/app"><IMic size={20} /> Try it in your browser</Link>
        </>
      )}
    </div>
  )
}

export default function Landing() {
  useTheme()
  const still = useReducedMotion()
  const film = useRef<FilmHandle>(null)
  const [scrolled, setScrolled] = useState(false)
  const [playing, setPlaying] = useState(false)
  const heard = useHeard()
  const desk = useDesk()
  const fontIn = useFontIn()

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <div className="u lp" data-font={fontIn ? undefined : 'wait'}>
      <a className="lp-skip" href="#main">Skip to the content</a>

      <header className="lp-nav" data-scrolled={scrolled}>
        <div className="lp-nav-in">
          <a href="#top" className="lp-brand" aria-label="Unisay, back to the top"><Orb size={38} draw={false} /> Unisay</a>
          <nav className="lp-links" aria-label="On this page">
            <a href="#try">Try it</a>
            <a href="#why">Why it is different</a>
            <a href="#how">How it works</a>
            <a href="#judges">For the judges</a>
          </nav>
          <Link className="lp-nav-stage" to="/stage">Live stage</Link>
          <GetApp className="u-btn primary lp-nav-cta" desk={desk} place="right">Get the app</GetApp>
        </div>
      </header>

      <main id="main">
        <section className="lp-hero" id="top" aria-labelledby="lp-title">
          <div className="lp-hero-in">
            <div className="lp-hero-copy">
              <p className="lp-pill"><ISpark size={15} /> Finalist · Voice-First India hackathon by Scaler and Wispr Flow</p>
              <h1 className="lp-h1" id="lp-title">Speak once.<br />Run the home.</h1>
              <p className="lp-lead">Say it once, the way you talk at home. Your cook, house help, milkman and press-wala each hear it in <em>their own</em> language, answer in their own voice, and the month's bills add themselves up.</p>
              <Ctas desk={desk} />
              <button type="button" className="lp-textlink lp-film-jump" onClick={() => film.current?.play()}><IPlay size={16} /> Watch the film</button>
              <p className="lp-note">Free · Android 7+ · no account · everyday sentences work offline</p>
            </div>

            <div className="lp-hero-film" id="film" data-playing={playing}>
              <div className="lp-frame-wrap">
                <div className="lp-frame">
                  <Film ref={film} src={FILM} poster={`${base}demo/Unisay-Film-poster.jpg`} label="Play the film" eager onPlay={() => setPlaying(true)} />
                </div>
                {heard.length > 0 && (
                  <ul className="lp-heard" aria-label="One sentence, and what two of the helpers hear">
                    {heard.map(({ helper: h, draft: d }) => (
                      <li key={h.id}>
                        <Avatar helper={h} size={36} />
                        <span>
                          <small>{h.name} hears it in {LANGS[h.lang].name}</small>
                          <b lang={h.lang} style={langStyle(h.lang)}>{d.native}</b>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <p className="lp-film-line">
                <button type="button" className="lp-textlink" onClick={() => film.current?.play()}><IPlay size={16} /> Watch the film</button>
              </p>
            </div>
          </div>

          <ul className="lp-proof" aria-label="Unisay in four numbers">
            {PROOF.map(([n, what, more]) => (
              <li key={what}><b>{n}</b><span><strong>{what}</strong>{more}</span></li>
            ))}
          </ul>
        </section>

        <section className="lp-section wide" id="try" aria-labelledby="lp-try-title">
          <Head
            center
            id="lp-try-title"
            eyebrow="Try it here"
            title={<>Say one sentence.<br />See what each person hears.</>}
            sub="This is the real offline engine from the app, running in your browser on a sample home. Pick a sentence or type your own."
          />
          <Reveal><TryIt /></Reveal>
        </section>

        <section className="lp-section" id="why" aria-labelledby="lp-why-title">
          <Head
            split
            id="lp-why-title"
            eyebrow="Why it is different"
            title={<>Tracker apps keep the books.<br />Unisay is the conversation.</>}
            sub="Household tracker apps keep the employer's records: attendance, salary, a pay slip. Unisay starts one step earlier, with what you actually say, and ends one step later, with what she says back."
          />
          <Reveal>
            <blockquote className="lp-quote">
              <p>Wispr Flow removed typing.<br /><em>Unisay removes the work after you speak.</em></p>
            </blockquote>
          </Reveal>
          <Reveal>
            <div className="lp-compare" role="table" aria-label="Household tracker apps compared with Unisay">
              <div className="lp-compare-row head" role="row">
                <span role="columnheader" className="lp-vh">What</span>
                <span role="columnheader">Household tracker apps</span>
                <span role="columnheader" className="us"><Orb size={26} draw={false} /> Unisay</span>
              </div>
              {COMPARE.map(([what, them, us]) => (
                <div className="lp-compare-row" role="row" key={what}>
                  <span role="rowheader">{what}</span>
                  <span role="cell"><i className="lp-compare-tag">Tracker apps</i>{them}</span>
                  <span role="cell" className="us"><i className="lp-compare-tag">Unisay</i><ICheck size={18} /> {us}</span>
                </div>
              ))}
            </div>
            <p className="lp-fine">Compared on their own websites on 10 December 2026: MyGate Daily Help, StaffAround, MaidCircle and Pratyek. They do attendance, salary and pay slips well, and a pay slip on WhatsApp is not new. What we did not find is the helper hearing a note, or answering it, in her own language.</p>
          </Reveal>
        </section>

        <section className="lp-section" id="how" aria-labelledby="lp-how-title">
          <Head center id="lp-how-title" eyebrow="How it works" title="Four steps. No typing." />
          <ol className="lp-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <Reveal className="lp-step" delay={i * 0.07}>
                  <div className="lp-step-art"><s.art style={{ width: '88%', height: 'auto' }} /></div>
                  <span className="lp-step-n" aria-hidden>{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section className="lp-section" id="her" aria-labelledby="lp-her-title">
          <Reveal className="lp-her">
            <div className="lp-her-head">
              <p className="lp-eyebrow">The helper's side</p>
              <h2 className="lp-h2" id="lp-her-title">Built for her too.</h2>
              <p className="lp-sub">She is not a row in a ledger. She is the other half of the conversation. These are the real pages she opens, shown here in Bengali.</p>
            </div>
            <ul className="lp-her-grid">
              {HER.map((x) => (
                <li key={x.shot}>
                  <Phone shot={x.shot} alt={x.alt} />
                  <h3>{x.title}</h3>
                  <p>{x.body}</p>
                </li>
              ))}
            </ul>
            <p className="lp-her-note">
              <span className="lp-ic"><IMic size={20} /></span>
              <span>Her reply comes back on WhatsApp. Share or paste it into Unisay and you read it in English, with one-tap actions like "approve ₹500 advance".</span>
            </p>
          </Reveal>
        </section>

        <section className="lp-section" id="features" aria-labelledby="lp-feat-title">
          <Head center id="lp-feat-title" eyebrow="Everything in one calm app" title="Made for real homes." />
          <div className="lp-features">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} className="lp-feature" delay={(i % 3) * 0.06}>
                <span className="lp-ic"><f.icon size={22} /></span>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </Reveal>
            ))}
          </div>
          <ul className="lp-more" aria-label="Also in the app">
            {MORE.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </section>

        <section className="lp-band" id="judges" aria-labelledby="lp-judges-title">
          <div className="lp-band-in">
            <Reveal className="lp-head">
              <p className="lp-eyebrow">For the judges</p>
              <h2 className="lp-h2" id="lp-judges-title">Everything, one tap away.</h2>
              <p className="lp-sub">Built for the Voice-First India hackathon. Open any of it now, on a laptop or a phone.</p>
            </Reveal>
            <Reveal>
              <ul className="lp-tiles">
                <li><Link className="lp-tile main" to="/stage"><span className="lp-tile-ic"><ISpeaker size={22} /></span><b>Live stage</b><small>One voice, four helper phones, on one screen</small><Arrow size={18} /></Link></li>
                <li><a className="lp-tile" href={APK}><span className="lp-tile-ic"><IPhone size={22} /></span><b>Android app</b><small>The APK, rebuilt on every change</small><Arrow size={18} /></a></li>
                <li><Link className="lp-tile" to="/app"><span className="lp-tile-ic"><IMic size={22} /></span><b>Web app</b><small>Runs in Chrome or Edge, no install</small><Arrow size={18} /></Link></li>
                <li><a className="lp-tile" href={DECK}><span className="lp-tile-ic"><IReceipt size={22} /></span><b>Pitch deck</b><small>PDF, about 3 MB</small><Arrow size={18} /></a></li>
                <li><button type="button" className="lp-tile" onClick={() => film.current?.play()}><span className="lp-tile-ic"><IPlay size={22} /></span><b>The film</b><small>The whole idea, start to finish</small><Arrow size={18} /></button></li>
                <li><a className="lp-tile" href={REPO}><span className="lp-tile-ic"><ICode size={22} /></span><b>Source on GitHub</b><small>Public, with one-command Docker run</small><Arrow size={18} /></a></li>
              </ul>
              <p className="lp-band-more">
                <span>Earlier clips:</span>
                <a href={`${base}demo/Unisay-Demo.mp4`}>the prototype-round demo (2 minutes, narrated)</a>
                <a href={YOUTUBE}>the same on YouTube</a>
                <a href={`${base}demo/whats-new.mp4`}>the live stage (32 seconds, no sound)</a>
              </p>
            </Reveal>
            <Reveal className="lp-band-cols">
              <div>
                <h3>What is proven</h3>
                <ul className="lp-ticks">
                  <li><ICheck size={18} /> 765 automated checks pass on the engine that reads your sentence, 280 of them unrehearsed sentences</li>
                  <li><ICheck size={18} /> Everyday sentences are understood offline, on the phone</li>
                  <li><ICheck size={18} /> No account and no backend of our own: it starts with no key</li>
                  <li><ICheck size={18} /> 7 helper languages, each written in its own script</li>
                </ul>
              </div>
              <div>
                <h3>Honest limits</h3>
                <ul className="lp-ticks plain">
                  <li>Sending is one tap per helper. You press send on WhatsApp.</li>
                  <li>A helper needs a smartphone with WhatsApp.</li>
                  <li>No pilot with real homes yet. First: one apartment community.</li>
                  <li>Her replies come into Unisay when you share them in.</li>
                  <li>AI understanding and natural voices use Claude and ElevenLabs, and need the internet.</li>
                </ul>
              </div>
              <div>
                <h3>Why it matters</h3>
                <p className="lp-band-stat"><b>2.95 crore</b> people registered as domestic and household workers in India (e-Shram, Ministry of Labour, 2026). Unisay is for every home where the family and the helper do not share a language.</p>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="lp-section narrow" id="faq" aria-labelledby="lp-faq-title">
          <Head center id="lp-faq-title" eyebrow="Before you ask" title="Good questions." />
          <Reveal className="lp-faq">
            {FAQ.map(([q, a], i) => (
              <details key={q} open={i === 0}>
                <summary><span>{q}</span><IChevron size={20} /></summary>
                <p>{a}</p>
              </details>
            ))}
          </Reveal>
        </section>

        <section className="lp-final" aria-label="Get Unisay">
          <Reveal className="lp-final-in">
            <Orb size={110} mode={still ? 'idle' : 'speaking'} />
            <Handwritten text="Say it once." size={78} />
            <p className="lp-lead">Everyone at home understands.</p>
            <Ctas desk={desk} place="up" />
          </Reveal>
        </section>
      </main>

      <footer className="lp-foot">
        <span className="lp-brand small"><Orb size={30} draw={false} /> Unisay</span>
        <span>Speak once. Run the home. · Made for the Voice-First India hackathon</span>
        <nav aria-label="More">
          <Link to="/stage">Live stage</Link>
          <a href={DECK}>Pitch deck (PDF)</a>
          <a href={YOUTUBE}>YouTube</a>
          <a href={REPO}>Source on GitHub</a>
        </nav>
      </footer>
    </div>
  )
}
