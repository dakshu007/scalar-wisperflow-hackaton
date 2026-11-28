import { useEffect, useRef, useState } from 'react'
import { ArrowUp, AudioLines, BookmarkPlus, Check, ChevronRight, CircleStop, Clipboard, ListTodo, Mic, RotateCcw, Sparkles, SquarePen, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Conversation } from '@elevenlabs/client'
import { AppNav, useToast } from '../components/ui'
import HouseSketch from '../components/HouseSketch'
import { assistantRequest, connectionConfigured, type Turn } from '../lib/assistant'
import { recognitionSupported, useVoice } from '../lib/speech'
import { useStore, type LocalTask } from '../lib/workspace'

const prompts = [
  { label: 'Plan the week', value: 'Help me plan household tasks for the coming week.' },
  { label: 'Write a reminder', value: 'Write a friendly reminder for my household helper.' },
]

export default function Assistant() {
  const [draft, setDraft] = useState('')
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
    setBusy(true)
    setError('')
    try {
      const reply = await assistantRequest<{ text: string }>('chat', { mode: 'chat', messages }, undefined, controller.signal)
      if (controller.signal.aborted) return
      setTurns([...turns, messages[messages.length - 1], { role: 'assistant' as const, content: reply.text }].slice(-100))
      setDraft('')
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not send your message.')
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
      return
    }

    if (!connectionConfigured()) {
      setError('Connect your AI server in Settings to start a voice session.')
      return
    }
    const controller = new AbortController()
    callRequest.current = controller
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

  const caption = { idle: 'Talk live', connecting: 'Connecting', listening: 'Listening', speaking: 'Speaking' }[voice]
  return <div className="workbench">
    <AppNav />
    <main className="work-main">
      <section className="sketch-card" aria-labelledby="assistant-title">
        <div>
          <p className="work-kicker">Your household assistant</p>
          <h1 id="assistant-title">Hello, home.</h1>
          <p>Make a plan, draft a note, or talk it through.</p>
        </div>
        <HouseSketch active={voice === 'listening' || voice === 'speaking'} />
        <button className="work-button work-primary" onClick={() => void talk()} disabled={busy}>
          {voice === 'idle' ? <AudioLines size={20} /> : <CircleStop size={20} />}{caption}
        </button>
        <p className="voice-state" role="status">{voice === 'idle' ? 'ElevenLabs voice' : 'Tap to end the session'}</p>
      </section>

      <div className="work-actions">
        {prompts.map(prompt => <button key={prompt.label} className="work-chip" disabled={busy || voice !== 'idle'} onClick={() => { setDraft(prompt.value); composer.current?.focus() }}>
          <Sparkles size={15} />{prompt.label}
        </button>)}
        <Link className="work-chip" to="/app/household">Message a helper <ChevronRight size={15} /></Link>
      </div>

      {turns.length > 0 && <section className="work-thread" aria-label="Claude chat">
        <div className="work-section-heading"><h2>Chat</h2><button className="work-icon" type="button" aria-label="Clear chat" disabled={busy} onClick={() => setTurns([])}><RotateCcw size={16} /></button></div>
        {turns.map((turn, index) => <p key={index} className={'work-bubble ' + turn.role}>{turn.content}</p>)}
      </section>}
      {voiceTurns.length > 0 && <section className="work-thread" aria-label="Voice transcript">
        <div className="work-section-heading"><h2>Voice transcript</h2></div>
        {voiceTurns.map((turn, index) => <p key={index} className={'work-bubble ' + turn.role}>{turn.content}</p>)}
      </section>}
      {busy && <p role="status" className="work-status">Claude is replying…</p>}
      <div ref={end} />
      {error && <p role="alert" className="work-error">{error} <Link to="/app/helpers#assistant-connection">Settings</Link></p>}
      <form className="work-composer" onSubmit={event => { event.preventDefault(); void send() }}>
        <textarea ref={composer} rows={1} maxLength={5000} aria-label="Message Claude" placeholder="Ask Claude…" value={draft} disabled={busy || voice !== 'idle'} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send() } }} />
        <button type="submit" aria-label="Send message" disabled={!draft.trim() || busy || voice !== 'idle'}><ArrowUp size={21} /></button>
      </form>
    </main>
  </div>
}

