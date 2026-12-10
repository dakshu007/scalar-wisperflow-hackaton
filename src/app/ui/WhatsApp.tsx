/** WhatsApp delivery controls: one round button per note, and a "send the next one" stepper for a whole batch. */
import { useState } from 'react'
import type { Helper, Message } from '../../lib/types'
import { sendOnWhatsApp } from '../../lib/whatsapp'
import { haptic } from '../../lib/native'
import { ICheck, IWhatsApp } from './Icons'
import { useToast } from './kit'

/** Sends one note and tells the user, in plain words, what just happened. */
export function useWhatsApp() {
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const send = async (m: Message, helper: Helper) => {
    if (busy) return
    haptic('medium')
    setBusy(m.id)
    try {
      const how = await sendOnWhatsApp(m, helper)
      toast(how === 'voice' ? `${helper.name}’s voice note is ready in WhatsApp - press send.`
        : how === 'chat' ? `${helper.name}’s note is ready in WhatsApp - press send.`
        : `Pick ${helper.name} in WhatsApp. Save their number in People to skip this step.`, { ms: 4200 })
    } finally {
      setBusy(null)
    }
  }
  return { send, busy }
}

export function WhatsAppButton({ m, helper, size = 36, wa }: { m: Message; helper: Helper; size?: number; wa: ReturnType<typeof useWhatsApp> }) {
  const done = Boolean(m.wa)
  return (
    <button
      type="button"
      className={`u-wa${done ? ' done' : ''}${wa.busy === m.id ? ' busy' : ''}`}
      style={{ width: size, height: size }}
      aria-label={done ? `Sent to ${helper.name} on WhatsApp. Send again` : `Send to ${helper.name} on WhatsApp`}
      onClick={(e) => { e.stopPropagation(); void wa.send(m, helper) }}
    >
      <IWhatsApp size={Math.round(size * 0.62)} />
      {done && <span className="tick"><ICheck size={10} strokeWidth={3} /></span>}
    </button>
  )
}

/** One button for a whole batch: each tap hands the next person's note to WhatsApp. */
export function WhatsAppNext({ items, helpers, wa }: { items: Message[]; helpers: Helper[]; wa: ReturnType<typeof useWhatsApp> }) {
  const pairs = items.map((m) => ({ m, h: helpers.find((x) => x.id === m.helperId) })).filter((p): p is { m: Message; h: Helper } => Boolean(p.h))
  const next = pairs.find((p) => !p.m.wa)
  const sent = pairs.filter((p) => p.m.wa).length
  if (!pairs.length) return null
  if (!next) {
    return <span className="u-wa-next all"><ICheck size={15} /> {pairs.length === 1 ? 'On WhatsApp' : `All ${pairs.length} on WhatsApp`}</span>
  }
  return (
    <button type="button" className="u-wa-next" disabled={Boolean(wa.busy)} onClick={() => void wa.send(next.m, next.h)}>
      <IWhatsApp size={17} />
      {sent === 0 ? (pairs.length === 1 ? 'Send on WhatsApp' : `Send on WhatsApp · ${pairs.length}`) : `Next: ${next.h.name} · ${sent + 1} of ${pairs.length}`}
    </button>
  )
}
