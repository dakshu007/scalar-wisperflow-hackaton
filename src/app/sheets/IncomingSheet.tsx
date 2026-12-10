/**
 * A reply shared into Unisay from WhatsApp (text, or a voice note). The employer taps who
 * it is from; Unisay turns it into English and files it under that person.
 */
import { useEffect, useState } from 'react'
import { useStore } from '../../lib/store'
import { clearIncoming, useIncoming } from '../../lib/inbox'
import { receiveReply, receiveVoiceReply } from '../../lib/reply'
import { LANGS } from '../../lib/i18n'
import { jobLabel } from '../../lib/jobs'
import { haptic } from '../../lib/native'
import { IMic } from '../ui/Icons'
import { Avatar, Sheet, useToast } from '../ui/kit'
import type { Helper } from '../../lib/types'

export function IncomingSheet() {
  const incoming = useIncoming()
  const helpers = useStore((s) => s.helpers)
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { setError(''); setBusy('') }, [incoming])

  const pick = async (h: Helper) => {
    if (!incoming || busy) return
    const item = incoming
    setBusy(h.id)
    setError('')
    try {
      if (item.audio) await receiveVoiceReply(item.audio, h)
      else await receiveReply(item.text ?? '', h)
      haptic('success')
      toast(`${h.name}'s reply is in your chat, in English.`)
      clearIncoming(item)
    } catch (e) {
      setError((e as Error).message || 'That could not be read. Try again.')
      setBusy('')
    }
  }

  return (
    <Sheet open={Boolean(incoming)} onClose={() => { if (!busy) clearIncoming(incoming) }} title="Who is this reply from?" label="A reply shared from WhatsApp">
      {incoming && (
        <>
          <div className="u-incoming">
            {incoming.audio ? <><IMic size={20} /> <span>A voice note. Unisay will turn it into words, then into English.</span></> : <span>“{incoming.text}”</span>}
          </div>
          {error && <p className="u-hint bad" role="alert" style={{ margin: '0 4px 10px' }}>{error}</p>}
          {helpers.length === 0 && <p className="u-muted">Add a person first, then share the reply again.</p>}
          <div className="u-list">
            {helpers.map((h) => (
              <button key={h.id} className="u-item" disabled={Boolean(busy)} onClick={() => void pick(h)}>
                <Avatar helper={h} size={40} />
                <span style={{ flex: 1, textAlign: 'left' }}>{h.name}<small>{jobLabel(h)} · {LANGS[h.lang].name}</small></span>
                {busy === h.id && <span className="u-value">Reading...</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  )
}