export function Tasks() {
  const [tasks, setTasks] = useStore<LocalTask[]>('tasks', [])
  const [text, setText] = useState('')
  const [all, setAll] = useState(false)
  const [error, setError] = useState('')
  const dictation = useVoice({ lang: 'en-IN' })
  const visible = all ? tasks : tasks.filter(task => !task.done)
  async function dictate() {
    setError('')
    if (dictation.listening) { dictation.stop(); return }
    const { transcript } = await dictation.start()
    if (transcript) setText(transcript.slice(0, 200))
    else setError('No speech was captured. Try again or type your task.')
  }
  return <div className="workbench"><AppNav /><main className="work-main">
    <div className="work-heading"><p className="work-kicker">Household list</p><h1>Tasks.</h1></div>
    <div className="work-actions">
      <button className="work-chip" aria-pressed={!all} onClick={() => setAll(false)}>Open</button>
      <button className="work-chip" aria-pressed={all} onClick={() => setAll(true)}>All</button>
    </div>
    <form className="work-composer" onSubmit={event => {
      event.preventDefault()
      if (!text.trim()) return
      setTasks([...tasks, { id: crypto.randomUUID(), text: text.trim(), done: false }])
      setText('')
    }}>
      <input aria-label="New task" placeholder="Add a household task" maxLength={200} value={text} onChange={event => setText(event.target.value)} />
      {recognitionSupported() && <button type="button" className="work-mic" aria-label={dictation.listening ? 'Stop dictation' : 'Dictate task'} onClick={() => void dictate()}>{dictation.listening ? <CircleStop size={20} /> : <Mic size={20} />}</button>}
      <button type="submit" aria-label="Add task" disabled={!text.trim()}><ArrowUp size={21} /></button>
    </form>
    {error && <p role="alert" className="work-error">{error}</p>}
    {visible.length ? <ul className="work-list">{visible.map(task => <li key={task.id}>
      <button className="task-check" aria-label={task.done ? 'Reopen task' : 'Complete task'} onClick={() => setTasks(tasks.map(item => item.id === task.id ? { ...item, done: !item.done } : item))}>{task.done && <Check size={15} />}</button>
      <span className={task.done ? 'done' : ''}>{task.text}</span>
      <button className="work-icon" aria-label={'Remove ' + task.text} onClick={() => setTasks(tasks.filter(item => item.id !== task.id))}><Trash2 size={16} /></button>
    </li>)}</ul> : <div className="work-empty"><ListTodo size={26} /><p>{all ? 'No tasks yet.' : 'No open tasks.'}</p></div>}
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
    <div className="work-heading"><p className="work-kicker">Drafting with Claude</p><h1>Studio.</h1></div>
    <div className="work-actions">{templates.map(template => <button key={template.title} className="work-chip" onClick={() => setPrompt(template.prompt)} disabled={busy}><SquarePen size={15} />{template.title}</button>)}</div>
    <form className="work-studio-form" onSubmit={event => { event.preventDefault(); void create() }}>
      <textarea rows={3} aria-label="Describe the draft" placeholder="What would you like to make?" maxLength={5000} value={prompt} onChange={event => setPrompt(event.target.value)} disabled={busy} />
      <button type="submit" className="work-button work-primary" disabled={busy || !prompt.trim()}><Sparkles size={17} />{busy ? 'Drafting…' : 'Make a draft'}</button>
    </form>
    {error && <p role="alert" className="work-error">{error} <Link to="/app/helpers#assistant-connection">Settings</Link></p>}
    {result && <section className="work-output">
      <h2>Your draft</h2><p>{result.text}</p>
      <div className="work-actions">
        <button className="work-chip" disabled={saved.some(item => item.id === result.id)} onClick={() => setSaved([result, ...saved].slice(0, 50))}><BookmarkPlus size={16} />Save draft</button>
        <button className="work-chip" onClick={() => void navigator.clipboard.writeText(result.text).then(() => toast({ text: 'Draft copied.' }), () => toast({ text: 'Could not copy the draft.' }))}><Clipboard size={16} />Copy</button>
      </div>
    </section>}
    {saved.length > 0 && <section className="work-output"><h2>Saved drafts</h2><ul className="work-list">{saved.map(item => <li key={item.id}>
      <button className="draft-link" onClick={() => setResult(item)}>{item.title}</button>
      <button className="work-icon" aria-label="Delete saved draft" onClick={() => { setSaved(saved.filter(draft => draft.id !== item.id)); if (result?.id === item.id) setResult(undefined) }}><Trash2 size={16} /></button>
    </li>)}</ul></section>}
  </main></div>
}
