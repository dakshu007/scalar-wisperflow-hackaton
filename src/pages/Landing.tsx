import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AudioLines, BookOpen, CalendarCheck, Check, ChevronDown, House, Languages, ListChecks, MessageCircle, Mic, Download, Pause, Play, Smartphone, Volume2 } from 'lucide-react'
import { parseOffline } from '../lib/parser'
import { SEED_HELPERS } from '../lib/seed'
import { LANGS } from '../lib/i18n'
import './landing.css'

const base = import.meta.env.BASE_URL
const androidApkUrl = 'https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/v1.1/GharBolo-1.1.apk'
const examples = [
  { title: 'Morning delivery', note: 'Ramesh, bring 1 extra packet of milk tomorrow.' },
  { title: 'A day off', note: 'Sunita, take paid leave tomorrow.' },
  { title: 'Laundry count', note: 'Raju, 5 clothes for ironing today.' },
]
const workspaces = [
  { icon: Mic, title: 'Chat & Talk', body: 'Plan a week of meals with Claude or talk it through with your ElevenLabs agent.', to: '/app' },
  { icon: ListChecks, title: 'Tasks & Studio', body: 'Tick off errands, then turn a rough idea into a shopping list or a message for a helper.', to: '/app/studio' },
  { icon: BookOpen, title: 'Monthly hisaab', body: 'Review paid leave, delivery changes and advances against each helper’s pay rules.', to: '/app/hisaab' },
]
const faq = [
  ['Can I try it without an API key?', 'Yes. Open Household, choose a built-in example, review its recipients and send it. Helper inboxes and Hisaab update in the same browser.'],
  ['Which languages can helpers use?', 'The app has message templates for English, Hindi, Tamil, Telugu, Bengali and Odia. Available playback voices depend on the device.'],
  ['How do I connect Claude and ElevenLabs?', 'On Android, open your profile, then AI connections. Enter your Claude API key or your ElevenLabs key and agent ID. Test & save verifies each connection before storing its credentials on your phone.'],
  ['Where do my household notes go?', 'This prototype keeps household records on the current device. Browser tabs on the same origin share the local household. Delivering messages across different phones requires a shared backend.'],
]
function Brand() {
  return <span className="lp-brand"><span className="lp-mark"><House size={21} strokeWidth={2.1}/></span>GharBolo</span>
}
function VoiceSample() {
  const ref = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)
  return <div className="lp-sample">
    <audio ref={ref} src={base + 'landing/morning-note.mp3'} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}/>
    <button type="button" aria-label={playing ? 'Pause sample voice note' : 'Play sample voice note'} onClick={() => {
      if (playing) ref.current?.pause()
      else { setError(false); void ref.current?.play().catch(() => setError(true)) }
    }}>{playing ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}</button>
    <div><span>Morning delivery</span><strong>{error ? 'Transcript below' : 'A note for Ramesh'}</strong></div>
    <div className={'lp-wave' + (playing ? ' playing' : '')} aria-hidden="true">{Array.from({length:27}, (_, i) => <i key={i} style={{height: (5 + Math.abs(Math.sin(i * 1.36) * Math.cos(i * .25)) * 24) + 'px', animationDelay: (i * .038) + 's'}}/>)}</div>
  </div>
}
export default function Landing() {
  const [selected, setSelected] = useState(0)
  const example = examples[selected]
  const draft = useMemo(() => parseOffline(example.note, SEED_HELPERS).drafts[0], [example])
  const helper = SEED_HELPERS.find(person => person.id === draft?.helperId)
  return <div className="lp">
    <a href="#main-content" className="lp-skip">Skip to content</a>
    <header className="lp-nav lp-frame"><a href="#main-content" aria-label="GharBolo home"><Brand/></a>
      <nav aria-label="Website"><a href="#how">How it works</a><a href="#workspace">Inside the app</a><a href="#questions">FAQ</a></nav>
      <a href={androidApkUrl} className="lp-nav-download"><Download size={16} aria-hidden="true"/>Download APK</a></header>
    <main id="main-content">
      <section className="lp-hero lp-frame"><div className="lp-intro">
        <p className="lp-kicker"><AudioLines size={17}/> Household voice assistant</p>
        <h1>Speak once.<br/><em>Run the home.</em></h1>
        <p className="lp-lead">A milk delivery, a day off, a change of plan. Say it the way you speak at home. GharBolo turns it into a note for each helper, in their language.</p>
        <div className="lp-buttons"><Link className="lp-primary" to="/app/household"><Mic size={18}/>Try GharBolo</Link><a className="lp-secondary" href="#demo"><Play size={16}/>Watch the demo</a></div>
      </div><figure className="lp-plate"><img src={base + 'landing/courtyard.webp'} width="1440" height="960" alt="An illustrated Indian courtyard at dusk, with a milk can, a parked scooter and laundry hanging above the stairs." fetchPriority="high"/><VoiceSample/></figure></section>
      <div className="lp-languages"><div className="lp-frame"><span><Languages size={19}/> Helper languages</span><ul>{[['ta','தமிழ்'],['hi','हिन्दी'],['bn','বাংলা'],['te','తెలుగు'],['or','ଓଡ଼ିଆ'],['en','English']].map(([lang,label]) => <li lang={lang} key={lang}>{label}</li>)}</ul></div></div>
      <section id="how" className="lp-walk lp-frame"><div className="lp-section-copy">
        <p className="lp-kicker"><MessageCircle size={17}/> How it works</p><h2>A sentence becomes a household note.</h2>
        <p>Pick an example. This preview uses the app’s own parser to prepare the recipient and translation. In Household, you review the wording before you send.</p>
        <div className="lp-examples" role="group" aria-label="Preview examples">{examples.map((item,index) => <button key={item.title} aria-pressed={selected===index} onClick={() => setSelected(index)}>{item.title}</button>)}</div>
      </div><div className="lp-preview" aria-live="polite"><div className="lp-preview-top"><span><House size={17}/> Household</span><span>Example</span></div>
        <div className="lp-input-quote"><AudioLines size={18}/><p>“{example.note}”</p></div>
        {helper && draft && <div className="lp-note"><div><b>{helper.name.charAt(0)}</b><span><strong>{helper.name}</strong><small>{LANGS[helper.lang].native}</small></span><Volume2 size={20} aria-hidden="true"/></div><p lang={helper.lang}>{draft.native || draft.en}</p><small>{draft.en}</small></div>}
        <div className="lp-review"><Check size={16}/> Ready for review</div>
      </div></section>
      <section id="workspace" className="lp-work lp-frame"><p className="lp-kicker"><Smartphone size={17}/> Inside GharBolo</p><h2>Your household workspace.</h2>
        <div className="lp-work-grid">{workspaces.map(({icon:Icon,title,body,to}) => <Link key={title} to={to}><Icon size={26}/><h3>{title}</h3><p>{body}</p></Link>)}</div>
      </section>
      <section id="demo" className="lp-film lp-frame"><div>
        <p className="lp-kicker"><Play size={17}/> Product demo</p><h2>One note. Two helpers.</h2>
        <p>Watch a Hinglish instruction become two reviewed notes and a dated milk delivery in Hisaab.</p>
        <a className="lp-secondary" href={base + 'demo/GharBolo-Pitch-and-Workflow.pdf'}><BookOpen size={16}/>Read the pitch deck</a>
      </div><video controls playsInline preload="none" poster={base + 'demo/poster.jpg'} aria-label="GharBolo narrated product demonstration with on-screen captions" width="1920" height="1080">
        <source src={base + 'demo/GharBolo-Demo.mp4'} type="video/mp4"/>
        <a href={base + 'demo/GharBolo-Demo.mp4'}>Download the demo</a>
      </video></section>
      <section id="questions" className="lp-questions lp-frame"><div><p className="lp-kicker"><CalendarCheck size={17}/> Getting started</p><h2>Before you try it.</h2></div>
        <div>{faq.map(([q,a]) => <details key={q}><summary>{q}<ChevronDown size={18}/></summary><p>{a}</p></details>)}</div></section>
    </main><footer className="lp-footer lp-frame"><Brand/><div><a href="https://github.com/dakshu007/scalar-wisperflow-hackaton">GitHub</a><Link to="/stage">Demo stage</Link><a href={androidApkUrl}><Download size={15} aria-hidden="true"/>Download APK</a></div></footer>
  </div>
}
