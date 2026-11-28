import { useEffect, useRef, useState } from 'react'
import { ArrowUp, AudioLines, BookmarkPlus, Check, ChevronRight, CircleStop, Clipboard, ListTodo, Mic, RotateCcw, Sparkles, SquarePen, Trash2, Search, NotebookPen, ArrowUpRight, ShoppingBasket, CalendarDays, House, Plus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Conversation } from '@elevenlabs/client'
import { AppNav, useToast } from '../components/ui'
import HouseSketch from '../components/HouseSketch'
import { assistantRequest, connectionConfigured, type Turn } from '../lib/assistant'
import { recognitionSupported, useVoice } from '../lib/speech'
import { haptic } from '../lib/device'
import { useStore as useHousehold } from '../lib/store'
import { useStore, type LocalTask } from '../lib/workspace'

const prompts = [
  { label: 'Plan the week', value: 'Help me plan household tasks for the coming week.' },
  { label: 'Write a reminder', value: 'Write a friendly reminder for my household helper.' },
]

export default function Assistant() {
  const [draft, setDraft] = useState('')
  const [toolsOpen, setToolsOpen] = useState(false)
  const settings = useHousehold(s => s.settings)
  const helpers = useHousehold(s => s.helpers.length)
  const dictation = useVoice({ lang: settings.recogLang })
  const pendingText = useRef('')
  async function dictate() {
    if (dictation.listening) { dictation.stop(); return }
    haptic('voice')
    setError('')
    const { transcript } = await dictation.start()
    if (transcript) setDraft(current => (current + ' ' + transcript).trim().slice(0, 5000))
    else setError('No speech captured. Try the microphone again or type a message.')
  }
  const [turns, setTurns] = useStore<Turn[]>('chat', [])
  const [voiceTurns, setVoiceTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [voice, setVoice] = useState<'idle' | 'connecting' | 'listening' | 'speaking'>('idle')
  const call = useRef<Conversation>()
  const callRequest = useRef<AbortController>()
  const chatRequest = useRef<AbortController>()
  const end = useRef<HTMLDivElement>(null)
  const composer = useRef<HTMLTextAreaElement>(null)

  useEffect(() => () => {
    callRequest.current?.abort()
    chatRequest.current?.abort()
    void call.current?.endSession().catch(() => {})
  }, [])

  useEffect(() => {
    if (turns.length || voiceTurns.length) end.current?.scrollIntoView({ block: 'nearest' })
  }, [turns, voiceTurns, busy])

  async function send() {
    const text = draft.trim()
    if (!text || chatRequest.current || voice !== 'idle') return
    const messages: Turn[] = [...turns.slice(-20), { role: 'user', content: text }]
    const controller = new AbortController()
    chatRequest.current = controller
    pendingText.current = text
    setDraft('')
    haptic()
    setBusy(true)
    setError('')
    try {
      const reply = await assistantRequest<{ text: string }>('chat', { mode: 'chat', messages }, undefined, controller.signal)
      if (controller.signal.aborted) return
      setTurns([...turns, messages[messages.length - 1], { role: 'assistant' as const, content: reply.text }].slice(-100))
      setDraft('')
    } catch (error) {
      if (!controller.signal.aborted) {
        setDraft(text)
        setError(error instanceof Error ? error.message : 'Could not send your message.')
      }
    } finally {
      chatRequest.current = undefined
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function talk() {
    if (callRequest.current || call.current) {
      callRequest.current?.abort()
      callRequest.current = undefined
      const previous = call.current
      call.current = undefined
      await previous?.endSession().catch(() => {})
      setVoice('idle')
      haptic('confirm')
      return
    }

    if (!connectionConfigured('voice')) {
      setError('Connect ElevenLabs in Settings to start a call.')
      return
    }
    const controller = new AbortController()
    callRequest.current = controller
    haptic('voice')
    setVoice('connecting')
    setError('')
    setVoiceTurns([])
    try {
      // Check permission before opening a billable provider session.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach(track => track.stop())
      if (controller.signal.aborted) return
      const [{ signedUrl }, { Conversation }] = await Promise.all([
        assistantRequest<{ signedUrl: string }>('voice', undefined, undefined, controller.signal),
        import('@elevenlabs/client'),
      ])
      if (controller.signal.aborted) return
      const session = await Conversation.startSession({
        signedUrl,
        connectionType: 'websocket',
        onModeChange: ({ mode }) => {
          if (!controller.signal.aborted) setVoice(mode)
        },
        onMessage: ({ role, message }) => {
          if (!controller.signal.aborted && message.trim()) {
            setVoiceTurns(previous => [...previous, { role: role === 'agent' ? 'assistant' as const : 'user' as const, content: message }].slice(-100))
          }
        },
        onDisconnect: () => {
          if (controller.signal.aborted) return
          call.current = undefined
          callRequest.current = undefined
          controller.abort()
          setVoice('idle')
        },
        onError: () => {
          if (!controller.signal.aborted) setError('ElevenLabs reported a voice session error.')
        },
      })
      if (controller.signal.aborted) {
        await session.endSession()
        return
      }
      call.current = session
      setVoice(current => current === 'connecting' ? 'listening' : current)
    } catch (error) {
      if (!controller.signal.aborted) {
        callRequest.current = undefined
        setVoice('idle')
        setError(error instanceof Error ? error.message : 'Could not start voice. Check microphone permission and your connection.')
      }
    }
  }

  const caption = { idle: 'Talk', connecting: 'Connecting', listening: 'Listening', speaking: 'Speaking' }[voice]
  const empty = !turns.length && !voiceTurns.length && !busy && voice === 'idle'
  return <div className="workbench"><AppNav />
    <main className="work-main chat-main">
      <div className="page-head"><div><p className="date-line">{new Date().toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' })}</p><h1>Conversation</h1></div>
        {turns.length > 0 && <button className="work-icon" type="button" aria-label="Clear chat" disabled={busy} onClick={() => { if (confirm('Clear this chat?')) setTurns([]) }}><RotateCcw size={17}/></button>}</div>
      {empty && <section className="welcome">
        <div className="welcome-art"><HouseSketch /></div>
        <h2>Hello{settings.employerName.trim() ? ', ' + settings.employerName.trim() : ''}.</h2>
        <p>What’s happening at home?</p>
        <div className="suggestions">{prompts.map((prompt, index) => <button key={prompt.label} onClick={() => { setDraft(prompt.value); composer.current?.focus(); haptic() }}>
          {index === 0 ? <CalendarDays size={17}/> : <NotebookPen size={17}/>} {prompt.label}<ArrowUpRight size={15}/></button>)}</div>
        <Link to="/app/household" className="house-link"><span><House size={16}/> Household notes</span><small>{helpers} helpers</small><ChevronRight size={16}/></Link>
      </section>}
      <section className="work-thread" aria-label="Claude chat" aria-live="polite">
        {turns.map((turn, index) => <p key={index} className={'work-bubble ' + turn.role}>{turn.content}</p>)}
        {busy && <><p className="work-bubble user">{pendingText.current}</p><p role="status" className="quiet-status">Claude is replying…</p></>}
      </section>
      {(voiceTurns.length > 0 || voice !== 'idle') && <section className="work-thread" aria-label="Voice transcript"><h2 className="date-line"><AudioLines size={14}/> Voice session</h2>
        {voiceTurns.map((turn, index) => <p key={index} className={'work-bubble ' + turn.role}>{turn.content}</p>)}
        {voice !== 'idle' && <p className="call-state" role="status"><AudioLines size={22} />{caption}…</p>}
      </section>}
      {error && <p role="alert" className="work-error">{error} <Link to="/app/helpers#assistant-connection">Settings</Link></p>}
      <div ref={end} className="thread-end"/>
      <div className="composer-dock">
        {toolsOpen && <div className="compose-tools"><Link to="/app/household">Message a helper</Link><Link to="/app/hisaab">Open Hisaab</Link></div>}
        <form className="work-composer" onSubmit={event => { event.preventDefault(); void send() }}>
          <button type="button" className="subtle" aria-label="Household actions" aria-expanded={toolsOpen} onClick={() => { haptic(); setToolsOpen(!toolsOpen) }}>{toolsOpen ? <X size={18}/> : <Plus size={19}/>}</button>
          <textarea ref={composer} rows={1} maxLength={5000} aria-label="Message Claude" placeholder={dictation.listening ? 'Listening…' : 'Message GharBolo…'} value={draft} disabled={busy || voice !== 'idle'} onChange={event => setDraft(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !dictation.listening) { event.preventDefault(); void send() } }} />
          {recognitionSupported() && voice === 'idle' && <button className="subtle" type="button" aria-label={dictation.listening ? 'Stop dictation' : 'Dictate message'} disabled={busy} onClick={() => void dictate()}>{dictation.listening ? <CircleStop size={19}/> : <Mic size={19}/>}</button>}
          {draft.trim() && voice === 'idle' ? <button aria-label="Send message" disabled={busy || dictation.listening}><ArrowUp size={21}/></button> :
            <button key="call" type="button" className="talk-control" aria-label={voice === 'idle' ? 'Talk live' : 'End voice session'} disabled={busy || dictation.listening} onClick={() => void talk()}>
              {voice === 'idle' ? <AudioLines size={17}/> : <CircleStop size={17}/>} {voice === 'idle' ? 'Talk' : 'End'}</button>}
        </form>
      </div>
    </main>
  </div>
}

export function Tasks() {
  const [tasks, setTasks] = useStore<LocalTask[]>('tasks', [])
  const [text, setText] = useState('')
  const [all, setAll] = useState(false)
  const [error, setError] = useState('')
  const dictation = useVoice({ lang: 'en-IN' })
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const visible = tasks.filter(task => (all || !task.done) && task.text.toLowerCase().includes(query.trim().toLowerCase()))
  async function dictate() {
    setError('')
    if (dictation.listening) { dictation.stop(); return }
    const { transcript } = await dictation.start()
    if (transcript) setText(transcript.slice(0, 200))
    else setError('No speech was captured. Try again or type your task.')
  }
  return <div className="workbench"><AppNav /><main className="work-main">
    <div className="page-head"><div><p className="date-line">Household list</p><h1>Tasks</h1></div><button className="work-icon" aria-label="Search tasks" aria-pressed={searching} onClick={() => { setSearching(!searching); setQuery(''); haptic() }}><Search size={19}/></button></div>
    {searching && <input className="task-search" type="search" aria-label="Filter tasks" placeholder="Search tasks…" value={query} onChange={event => setQuery(event.target.value)} autoFocus/>}
    <div className="work-actions">
      <button className="work-chip" aria-pressed={!all} onClick={() => setAll(false)}>Open</button>
      <button className="work-chip" aria-pressed={all} onClick={() => setAll(true)}>All</button>
    </div>
    <div className="composer-dock"><form className="work-composer" onSubmit={event => {
      event.preventDefault()
      if (!text.trim()) return
      setTasks([...tasks, { id: crypto.randomUUID(), text: text.trim(), done: false }])
      haptic('confirm')
      event.currentTarget.querySelector('input')?.blur()
      setText('')
    }}>
      <input aria-label="New task" placeholder="Add a household task" maxLength={200} value={text} onChange={event => setText(event.target.value)} />
      {recognitionSupported() && <button type="button" className="work-mic" aria-label={dictation.listening ? 'Stop dictation' : 'Dictate task'} onClick={() => void dictate()}>{dictation.listening ? <CircleStop size={20} /> : <Mic size={20} />}</button>}
      <button type="submit" aria-label="Add task" disabled={!text.trim()}><ArrowUp size={21} /></button>
    </form></div>
    {error && <p role="alert" className="work-error">{error}</p>}
    {visible.length ? <ul className="work-list">{visible.map(task => <li key={task.id}>
      <button className="task-check" aria-label={task.done ? 'Reopen task' : 'Complete task'} onClick={() => { haptic(task.done ? 'select' : 'confirm'); setTasks(tasks.map(item => item.id === task.id ? { ...item, done: !item.done } : item)) }}>{task.done && <Check size={15} />}</button>
      <span className={task.done ? 'done' : ''}>{task.text}</span>
      <button className="work-icon" aria-label={'Remove ' + task.text} onClick={() => setTasks(tasks.filter(item => item.id !== task.id))}><Trash2 size={16} /></button>
    </li>)}</ul> : <div className="work-empty"><span className="task-emblem"><ListTodo size={30}/></span><h2>{query ? 'No matching tasks' : all ? 'Your list starts here' : 'Nothing on your list'}</h2><p>{query ? 'Try another search.' : 'Type or dictate your first household task below.'}</p></div>}
  </main></div>
}

const templates = [
  { title: 'Weekly checklist', prompt: 'Make a household checklist for the coming week.' },
  { title: 'Shopping list', prompt: 'Make a practical weekly shopping list for an Indian household.' },
  { title: 'Helper message', prompt: 'Draft a kind message to a household helper about a change in schedule.' },
]

type StudioDraft = { id: string; title: string; text: string }

export function Studio() {
  const [prompt, setPrompt] = useState('')
  const [result, setResult] = useState<StudioDraft>()
  const [saved, setSaved] = useStore<StudioDraft[]>('drafts', [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const promptInput = useRef<HTMLTextAreaElement>(null)
  const request = useRef<AbortController>()
  const toast = useToast()
  useEffect(() => () => request.current?.abort(), [])

  async function create() {
    const text = prompt.trim()
    if (!text || request.current) return
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    try {
      const reply = await assistantRequest<{ text: string }>('chat', { mode: 'studio', messages: [{ role: 'user', content: text }] }, undefined, controller.signal)
      if (!controller.signal.aborted) setResult({ id: crypto.randomUUID(), title: text, text: reply.text })
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not make a draft.')
    } finally {
      request.current = undefined
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return <div className="workbench"><AppNav /><main className="work-main">
    <div className="page-head"><div><p className="date-line">Household drafts</p><h1>Studio</h1></div><span className="studio-stamp"><NotebookPen size={23}/></span></div>
    <form className="work-studio-form" onSubmit={event => { event.preventDefault(); void create() }}>
      <div className="paper-art" aria-hidden="true"><i/><i/><div><NotebookPen size={22}/><span/><span/><span/></div></div>
      <label htmlFor="studio-prompt">What shall we make?</label>
      <textarea id="studio-prompt" ref={promptInput} rows={2} aria-label="Describe the draft" placeholder="A shopping list for Sunday lunch…" maxLength={5000} value={prompt} onChange={event => setPrompt(event.target.value)} disabled={busy}/>
      <button type="submit" className="work-button work-primary" disabled={busy || !prompt.trim()}><Sparkles size={16}/>{busy ? 'Drafting…' : 'Make a draft'}</button>
    </form>
    <h2 className="section-title">Templates</h2><div className="template-rail">{templates.map((template, index) => {
      const Icon = [CalendarDays, ShoppingBasket, SquarePen][index]
      return <button key={template.title} onClick={() => { setPrompt(template.prompt); promptInput.current?.focus(); haptic() }} disabled={busy}><Icon size={20}/><span>{template.title}</span><ArrowUpRight size={14}/></button>
    })}</div>
    {error && <p role="alert" className="work-error">{error} <Link to="/app/helpers#assistant-connection">Settings</Link></p>}
    {result && <section id="draft-result" className="work-output">
      <h2>Your draft</h2><p>{result.text}</p>
      <div className="work-actions">
        <button className="work-chip" disabled={saved.some(item => item.id === result.id)} onClick={() => { setSaved([result, ...saved].slice(0, 50)); haptic('confirm') }}><BookmarkPlus size={16} />Save draft</button>
        <button className="work-chip" onClick={() => void navigator.clipboard.writeText(result.text).then(() => toast({ text: 'Draft copied.' }), () => toast({ text: 'Could not copy the draft.' }))}><Clipboard size={16} />Copy</button>
      </div>
    </section>}
    {saved.length > 0 && <section aria-label="Saved drafts"><h2 className="section-title">Saved drafts</h2><ul className="draft-grid">{saved.map(item => <li key={item.id}>
      <button className="draft-preview" aria-label={item.title} onClick={() => {
        setResult(item)
        haptic()
        requestAnimationFrame(() => document.getElementById('draft-result')?.scrollIntoView({ block: 'start' }))
      }}><NotebookPen size={18}/><strong>{item.title}</strong><span>{item.text}</span></button>
      <button className="draft-delete" aria-label="Delete saved draft" onClick={() => { setSaved(saved.filter(draft => draft.id !== item.id)); if (result?.id === item.id) setResult(undefined) }}><Trash2 size={15}/></button>
    </li>)}</ul></section>}
  </main></div>
}
