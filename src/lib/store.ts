import { useSyncExternalStore } from 'react'
import type { State } from './types'
import { demoState, seedState } from './seed'

const KEY = 'unisay:v2'
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('unisay') : null

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as State
      const seeded = seedState()
      return { ...seeded, ...s, settings: { ...seeded.settings, ...s.settings } }
    }
  } catch {
    /* fall through to seed */
  }
  return seedState()
}

let state: State = load()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** The change could not be saved even with every voice clip dropped: say so (the app shell shows it), never pretend. */
function notSaved() {
  console.error('Unisay: this phone has no room left to save. The last change is on screen only.')
  try { window.dispatchEvent(new Event('unisay:not-saved')) } catch { /* no window here */ }
}

function persist() {
  // Storage full (audio clips): drop the oldest clips, a few at a time, until it fits.
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      return
    } catch {
      const oldest = new Set(state.messages.filter((m) => m.audio).sort((a, b) => a.createdAt - b.createdAt).slice(0, 3).map((m) => m.id))
      if (!oldest.size) return notSaved()
      state = { ...state, messages: state.messages.map((m) => (oldest.has(m.id) ? { ...m, audio: undefined } : m)) }
    }
  }
  notSaved()
}

/* Saving writes the whole household (voice clips included, which can be a few MB) as one string. Doing that inside
   every tap made the phone hang before the screen could change. So the screen changes first, and the save follows
   a moment later, once for a burst of changes. It is also done at once when the page is hidden or closed. */
let saveTimer: ReturnType<typeof setTimeout> | null = null
function flush() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null }
  const before = state
  persist()
  if (state !== before) emit() // old clips were dropped to make room
  channel?.postMessage('sync')
}
/* Inside the stage (an iframe) every phone saves at once, as before: four phones share one record and must not
   overwrite each other's change. Only the app on its own (the phone) waits the moment. */
const embedded = (() => { try { return typeof window !== 'undefined' && window.top !== window } catch { return true } })()
function saveSoon() {
  if (embedded) return flush()
  if (saveTimer) return
  saveTimer = setTimeout(flush, 30)
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  window.addEventListener('pagehide', () => { if (saveTimer) flush() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && saveTimer) flush() })
}

export function setState(fn: (s: State) => State) {
  state = fn(state)
  emit()
  saveSoon()
}

export function getState() {
  return state
}

/** Start over with an empty household (keeps your name and speaking language). */
/** Things kept outside the household state (the Ask chat) that must start over with a new household. */
const resetHooks = new Set<() => void>()
export const onHouseholdReset = (fn: () => void) => { resetHooks.add(fn) }

export function resetState() {
  state = { ...seedState(), settings: state.settings }
  resetHooks.forEach((fn) => fn())
  emit()
  flush()
}

/** Replace the household with the sample one, keeping your name. */
export function loadDemo() {
  const demo = demoState()
  state = { ...demo, settings: { ...demo.settings, employerName: state.settings.employerName || demo.settings.employerName } }
  resetHooks.forEach((fn) => fn())
  emit()
  flush()
}

// Keep every open tab / iframe (employer + helper phones) in sync.
const reload = () => {
  if (saveTimer) flush() // our own change first, so it is not lost
  state = load()
  emit()
}
channel?.addEventListener('message', reload)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) reload()
  })
}

/** For code outside React that follows the records (the morning brief). */
export function subscribeState(l: () => void) {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => selector(state),
  )
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
