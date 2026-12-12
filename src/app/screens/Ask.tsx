/**
 * Ask: a chat with Unisay's AI. It knows this home (people, bills, leave, shopping, what was remembered),
 * plans an event into one note per helper, and researches anything else.
 * Notes it prepares open in the usual review sheet: nothing is sent until Send is tapped.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Lang } from '../../lib/types'
import { useStore } from '../../lib/store'
import { ask, clearChat, markCardSent, stopAsking, useChat, useChatLive, type ChatCard, type ChatItem } from '../../lib/assistant'
import { brainLabel, useAI } from '../../lib/brain'
import { usePrefs } from '../../lib/prefs'
import { recognitionSupported, useVoice } from '../../lib/speech'
import { play, stopPlayback } from '../../lib/voice'
import { haptic } from '../../lib/native'
import { useFlow } from '../flow/Flow'
import { useShell } from '../shell/Shell'
import { Avatar, PlayButton, useToast } from '../ui/kit'
import { Orb } from '../ui/Orb'
import { IBasket, ICamera, ICheck, IMic, IPhone, ISend, ISpark, IStop, ITalk, ITrash } from '../ui/Icons'
import { useTr } from '../../lib/uiText'
import { photoForClaude, type Photo } from '../../lib/photo'

/** The language to read an answer in, from the script it is written in. */
export function scriptLang(text: string): Lang {
  const n = (re: RegExp) => (text.match(re) ?? []).length
  const counts: [Lang, number][] = [
    ['ta', n(/[஀-௿]/g)], ['hi', n(/[ऀ-ॿ]/g)], ['kn', n(/[ಀ-೿]/g)],
    ['te', n(/[ఀ-౿]/g)], ['bn', n(/[ঀ-৿]/g)], ['or', n(/[଀-୿]/g)],
  ]
  const top = counts.sort((a, b) => b[1] - a[1])[0]
  return top[1] > 8 ? top[0] : 'en'
}

