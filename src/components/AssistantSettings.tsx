import { useEffect, useState } from 'react'
import { AudioLines, Check, KeyRound, Sparkles } from 'lucide-react'
import { assistantRequest, getConnection, saveConnection } from '../lib/assistant'

import { device, haptic, onAndroid, refreshProviders, type Provider } from '../lib/device'

function ProviderCard({ provider }: { provider: Provider }) {
  const [configured, setConfigured] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const voice = provider === 'voice'
  useEffect(() => {
    void refreshProviders().then(status => setConfigured(status[provider])).catch(() => setMessage('Could not read the saved connection.'))
  }, [provider])

  async function act(action: 'configure' | 'test' | 'remove') {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      if (action === 'configure') {
        const { saved } = await device.configure({ provider })
        if (!saved) return
      } else if (action === 'test') {
        await device.test({ provider })
      } else {
        await device.remove({ provider })
      }
      const status = await refreshProviders()
      setConfigured(status[provider])
      haptic('confirm')
      setMessage(action === 'remove' ? 'Connection removed.' : voice ? 'Agent verified. Ready for Talk.' : 'Claude replied. Ready for chat.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not reach the provider.')
    } finally { setBusy(false) }
  }
  return <article className="provider-card"><div className="provider-head">
    <span className={'provider-glyph ' + (voice ? 'mint' : '')}>{voice ? <AudioLines /> : <Sparkles />}</span>
    <div><h3>{voice ? 'ElevenLabs' : 'Claude'}</h3><p>{voice ? 'Live voice agent' : 'Chat, translations & drafts'}</p></div>
    {configured && <Check size={18} aria-label="Key saved" />}</div>
    <div className="work-actions"><button className="work-chip" disabled={busy} onClick={() => void act('configure')}>{configured ? 'Edit connection' : 'Add API key'}</button>
      {configured && <><button className="work-chip" disabled={busy} onClick={() => void act('test')}>Test connection</button>
      <button className="work-chip" disabled={busy} onClick={() => void act('remove')}>Disconnect</button></>}
    </div><p role="status">{busy ? 'Checking connection…' : message}</p></article>
}

export default function AssistantSettings() {
  const [enabled, setEnabled] = useState(() => localStorage.getItem('gharbolo:haptics') !== 'off')
  return <section id="assistant-connection" className="connections-panel">
    <h2>AI connections</h2>
    {onAndroid && <><ProviderCard provider="chat" /><ProviderCard provider="voice" /></>}
    <details open={!onAndroid}><summary>Connect through a Worker</summary><WorkerSettings /></details>
    {onAndroid && <label className="haptic-setting">Touch feedback<input type="checkbox" checked={enabled} onChange={event => {
      const next = event.target.checked
      setEnabled(next)
      localStorage.setItem('gharbolo:haptics', next ? 'on' : 'off')
      if (next) haptic()
    }} /></label>}
  </section>
}

function WorkerSettings() {
  const [connection, setConnection] = useState(getConnection)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (location.hash === '#assistant-connection') {
      document.getElementById('assistant-connection')?.scrollIntoView({ block: 'center' })
    }
  }, [])

  async function connect() {
    if (busy) return
    setBusy(true)
    setStatus('')
    const next = { url: connection.url.trim(), token: connection.token.trim() }
    try {
      const health = await assistantRequest<{ chat: boolean; voice: boolean }>('health', undefined, next)
      saveConnection(next)
      setConnection(next)
      setStatus(`Connection saved. Claude ${health.chat ? 'configured' : 'unconfigured'} · ElevenLabs ${health.voice ? 'configured' : 'unconfigured'}.`)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not connect.')
    } finally {
      setBusy(false)
    }
  }

  return <section  className="work-output mt-5">
    <h2 className="flex items-center gap-2"><KeyRound size={18} /> Worker connection</h2>
    <form className="connection-form" onSubmit={event => { event.preventDefault(); void connect() }}>
      <label>Worker URL<input required type="url" autoComplete="off" placeholder="https://gharbolo-assistant.example.workers.dev" value={connection.url} onChange={event => setConnection({ ...connection, url: event.target.value })} /></label>
      <label>App access token<input required type="password" minLength={32} autoComplete="off" value={connection.token} onChange={event => setConnection({ ...connection, token: event.target.value })} /></label>
      <div className="work-actions">
        <button type="submit" className="work-button work-primary" disabled={busy}>{busy ? 'Checking…' : 'Connect'}</button>
        <button type="button" className="work-chip" disabled={busy} onClick={() => {
          const empty = { url: '', token: '' }
          saveConnection(empty)
          setConnection(empty)
          setStatus('Connection removed.')
        }}>Disconnect</button>
      </div>
      {status && <p role="status">{status}</p>}
    </form>
  </section>
}
