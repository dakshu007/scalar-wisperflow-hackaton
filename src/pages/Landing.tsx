/** Unisay landing page: always light, few words, and pictures that show the product working. */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { Orb } from '../app/ui/Orb'
import { Handwritten } from '../app/onboarding/Welcome'
import { ICheck, IMic, IPhone, IPlay, IReceipt, ISpeaker } from '../app/ui/Icons'
import { APK, Arrow, base, GetApp, ICode, Phone, REPO, Reveal, useDesk, useFontIn } from './landing/bits'
import { Film, type FilmHandle } from './landing/Film'
import { TryIt } from './landing/TryIt'
import { HeroScene } from './landing/Hero'
import { ArtCheck, ArtHear, ArtSpeak, CountUp, LedgerCard, usePlay } from './landing/Scenes'
import './landing.css'

const FILM = `${base}demo/Unisay-Film.mp4`
const DECK = `${base}Unisay-Pitch-Deck.pdf`

/** The seven languages a helper can hear, in their own script. */
const TONGUES = [
  ['hi', 'हिन्दी', 'Hindi'],
  ['kn', 'ಕನ್ನಡ', 'Kannada'],
  ['bn', 'বাংলা', 'Bengali'],
  ['or', 'ଓଡ଼ିଆ', 'Odia'],
  ['ta', 'தமிழ்', 'Tamil'],
  ['te', 'తెలుగు', 'Telugu'],
  ['en', 'English', 'English'],
] as const

const FACTS = [
  [1, 'sentence for the whole home'],
  [7, 'helper languages'],
  [0, 'accounts or sign-ups'],
  [777, 'automated checks pass'],
] as const

const STEPS = [
  { title: 'Speak once', body: 'Your words, any language mix.' },
  { title: 'Check', body: 'One card per person. Nothing goes until you tap.' },
  { title: 'They hear it', body: 'On WhatsApp, in their language, read aloud.' },
]

const HER = [
  { shot: 'listen', title: 'Tap and listen', body: 'Okay, or reply by voice.', alt: 'The page a helper opens from WhatsApp, in Bengali: a big play button, the note, an Okay button and a mic' },
  { shot: 'slip', title: 'Her pay slip', body: 'Read aloud. She can say it is wrong.', alt: 'A pay slip in Bengali with English beside it, and a play button' },
  { shot: 'door', title: 'She speaks first', body: 'A mic and six picture buttons.', alt: 'Her door, in Bengali: a mic button and six picture buttons such as I need leave tomorrow' },
]

const COMPARE = [
  ['Starts with', 'A form', 'One sentence, your way'],
  ['The helper', 'A row in the books', 'Hears it in her language'],
  ['Her reply', 'Not in her language', 'Her voice, or one tap'],
] as const

const LIMITS = [
  'You press send on WhatsApp, one tap per helper.',
  'A helper needs WhatsApp on a smartphone.',
  'No pilot with real homes yet.',
  'Claude and natural voices need the internet.',
]

/** The landing page is always light, whatever the phone or the app is set to. The app's own setting is left alone. */
function useLight() {
  useLayoutEffect(() => {
    const root = document.documentElement
    const before = root.dataset.theme
    root.dataset.theme = 'light'
    return () => { if (before) root.dataset.theme = before; else delete root.dataset.theme }
  }, [])
}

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

function Facts() {
  const [box, state] = usePlay<HTMLUListElement>()
  return (
    <ul className="lp-facts" ref={box} aria-label="Unisay in four numbers">
      {FACTS.map(([n, what]) => (
        <li key={what}><b><CountUp to={n} go={state === 'in'} /></b><span>{what}</span></li>
      ))}
    </ul>
  )
}

function Steps() {
  const [box, state] = usePlay<HTMLOListElement>()
  const arts = [<ArtSpeak key="s" on={state === 'in'} />, <ArtCheck key="c" />, <ArtHear key="h" />]
  return (
    <ol className="lp-steps" ref={box} data-play={state}>
      {STEPS.map((s, i) => (
        <li key={s.title} style={{ '--i': i } as CSSProperties}>
          <div className="lp-step-art">{arts[i]}</div>
          <h3><span className="lp-step-n" aria-hidden>{i + 1}</span>{s.title}</h3>
          <p>{s.body}</p>
        </li>
      ))}
    </ol>
  )
}

