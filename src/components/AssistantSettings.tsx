import { useEffect, useState } from 'react'
import { KeyRound } from 'lucide-react'
import { assistantRequest, getConnection, saveConnection } from '../lib/assistant'

export default function AssistantSettings() {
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

  return <section id="assistant-connection" className="work-output mt-5">
    <h2 className="flex items-center gap-2"><KeyRound size={18} /> AI connection</h2>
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
