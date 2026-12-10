/** Unisay landing page - built from the app's own design system. */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTheme } from '../app/shell/Shell'
import { Orb } from '../app/ui/Orb'
import { ArtConnect, ArtHome, ArtLedger, ArtPeople, ArtPhone } from '../app/ui/Art'
import { Handwritten } from '../app/onboarding/Welcome'
import { ICheck, IChevron, IKey, ILedger, IMic, IPeople, IPhone, ISpark, ITalk } from '../app/ui/Icons'
import './landing.css'

const APK = 'https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk'
const REPO = 'https://github.com/dakshu007/scalar-wisperflow-hackaton'
const base = import.meta.env.BASE_URL

function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    const o = new MutationObserver(() => setDark(document.documentElement.dataset.theme === 'dark'))
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => o.disconnect()
  }, [])
  return dark
}

function Phone({ shot, alt, tilt = 0 }: { shot: string; alt: string; tilt?: number }) {
  const dark = useDark()
  return (
    <motion.figure className="lp-phone" style={{ rotate: tilt }} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ type: 'spring', stiffness: 120, damping: 20 }}>
      <img src={`${base}landing/shots/${dark ? 'dark' : 'light'}-${shot}.webp`} alt={alt} loading="lazy" width={260} height={563} />
    </motion.figure>
  )
}

const STEPS = [
  { art: ArtHome, title: 'Speak once', body: 'Tap Talk and say it the way you talk at home - Tamil, Hindi, English, or all three in one sentence.' },
  { art: ArtPhone, title: 'Everyone hears it in theirs', body: 'Unisay writes each person a short note in their own language and reads it aloud. Nothing to read, no app for them.' },
  { art: ArtPeople, title: 'You check before it goes', body: 'One card per person, read back to you. Say “yes”, “seri” or “haan”. Names are confirmed and money is never guessed.' },
  { art: ArtLedger, title: 'The month adds itself up', body: 'Leave, extra milk, paused papers and advances become one fair bill that both sides hear - with UPI to pay.' },
]

const FEATURES = [
  { icon: ITalk, title: 'Any language mix', body: 'English, Tanglish, Hinglish, Kannada-English, Tamil or Hindi in. Hindi, Kannada, Bengali, Odia, Tamil, Telugu or English out.' },
  { icon: IPhone, title: 'A phone for helpers', body: 'Each note reaches their own WhatsApp with one big play button. They answer with one tap or by voice.' },
  { icon: ISpark, title: 'Summarise insights', body: 'Month total, already paid, still to give and who’s waiting on you - in plain words.' },
  { icon: ILedger, title: 'Ledger both sides trust', body: 'Every entry shows who said it. Bills are read aloud in each person’s language.' },
  { icon: IPeople, title: 'Easy mode', body: 'Bigger text and one big “Tap and speak” button, for parents and grandparents.' },
  { icon: IKey, title: 'AI ready out of the box', body: 'The Android app comes with Claude and ElevenLabs voices built in. Nothing to paste, nothing to set up. Everyday sentences still work offline.' },
  { icon: ISpark, title: 'Notices what you forgot', body: 'Away for the weekend but named only four of five helpers? Guests coming and the cook not told? Unisay asks, and one tap adds it. Every review shows what the bills change by.' },
  { icon: ITalk, title: 'Ask your home', body: '“How much do I owe Sunita?” “Who is on leave this week?” Answered out loud from your own records, and never sent to anyone.' },
  { icon: IKey, title: 'Private by choice', body: 'One switch keeps everything on the phone: no AI, no online voices. Back up your whole household as one line of text, no account needed.' },
]

const FAQ = [
  ['Does my helper need the app?', 'No. One tap per person opens their WhatsApp chat with the note ready: the words in their language, a tap-to-listen link, and from the Android app the voice itself. You press send. Nothing to install on their side.'],
  ['What if it mishears me?', 'You always see one card per person and hear it read back before anything goes. Unsure names are confirmed (“Did you mean Ramesh?”), numbers and days are highlighted, money is never guessed, and every send has a 10-second undo.'],
  ['Which languages work?', 'You can speak English, Tamil, Hindi or Kannada-English - or mix them. Helpers hear Hindi, Kannada, Bengali, Odia, Tamil, Telugu or English, in their own script and read aloud.'],
  ['Do I need an AI key?', 'No. The Android app already has Claude for understanding and ElevenLabs for natural voices built in, so it never asks for a key. Without internet, everyday sentences are still understood on the phone.'],
  ['Is it fair to the helper?', 'A new helper first gets a short introduction in their own language: what Unisay is, how to reply by voice, and that saying no is fine. Each ledger entry shows who said it, both sides hear the same bill, and helpers can reply by voice to question anything.'],
  ['Does it work on iPhone?', 'Yes, in the browser: open the web app and add it to your home screen, it opens like an app. Android has the full app with WhatsApp voice notes.'],
]

