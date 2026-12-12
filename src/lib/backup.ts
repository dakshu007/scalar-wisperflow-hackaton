/**
 * Backup without a server: the whole household (people, notes, ledger, shopping) as one line of text.
 * Copy it anywhere (WhatsApp to yourself, a note, email) and paste it back to restore.
 * Voice clips and photos are left out to keep it small; notes play with the voice again after a restore.
 */
import type { State } from './types'
import { getState, setState } from './store'

const PREFIX = 'UNISAY1:'

export function makeBackup(): string {
  const s = getState()
  const { photo: _me, ...settings } = s.settings
  const slim: State = { ...s, settings, helpers: s.helpers.map(({ photo: _photo, ...h }) => h), messages: s.messages.map(({ audio: _audio, ...m }) => m) }
  const json = JSON.stringify(slim)
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return PREFIX + btoa(bin)
}

/** Restores a backup; returns how many people it had, or an error message. */
export function restoreBackup(text: string): { people: number } | { error: string } {
  const t = text.trim()
  if (!t.startsWith(PREFIX)) return { error: 'That is not a Unisay backup. It starts with "UNISAY1:".' }
  try {
    const bin = atob(t.slice(PREFIX.length))
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    const data = JSON.parse(json) as Partial<State>
    if (!Array.isArray(data.helpers) || !Array.isArray(data.ledger) || !Array.isArray(data.messages)) return { error: 'This backup is incomplete.' }
    setState((s) => ({ ...s, helpers: data.helpers!.map((h) => ({ ...h, photo: h.photo ?? s.helpers.find((x) => x.id === h.id)?.photo })), ledger: data.ledger!, messages: data.messages!, shopping: Array.isArray(data.shopping) ? data.shopping : [], settings: { ...s.settings, ...(data.settings ?? {}) } }))
    return { people: data.helpers.length }
  } catch {
    return { error: 'This backup is damaged. Copy it again, all of it.' }
  }
}
