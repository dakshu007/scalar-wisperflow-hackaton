/**
 * Paste-a-key connection. One field accepts Claude, Gemini, OpenAI or ElevenLabs;
 * the key is tested before it's saved, and the home card disappears once
 * the app has a brain.
 */
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { ISend as ArrowUp, ICheck as Check, IKey as KeyRound, ISpark as Sparkles, IClose as X } from '../ui/Icons'
import { PROVIDER_LABEL, connectKey, detectKey, forget, useAI } from '../../lib/brain'
import { haptic } from '../../lib/native'
import { ArtConnect } from '../ui/Art'
import { useToast } from '../ui/kit'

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
      toast(r.kind === 'elevenlabs' ? `ElevenLabs connected · ${r.detail}` : `${PROVIDER_LABEL[r.kind]} connected — Unisay understands any sentence now.`)
    } catch (e) {
      haptic('heavy')
      setError(e instanceof Error ? e.message : 'Couldn’t connect. Check the key and your internet.')
    } finally {
      setBusy(false)
    }
  }
  return { value, setValue, busy, error, kind, submit }
}

function PasteField({ c, placeholder }: { c: ReturnType<typeof useConnect>; placeholder: string }) {
  return (
    <form className="u-paste" onSubmit={(e) => { e.preventDefault(); void c.submit() }}>
      <span className="tag"><KeyRound size={16} /> {c.kind ? PROVIDER_LABEL[c.kind] : 'API key'}</span>
      <input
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

/** Home card, shown until a brain is connected. */
export function ConnectCard({ onDismiss }: { onDismiss: () => void }) {
  const ai = useAI()
  const c = useConnect()
  if (ai.brain) return null
  return (
    <motion.section className="u-hero-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} aria-label="Connect AI">
      <button type="button" className="u-close" aria-label="Hide for now" onClick={() => { haptic('tick'); onDismiss() }}><X size={20} /></button>
      <div className="u-hero-art"><ArtConnect style={{ width: '78%', height: 'auto' }} /></div>
      <h3>Give Unisay a brain</h3>
      <p>Paste a Claude, Gemini or OpenAI key to understand any sentence in any language. It’s tested, then kept only on this phone.</p>
      <PasteField c={c} placeholder="sk-ant-…  AIza…  sk-…" />
      {c.error && <p role="alert" style={{ margin: '10px 4px 0', color: 'var(--warm-ink)', fontSize: 14 }}>{c.error}</p>}
    </motion.section>
  )
}

/** Settings rows: connected status with remove, or a paste field. */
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
            <small>{ai.brain ? `${PROVIDER_LABEL[ai.brain.provider]} · ${ai.brain.model}${ai.brain.builtIn ? ' · built into this app' : ''}` : 'Not connected — works offline for everyday sentences'}</small>
          </div>
          {ai.brain ? (
            <button className="u-chip" onClick={() => { haptic('light'); forget('brain') }}>Remove</button>
          ) : <span className="u-pill off">Off</span>}
        </div>
        <div className="u-item" style={{ cursor: 'default' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden style={{ color: 'var(--warm)' }}><g stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 10v4M9 7v10M13 4v16M17 8v8M21 11v2" /></g></svg>
          <div style={{ flex: 1 }}>
            Natural voices
            <small>{ai.voice ? `ElevenLabs · ${ai.voice.voiceName}${ai.voice.builtIn ? ' · built into this app' : ''}` : 'Device voice — add an ElevenLabs key for every language'}</small>
          </div>
          {ai.voice ? (
            <button className="u-chip" onClick={() => { haptic('light'); forget('voice') }}>Remove</button>
          ) : <span className="u-pill off">Off</span>}
        </div>
      </div>
      {(!ai.brain || !ai.voice) && (
        <div style={{ marginTop: 10 }}>
          <PasteField c={c} placeholder={ai.brain ? 'ElevenLabs key  sk_…' : 'Paste any supported key'} />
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