export default function Landing() {
  useTheme()
  const [open, setOpen] = useState(0)
  return (
    <div className="u lp">
      <header className="lp-nav">
        <a href="#top" className="lp-brand"><Orb size={40} /> Unisay</a>
        <nav className="lp-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="u-btn primary lp-nav-cta" href={APK}>Get the app</a>
      </header>

      <main id="top">
        <section className="lp-hero">
          <motion.div className="lp-hero-orb" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
            <Orb size={220} mode="speaking" />
          </motion.div>
          <p className="u-eyebrow">Voice notes for the people who run your home</p>
          <h1 className="lp-h1">Speak once.<br />Run the home.</h1>
          <p className="lp-lead">Say it the way you talk at home. Your cook, house help, milkman and press-wala each hear it in <em>their</em> language - and the month’s bills add themselves up.</p>
          <div className="lp-ctas">
            <a className="u-btn primary" href={APK}><IPhone size={20} /> Download for Android</a>
            <Link className="u-btn ghost" to="/app"><IMic size={20} /> Try it in your browser</Link>
          </div>
          <p className="lp-note">Free · Android 7+ · no account · AI built in, no keys to paste</p>
        </section>

        <section className="lp-phones" aria-label="Unisay screens">
          <Phone shot="chat" alt="A household conversation in Unisay" tilt={-4} />
          <Phone shot="talk" alt="Talk panel listening" />
          <Phone shot="home" alt="Month at a glance with insights" tilt={4} />
        </section>

        <section className="lp-video" id="demo">
          <p className="u-eyebrow" style={{ textAlign: 'center' }}>Watch the 2-minute demo</p>
          <video controls preload="none" poster={`${base}demo/poster.jpg`} src={`${base}demo/Unisay-Demo.mp4`} />
          <p className="u-eyebrow" style={{ textAlign: 'center', marginTop: 28 }}>New this week · 40 seconds, no sound</p>
          <video controls muted playsInline preload="none" poster={`${base}demo/whats-new.jpg`} src={`${base}demo/whats-new.mp4`} />
          <p className="lp-note" style={{ textAlign: 'center' }}>Also on <a href="https://youtu.be/7w3tCbQ9ejs" style={{ color: 'var(--accent-text)' }}>YouTube</a></p>
        </section>

        <section className="lp-say">
          <div className="lp-say-col">
            <p className="u-eyebrow">One sentence</p>
            <h2 className="lp-h2">From Tanglish to four languages, in one breath.</h2>
            <p className="lp-lead" style={{ textAlign: 'left', margin: 0 }}>Today a trip out of town means four calls, three WhatsApps nobody can read, and a milk packet going sour at the door. With Unisay you say it once.</p>
          </div>
          <div className="lp-say-demo">
            <div className="u-speaker right"><b>You</b><span>7:42 pm</span></div>
            <p className="u-bubble you">Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave.</p>
            <div className="u-speaker"><span className="u-speaker-orb"><Orb size={26} draw={false} /></span><b>Unisay</b><span>7:42 pm</span></div>
            <div className="u-bubble ai">
              <p>Sent to Ramesh, Manoj and Sunita - in हिन्दी, తెలుగు and বাংলা.</p>
              {[
                ['R', '#CFF5DC', 'Ramesh', 'रमेश, शुक्रवार से रविवार तक दूध मत देना।'],
                ['M', '#C9E4FF', 'Manoj', 'మనోజ్, శుక్రవారం నుండి ఆదివారం వరకు పేపర్ వద్దు.'],
                ['S', '#F0D7FF', 'Sunita', 'সুনিতা, শুক্রবার থেকে শনিবার পর্যন্ত আপনার ছুটি।'],
              ].map(([i, c, n, t]) => (
                <div className="u-recipient" key={n}>
                  <span className="u-av" style={{ width: 36, height: 36, background: c, fontSize: 15 }}>{i}</span>
                  <div className="txt"><b>{n}</b><span>{t}</span></div>
                  <span className="u-play soft" style={{ width: 34, height: 34 }}><svg width="14" height="14" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg></span>
                </div>
              ))}
              <p className="u-heard"><ICheck size={15} /> Ledger updated · 10-second undo</p>
            </div>
          </div>
        </section>

        <section id="how" className="lp-section">
          <p className="u-eyebrow" style={{ textAlign: 'center' }}>How it works</p>
          <h2 className="lp-h2" style={{ textAlign: 'center' }}>Four steps. No typing.</h2>
          <div className="lp-steps">
            {STEPS.map((s, i) => (
              <motion.article key={s.title} className="lp-step" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: i * 0.08 }}>
                <div className="lp-step-art"><s.art style={{ width: '90%', height: 'auto' }} /></div>
                <span className="lp-step-n">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="lp-split">
          <div className="lp-split-shots">
            <Phone shot="helper" alt="A helper’s screen in Bengali" tilt={-3} />
            <Phone shot="ledger" alt="Ledger with the monthly bill" tilt={3} />
          </div>
          <div>
            <p className="u-eyebrow">Built for the helper too</p>
            <h2 className="lp-h2">Every household app treats her as data. This one gives her a voice.</h2>
            <ul className="lp-ticks">
              {['Hears every note in her own language', 'Replies by voice - “gas khatam”, “500 advance”', 'Hears the same monthly bill you see', 'A record she can show for a loan or rent'].map((t) => (
                <li key={t}><ICheck size={18} /> {t}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" className="lp-section">
          <p className="u-eyebrow" style={{ textAlign: 'center' }}>Everything in one calm app</p>
          <h2 className="lp-h2" style={{ textAlign: 'center' }}>Made for real homes.</h2>
          <div className="lp-features">
            {FEATURES.map((f) => (
              <article key={f.title} className="lp-feature">
                <span className="lp-feature-ic"><f.icon size={24} /></span>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lp-stats">
          {[
            ['4.75M+', 'domestic workers in India, official survey (NSSO 2004-05) - unofficial estimates run to tens of millions'],
            ['0', 'words a helper has to read or type'],
            ['1', 'sentence to reach the whole household'],
          ].map(([n, t]) => (
            <div key={n}><b>{n}</b><span>{t}</span></div>
          ))}
        </section>

        <section className="lp-ai">
          <div className="lp-ai-art"><ArtConnect style={{ width: '100%', height: 'auto' }} /></div>
          <div>
            <p className="u-eyebrow">AI built in - and offline too</p>
            <h2 className="lp-h2">Smart from the first tap.</h2>
            <p className="lp-lead" style={{ textAlign: 'left', margin: 0 }}>The Android app ships with Claude to understand any sentence and ElevenLabs to read every note aloud in a clear, natural voice. You never paste a key. Offline, the on-phone parser and verified templates still handle everyday English, Tanglish and Hinglish.</p>
          </div>
        </section>

        <section id="faq" className="lp-section lp-faq">
          <h2 className="lp-h2" style={{ textAlign: 'center' }}>Good questions</h2>
          <div className="u-list" style={{ marginTop: 24 }}>
            {FAQ.map(([q, a], i) => (
              <div key={q}>
                <button className="u-item" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                  <span style={{ flex: 1, fontWeight: 500 }}>{q}</span>
                  <IChevron size={20} style={{ transform: open === i ? 'rotate(90deg)' : undefined, transition: 'transform .2s' }} />
                </button>
                {open === i && <p className="lp-faq-a">{a}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="lp-final">
          <Orb size={120} mode="speaking" />
          <Handwritten text="Say it once." size={78} />
          <p className="lp-lead">Everyone at home understands.</p>
          <div className="lp-ctas">
            <a className="u-btn primary" href={APK}><IPhone size={20} /> Download for Android</a>
            <Link className="u-btn ghost" to="/app">Open in browser</Link>
          </div>
        </section>
      </main>

      <footer className="lp-foot">
        <span className="lp-brand" style={{ fontSize: 18 }}><Orb size={30} draw={false} /> Unisay</span>
        <span>Speak once. Run the home. · Made for the Voice-First India hackathon</span>
        <span style={{ display: 'flex', gap: 18 }}><a href={`${base}Unisay-Pitch-Deck.pdf`}>Pitch deck (PDF)</a><a href={REPO}>Source on GitHub</a></span>
      </footer>
    </div>
  )
}
