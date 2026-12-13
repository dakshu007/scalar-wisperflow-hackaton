/** Per-device preferences: theme, haptics and notifications. */
import { useSyncExternalStore } from 'react'

export type ThemeChoice = 'system' | 'light' | 'dark'
export type AppLang = 'en' | 'ta' | 'hi'
/** localOnly: nothing leaves the phone (no AI, no online translation, no online voices). appLang: the words on the main buttons. */
export interface Prefs { theme: ThemeChoice; haptics: boolean; notifications: boolean; easy: boolean; onboarded: boolean; tipsSeen: boolean; waAudio: boolean; liveWords: boolean; localOnly: boolean; appLang: AppLang; /** "Today at home" as a notification at 7 am (Android app). */ morning: boolean; /** Hear the employer with ElevenLabs instead of the phone's own recogniser (noisy rooms). Needs both keys. */ strongEars: boolean }

const STORE = 'unisay:prefs'
const DEFAULTS: Prefs = { theme: 'light', haptics: true, notifications: true, easy: false, onboarded: false, tipsSeen: false, waAudio: true, liveWords: true, localOnly: false, appLang: 'en', morning: false, strongEars: false }
let prefs: Prefs = read()
const listeners = new Set<() => void>()

function read(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '{}')
    // Light is the look now (13 Dec). A home that was left on "follow the system" moves to light once;
    // choosing System again in Settings is kept from then on (lightV is saved with the next change).
    if (!saved.lightV) { if (!saved.theme || saved.theme === 'system') saved.theme = 'light'; saved.lightV = true }
    return { ...DEFAULTS, ...saved }
  } catch {
    return DEFAULTS
  }
}

export const getPrefs = () => prefs

// Another tab or one of the stage's phones changed a preference: follow it.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORE) return
    prefs = read()
    listeners.forEach((l) => l())
  })
}

export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch }
  try { localStorage.setItem(STORE, JSON.stringify(prefs)) } catch { /* private mode */ }
  listeners.forEach((l) => l())
}

export function usePrefs() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => prefs)
}

export function subscribePrefs(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}
