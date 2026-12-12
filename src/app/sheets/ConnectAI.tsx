/**
 * Paste-a-key connection. One field accepts Claude, Gemini, OpenAI or ElevenLabs;
 * the key is tested before it's saved. Builds with built-in keys never ask.
 */
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { ISend as ArrowUp, ICheck as Check, IKey as KeyRound, ISpark as Sparkles } from '../ui/Icons'
import { CLAUDE_MODELS, PROVIDER_LABEL, connectKey, detectKey, setModel, useAI } from '../../lib/brain'
import { haptic } from '../../lib/native'
import { Segmented, useToast } from '../ui/kit'
import { useFitHint } from '../ui/fitHint'

function useConnect() {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toast = useToast()
  const kind = detectKey(value)
  const submit = async () => {
    if (!value.trim() || busy) return
    setBusy(true)
    setError('')
    haptic('light')
    try {
      const r = await connectKey(value)
      haptic('success')
      setValue('')
      toast(r.kind === 'elevenlabs' ? `ElevenLabs connected · ${r.detail}` : `${PROVIDER_LABEL[r.kind]} connected - Unisay understands any sentence now.`)
    } catch (e) {
      haptic('heavy')
      setError(e instanceof Error && !/failed to fetch|networkerror|load failed|timed? ?out|aborted/i.test(e.message) ? e.message : 'Couldn’t reach the service. Check your internet and try again.')
    } finally {
      setBusy(false)
    }
  }
  return { value, setValue, busy, error, kind, submit }
}

function PasteField({ c, placeholder }: { c: ReturnType<typeof useConnect>; placeholder: string }) {
  const box = useFitHint<HTMLInputElement>(placeholder)
  return (
    <form className="u-paste" onSubmit={(e) => { e.preventDefault(); void c.submit() }}>
      <span className="tag"><KeyRound size={16} /> {c.kind ? PROVIDER_LABEL[c.kind] : 'API key'}</span>
      <input
        ref={box}
        type="password"
        autoComplete="off"
        spellCheck={false}
        aria-label="Paste an API key"
        placeholder={placeholder}
        value={c.value}
        onChange={(e) => c.setValue(e.target.value)}
        disabled={c.busy}
      />
      <button className="go" aria-label="Connect" disabled={c.busy || !c.value.trim()}>
        {c.busy ? <Loader2 size={20} className="u-spin" /> : <ArrowUp size={20} />}
      </button>
    </form>
  )
}

/** Settings rows: connected status (On / Off), or a paste field. */
export function ConnectRows() {
  const ai = useAI()
  const c = useConnect()
  return (
    <>
      <div className="u-list">
        <div className="u-item" style={{ cursor: 'default' }}>
          <Sparkles size={22} style={{ color: 'var(--accent)' }} />
          <div style={{ flex: 1 }}>
            AI brain
            <small>{ai.brain ? `${PROVIDER_LABEL[ai.brain.provider]} · ${CLAUDE_MODELS.find((m) => m.id === ai.brain!.model)?.label ?? ai.brain.model}${ai.brain.builtIn ? ' · built into this app' : ''}` : 'Not connected - works offline for everyday sentences'}</small>
          </div>
          {/* No Remove button: one stray tap on stage would lose the key. To take keys off this phone,
              clear the app's data (Android) or the site's data (browser). */}
          {ai.brain ? <span className="u-pill ok">On</span> : <span className="u-pill off">Off</span>}
        </div>
        <div className="u-item" style={{ cursor: 'default' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden style={{ color: 'var(--warm)' }}><g stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2" /></g></svg>
          <div style={{ flex: 1 }}>
            Natural voices
            <small>{ai.voice ? `ElevenLabs · ${ai.voice.voiceName}${ai.voice.builtIn ? ' · built into this app' : ''}` : 'Device voice - add an ElevenLabs key for every language'}</small>
          </div>
          {ai.voice ? <span className="u-pill ok">On</span> : <span className="u-pill off">Off</span>}
        </div>
      </div>
      {ai.brain?.provider === 'claude' && (
        <div style={{ marginTop: 10 }}>
          <Segmented
            label="Claude model"
            value={ai.brain.model}
            onChange={(id) => setModel(id)}
            options={[
              ...CLAUDE_MODELS.map((m) => ({ value: m.id as string, label: m.label })),
              ...(CLAUDE_MODELS.some((m) => m.id === ai.brain!.model) ? [] : [{ value: ai.brain.model, label: 'Custom' }]),
            ]}
          />
          <p className="u-muted" style={{ margin: '8px 6px 0', fontSize: 13 }}>
            {CLAUDE_MODELS.find((m) => m.id === ai.brain!.model)?.note ?? 'Custom model'} · Opus understands the most. Pick Sonnet or Haiku if the internet is slow.
          </p>
        </div>
      )}
      {(!ai.brain || !ai.voice) && (
        <div style={{ marginTop: 10 }}>
          <PasteField c={c} placeholder={ai.brain ? 'ElevenLabs key  sk_…' : 'Paste a key'} />
          {c.error && <p role="alert" style={{ margin: '8px 6px 0', color: 'var(--warm-ink)', fontSize: 14 }}>{c.error}</p>}
          {!c.error && <p className="u-muted" style={{ margin: '8px 6px 0', fontSize: 13 }}>Detected from the key: Claude · Gemini · OpenAI · ElevenLabs. Tested before saving.</p>}
        </div>
      )}
      {ai.brain && ai.voice && (
        <p className="u-muted" style={{ margin: '8px 6px 0', fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}><Check size={14} /> Everything’s connected.</p>
      )}
    </>
  )
}