/** What is read aloud: the answer without list marks or web addresses. */
const spoken = (text: string) => text.replace(/^\s*[-•]\s+/gm, '').replace(/https?:\/\/\S+/g, '').replace(/[*_#`]/g, '').trim()

/** Plain text with short "- " lists. The assistant is asked for nothing fancier; stray markdown marks are dropped. */
function Rich({ text }: { text: string }) {
  const blocks = useMemo(() => {
    const out: ({ list: string[] } | { p: string })[] = []
    for (const raw of text.replace(/\*\*|__|`/g, '').split('\n')) {
      const line = raw.replace(/^#{1,4}\s+/, '').trim()
      if (!line) continue
      const li = line.match(/^(?:[-•*]|\d{1,2}[.)])\s+(.*)$/)
      const last = out[out.length - 1]
      if (li) {
        if (last && 'list' in last) last.list.push(li[1])
        else out.push({ list: [li[1]] })
      } else out.push({ p: line })
    }
    return out
  }, [text])
  return (
    <div className="u-ask-text">
      {blocks.map((b, i) => ('list' in b ? <ul key={i}>{b.list.map((x, j) => <li key={j}>{x}</li>)}</ul> : <p key={i}>{b.p}</p>))}
    </div>
  )
}

function Card({ card, onReview, onShopping }: { card: ChatCard; onReview: () => void; onShopping: () => void }) {
  const helpers = useStore((s) => s.helpers)
  if (card.kind === 'memory') {
    return <div className="u-ask-card small"><span className="u-check-circle"><ICheck size={15} /></span><span><b>Remembered</b><small>{card.fact}</small></span></div>
  }
  if (card.kind === 'shopping') {
    return (
      <button type="button" className="u-ask-card small" onClick={onShopping}>
        <span className="u-check-circle"><IBasket size={15} /></span>
        <span><b>Added to shopping</b><small>{card.items.join(', ')}</small></span>
      </button>
    )
  }
  const drafts = card.drafts.filter((d) => helpers.some((h) => h.id === d.helperId))
  if (!drafts.length) return null
  return (
    <div className="u-ask-card">
      <p className="u-ask-card-title"><ISpark size={15} /> {card.about} · {drafts.length} {drafts.length === 1 ? 'note' : 'notes'} ready</p>
      <ul className="u-ask-notes">
        {drafts.map((d) => {
          const h = helpers.find((x) => x.id === d.helperId)!
          return (
            <li key={d.helperId}>
              <Avatar helper={h} size={34} />
              <span><b>{h.name}</b>{d.en}</span>
            </li>
          )
        })}
      </ul>
      {card.sent ? (
        <p className="u-ask-sent"><ICheck size={16} /> Sent</p>
      ) : (
        <button type="button" className="u-btn primary block" onClick={onReview}>Review and send</button>
      )}
    </div>
  )
}

function Bubble({ item, onReview, onShopping }: { item: ChatItem; onReview: (i: number) => void; onShopping: () => void }) {
  if (item.role === 'user') return <p className="u-bubble you">{item.text}</p>
  return (
    <div className={`u-bubble ai u-ask-answer${item.failed ? ' failed' : ''}`}>
      <Rich text={item.text} />
      {item.cards?.map((c, i) => <Card key={i} card={c} onReview={() => onReview(i)} onShopping={onShopping} />)}
      {!!item.sources?.length && (
        <p className="u-ask-sources">
          <span>From the web:</span>
          {item.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer noopener">{s.title}</a>)}
        </p>
      )}
      <div className="u-ask-foot">
        <span className={`u-via${item.by?.startsWith('Claude') || item.by === 'your AI' ? ' ai' : ''}`}>
          {item.by?.startsWith('this phone') ? <IPhone size={14} /> : <ISpark size={14} />}
          {/* An error is not an answer: "Claude returned an error" or "Stopped." must not be signed "Answered ...". */}
          <span>{item.failed ? <>Not answered</> : item.by?.startsWith('this phone') ? <>Answered on <b>{item.by}</b></> : <>Answered by <b>{item.by ?? 'Unisay'}</b></>}</span>
        </span>
        {!item.failed && <PlayButton text={spoken(item.text)} lang={scriptLang(item.text)} soft size={34} />}
      </div>
    </div>
  )
}

const STARTERS_HOME = [
  'What is happening at home today?',
  'How much do I owe everyone this month?',
  '10 guests are coming for lunch on Saturday. Plan it.',
  'Remember that Appa is diabetic.',
  'What is a fair salary for a cook in Bengaluru?',
]
const STARTERS_OFFLINE = [
  'What is happening at home today?',
  'How much do I owe everyone this month?',
  'Who is on leave tomorrow?',
  'What is on the shopping list?',
]

export default function Ask() {
  const items = useChat()
  const live = useChatLive()
  const ai = useAI()
  const { localOnly } = usePrefs()
  const connected = Boolean(ai.brain?.key) && !localOnly
  const lang = useStore((s) => s.settings.recogLang)
  const flow = useFlow()
  const shell = useShell()
  const toast = useToast()
  const tl = useTr()
  const voice = useVoice({ lang })
  const [text, setText] = useState('')
  // A photo of a circular, a bill or a handwritten list, read by Claude with the next question.
  const [photo, setPhoto] = useState<Photo | null>(null)
  const canSee = connected && ai.brain?.provider === 'claude'
  const end = useRef<HTMLDivElement>(null)

  // Opening the tab lands on the newest answer; new words scroll into view as they arrive.
  const first = useRef(true)
  useEffect(() => {
    // An empty chat stays at the top, where its title is.
    if (items.length || live.busy) end.current?.scrollIntoView({ behavior: first.current ? 'auto' : 'smooth', block: 'end' })
    first.current = false
  }, [items.length, live.text, live.busy])
  // Leaving the tab stops the voice, and an answer that arrives later is not read out over another screen.
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => { here.current = false; stopPlayback() }
  }, [])

  const send = async (q: string, aloud = false) => {
    const said = q.trim()
    const pic = photo
    if ((!said && !pic) || live.busy) return
    setText('')
    setPhoto(null)
    stopPlayback()
    haptic('light')
    const answer = await ask(said, pic ?? undefined)
    // A spoken question gets a spoken answer.
    if (aloud && answer && !answer.failed && here.current) void play(spoken(answer.text), scriptLang(answer.text))
  }

  const talk = async () => {
    if (voice.listening) return voice.stop()
    stopPlayback()
    haptic('medium')
    const r = await voice.start()
    if (r.error === 'mic-denied' || r.error === 'not-allowed') return toast('Unisay needs the microphone. Allow it in settings, or type instead.')
    if (r.error === 'no-recognition') return toast('Speech recognition isn’t available here. Type your question instead.')
    if (r.error === 'strong-failed') return toast('The stronger listener did not answer. Tap the mic again: this time the phone listens by itself.')
    if (r.transcript.trim()) void send(r.transcript, true)
    else toast('I couldn’t hear that. Try again, a little closer to the phone.')
  }

  // A question said with the talk button ("Ask" chosen while holding it) arrives here to be asked and answered out loud.
  const loc = useLocation()
  const nav = useNavigate()
  useEffect(() => {
    const q = (loc.state as { ask?: string } | null)?.ask
    if (!q) return
    nav(loc.pathname, { replace: true, state: null })
    void send(q, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.key])

  const review = (item: ChatItem, index: number) => {
    const card = item.cards?.[index]
    if (!card || card.kind !== 'notes') return
    flow.review(card.drafts, card.about, () => markCardSent(item.id, index))
  }

  const empty = !items.length && !live.busy
  const starters = connected ? STARTERS_HOME : STARTERS_OFFLINE
  return (
    <main className="u-screen with-composer u-chat">
      <div className="u-ask-head">
        <div>
          <p className="u-eyebrow">{connected ? `Answers by ${brainLabel()}` : 'Answers on this phone'}</p>
          <h1 className="u-title">Unisay AI</h1>
        </div>
        {!empty && (
          <button type="button" className="u-chip" onClick={() => { haptic('light'); stopPlayback(); clearChat() }} aria-label="New chat"><ITrash size={16} /> New chat</button>
        )}
      </div>

      {empty && (
        <section className="u-hero-card u-ask-hero">
          <div className="u-hero-art"><Orb size={84} mode="idle" /></div>
          <h3>{connected ? 'Your home, and anything else' : 'Ask about your home'}</h3>
          <p>{connected
            ? 'I know your people, bills, leave and shopping. Tell me what is happening and I will plan it, write each helper a note, and remember what you tell me. I can look things up on the web too.'
            : 'Bills, who is on leave, the shopping list, what you told someone: answered on this phone, with no internet. Connect Claude in Settings to plan a day, remember things and ask about anything.'}</p>
          <div className="u-ask-starters">
            {starters.map((s) => <button key={s} type="button" className="u-chip" onClick={() => void send(s)}>{s}</button>)}
          </div>
          {!connected && <button type="button" className="u-btn ghost block" style={{ marginTop: 12 }} onClick={() => { haptic('light'); shell.open('settings') }}>Connect Claude</button>}
        </section>
      )}

      <div className="u-ask-thread" aria-live="polite">
        {items.map((it) => <Bubble key={it.id} item={it} onReview={(i) => review(it, i)} onShopping={() => shell.open('shopping')} />)}
        {live.busy && (
          <div className="u-bubble ai u-ask-answer live">
            {live.text ? <Rich text={live.text} /> : null}
            <p className="u-ask-status">
              <Orb size={26} mode="thinking" />
              <span>{live.status === 'searching' ? 'Searching the web…' : live.status === 'writing' && live.text ? 'Writing…' : 'Thinking…'}</span>
            </p>
          </div>
        )}
        <div ref={end} style={{ height: 1 }} />
      </div>

      <div className="u-composer-wrap">
        {photo && (
          <p className="u-ask-photo">
            <img src={`data:${photo.type};base64,${photo.data}`} alt="The photo you picked" />
            <span>Photo ready. Send it, or add a few words first.</span>
            <button type="button" className="u-chip" onClick={() => setPhoto(null)}>Remove</button>
          </p>
        )}
        <form className="u-composer" onSubmit={(e) => { e.preventDefault(); void send(text) }}>
          {canSee && !live.busy && (
            <label className="u-icon-btn u-ask-attach" aria-label="Add a photo">
              <ICamera size={22} />
              <input type="file" accept="image/*" hidden onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                photoForClaude(file).then((p) => { setPhoto(p); haptic('light') }).catch((err: Error) => toast(err.message || 'That photo could not be opened.'))
              }} />
            </label>
          )}
          <textarea
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(text) } }}
            placeholder={voice.listening ? (voice.interim || tl('listening')) : live.busy ? 'Thinking…' : photo ? 'Add a few words…' : 'Ask anything…'}
            aria-label="Ask Unisay AI"
            style={{ paddingLeft: canSee && !live.busy ? 4 : 14 }}
          />
          {live.busy ? (
            <button type="button" className="u-send" aria-label="Stop" onClick={() => { haptic('light'); stopAsking() }}><IStop size={20} /></button>
          ) : text.trim() || photo ? (
            <button className="u-send" aria-label="Send question"><ISend size={23} /></button>
          ) : recognitionSupported() ? (
            <button type="button" className={`u-talk${voice.listening ? ' on' : ''}`} onClick={() => void talk()} aria-label={voice.listening ? 'Stop listening' : 'Ask by voice'}>
              {voice.listening ? <IMic size={20} /> : <ITalk size={20} />} {voice.listening ? tl('done') : tl('ask')}
            </button>
          ) : (
            <button className="u-send" aria-label="Send question" disabled><ISend size={23} /></button>
          )}
        </form>
      </div>
    </main>
  )
}