function HerPhones() {
  const [box, state] = usePlay<HTMLUListElement>()
  return (
    <ul className="lp-her-grid" ref={box} data-play={state}>
      {HER.map((x, i) => (
        <li key={x.shot} style={{ '--i': i } as CSSProperties}>
          <div className="lp-her-float"><Phone shot={x.shot} alt={x.alt} /></div>
          <h3>{x.title}</h3>
          <p>{x.body}</p>
        </li>
      ))}
    </ul>
  )
}

export default function Landing() {
  useLight()
  const still = useReducedMotion()
  const film = useRef<FilmHandle>(null)
  const [scrolled, setScrolled] = useState(false)
  const desk = useDesk()
  const fontIn = useFontIn()

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <div className="u lp" data-theme="light" data-font={fontIn ? undefined : 'wait'}>
      <a className="lp-skip" href="#main">Skip to the content</a>

      <header className="lp-nav" data-scrolled={scrolled}>
        <div className="lp-nav-in">
          <a href="#top" className="lp-brand" aria-label="Unisay, back to the top"><Orb size={38} draw={false} /> Unisay</a>
          <nav className="lp-links" aria-label="On this page">
            <a href="#how">How it works</a>
            <a href="#film">Film</a>
            <a href="#try">Try it</a>
            <a href="#her">Her side</a>
          </nav>
          <Link className="lp-nav-stage" to="/stage">Live stage</Link>
          <GetApp className="u-btn primary lp-nav-cta" desk={desk} place="right">Get the app</GetApp>
        </div>
      </header>

      <main id="main">
        <section className="lp-hero" id="top" aria-labelledby="lp-title">
          <div className="lp-hero-in">
            <div className="lp-hero-copy">
              <p className="lp-pill">Finalist, Voice-First India hackathon</p>
              <h1 className="lp-h1" id="lp-title">Speak once.<br />Run the home.</h1>
              <p className="lp-lead">Say it in your own mix. Every helper hears it in theirs.</p>
              <Ctas desk={desk} />
              <ul className="lp-tongues" aria-label="Helpers hear it in Hindi, Kannada, Bengali, Odia, Tamil, Telugu or English">
                {TONGUES.map(([code, native, name], i) => (
                  <li key={code} lang={code} title={name} style={{ '--i': i } as CSSProperties}>{native}</li>
                ))}
              </ul>
            </div>
            <div className="lp-hero-art">
              <HeroScene />
            </div>
          </div>
          <Facts />
        </section>

        <section className="lp-backers" aria-labelledby="lp-backers-title">
          <p className="lp-backers-label" id="lp-backers-title">Built at the Voice-First India hackathon. Supported by</p>
          <ul className="lp-backers-row">
            <li><img src={`${base}logos/scaler.png`} alt="Scaler" width={887} height={120} loading="lazy" decoding="async" /></li>
            <li><img src={`${base}logos/wisprflow.png`} alt="Wispr Flow" width={738} height={120} loading="lazy" decoding="async" /></li>
            <li><img src={`${base}logos/emergent.png`} alt="Emergent" width={551} height={120} loading="lazy" decoding="async" /></li>
          </ul>
        </section>

        <section className="lp-section" id="how" aria-labelledby="lp-how-title">
          <Reveal className="lp-head center">
            <h2 className="lp-h2" id="lp-how-title">Three steps. No typing.</h2>
          </Reveal>
          <Steps />
        </section>

        <section className="lp-section" id="film" aria-labelledby="lp-film-title">
          <Reveal className="lp-head center">
            <h2 className="lp-h2" id="lp-film-title">See it in two minutes.</h2>
          </Reveal>
          <Reveal className="lp-frame">
            <Film ref={film} src={FILM} poster={`${base}demo/Unisay-Film-poster.jpg`} label="Play the film" />
          </Reveal>
        </section>

        <section className="lp-section wide" id="try" aria-labelledby="lp-try-title">
          <Reveal className="lp-head center">
            <h2 className="lp-h2" id="lp-try-title">Try it here.</h2>
            <p className="lp-sub">Pick a sentence. The real engine answers, offline.</p>
          </Reveal>
          <Reveal><TryIt /></Reveal>
        </section>

        <section className="lp-section" id="her" aria-labelledby="lp-her-title">
          <div className="lp-her">
            <Reveal className="lp-head center">
              <h2 className="lp-h2" id="lp-her-title">Built for her too.</h2>
              <p className="lp-sub">Nothing to install. Notes are read aloud.</p>
            </Reveal>
            <HerPhones />
          </div>
        </section>

        <section className="lp-section" id="month" aria-labelledby="lp-month-title">
          <div className="lp-month">
            <Reveal className="lp-head">
              <h2 className="lp-h2" id="lp-month-title">The month adds itself up.</h2>
              <p className="lp-sub">Leave, extras and advances become one bill.</p>
            </Reveal>
            <LedgerCard />
          </div>
        </section>

        <section className="lp-section" id="why" aria-labelledby="lp-why-title">
          <Reveal>
            <blockquote className="lp-quote">
              <Orb size={72} draw={false} />
              <p id="lp-why-title"><span>Wispr Flow removed typing.</span><br />Unisay removes the work after you speak.</p>
            </blockquote>
          </Reveal>
          <Reveal>
            <div className="lp-compare" role="table" aria-label="Tracker apps compared with Unisay">
              <div className="lp-compare-row head" role="row">
                <span role="columnheader"><span className="lp-vh">What</span></span>
                <span role="columnheader">Tracker apps</span>
                <span role="columnheader" className="us">Unisay</span>
              </div>
              {COMPARE.map(([what, them, us]) => (
                <div className="lp-compare-row" role="row" key={what}>
                  <span role="rowheader">{what}</span>
                  <span role="cell" className="them">{them}</span>
                  <span role="cell" className="us"><ICheck size={18} /> {us}</span>
                </div>
              ))}
            </div>
            <p className="lp-fine">Apps checked on their own sites, 10 Dec 2026: MyGate, StaffAround, MaidCircle, Pratyek.</p>
          </Reveal>
        </section>

        <section className="lp-band" id="judges" aria-labelledby="lp-judges-title">
          <div className="lp-band-in">
            <Reveal className="lp-head center">
              <h2 className="lp-h2" id="lp-judges-title">Everything, one tap away.</h2>
            </Reveal>
            <Reveal>
              <ul className="lp-tiles">
                <li><Link className="lp-tile main" to="/stage"><span className="lp-tile-ic"><ISpeaker size={22} /></span><b>Live stage</b><small>One voice, four helper phones</small><Arrow size={18} /></Link></li>
                <li><a className="lp-tile" href={APK}><span className="lp-tile-ic"><IPhone size={22} /></span><b>Android app</b><small>Free APK, no account</small><Arrow size={18} /></a></li>
                <li><Link className="lp-tile" to="/app"><span className="lp-tile-ic"><IMic size={22} /></span><b>Web app</b><small>Chrome or Edge, no install</small><Arrow size={18} /></Link></li>
                <li><a className="lp-tile" href={DECK}><span className="lp-tile-ic"><IReceipt size={22} /></span><b>Pitch deck</b><small>PDF</small><Arrow size={18} /></a></li>
                <li><button type="button" className="lp-tile" onClick={() => film.current?.play()}><span className="lp-tile-ic"><IPlay size={22} /></span><b>The film</b><small>Two minutes</small><Arrow size={18} /></button></li>
                <li><a className="lp-tile" href={REPO}><span className="lp-tile-ic"><ICode size={22} /></span><b>Source code</b><small>Public on GitHub</small><Arrow size={18} /></a></li>
              </ul>
            </Reveal>
            <Reveal className="lp-band-cols">
              <div>
                <h3>Proven</h3>
                <ul className="lp-ticks">
                  <li><ICheck size={18} /> 777 automated checks pass</li>
                  <li><ICheck size={18} /> Everyday sentences work offline</li>
                  <li><ICheck size={18} /> Starts with no key, no account</li>
                </ul>
              </div>
              <div>
                <h3>Honest limits</h3>
                <ul className="lp-ticks plain">
                  {LIMITS.map((l) => <li key={l}>{l}</li>)}
                </ul>
              </div>
              <div>
                <h3>Why it matters</h3>
                <p className="lp-band-stat"><b>2.95 crore</b> domestic workers registered on e-Shram (Ministry of Labour, 2026).</p>
              </div>
            </Reveal>
          </div>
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
        <span>Speak once. Run the home.</span>
        <nav aria-label="More">
          <Link to="/stage">Live stage</Link>
          <a href={DECK}>Pitch deck</a>
          <a href={`${base}demo/Unisay-Demo.mp4`}>Round 2 demo</a>
          <a href={REPO}>GitHub</a>
        </nav>
      </footer>
    </div>
  )
}
