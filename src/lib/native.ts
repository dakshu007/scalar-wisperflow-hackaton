/**
 * Native touches: haptics, system bar colours and notifications.
 * Every function is safe to call on the web, where it degrades gracefully.
 */
import { Capacitor, registerPlugin } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { getPrefs } from './prefs'

export const isNative = Capacitor.isNativePlatform()
export const isAndroid = Capacitor.getPlatform() === 'android'

export type HapticKind = 'tick' | 'light' | 'medium' | 'heavy' | 'success'

interface UnisayNativePlugin {
  haptic(options: { kind: HapticKind }): Promise<void>
  setChrome(options: { color: string; dark: boolean }): Promise<void>
}
const Native = registerPlugin<UnisayNativePlugin>('UnisayNative')

const WEB_PATTERN: Record<HapticKind, number | number[]> = { tick: 4, light: 8, medium: 14, heavy: 22, success: [10, 50, 14] }

export function haptic(kind: HapticKind = 'light') {
  if (!getPrefs().haptics) return
  if (isAndroid) {
    void Native.haptic({ kind }).catch(() => {})
  } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try { navigator.vibrate(WEB_PATTERN[kind]) } catch { /* unsupported */ }
  }
}

export function setSystemBars(color: string, dark: boolean) {
  if (isAndroid) void Native.setChrome({ color, dark }).catch(() => {})
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', color)
}

let notifyId = 1000
let permission: 'unknown' | 'granted' | 'denied' = 'unknown'

export async function ensureNotificationPermission() {
  if (!isNative) return false
  try {
    let { display } = await LocalNotifications.checkPermissions()
    if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions())
    permission = display === 'granted' ? 'granted' : 'denied'
  } catch {
    permission = 'denied'
  }
  return permission === 'granted'
}

/** A system notification, e.g. when a helper replies. */
export async function notify(title: string, body: string) {
  if (!isNative || !getPrefs().notifications) return
  if (permission === 'unknown') await ensureNotificationPermission()
  if (permission !== 'granted') return
  try {
    await LocalNotifications.schedule({
      notifications: [{ id: notifyId++, title, body, smallIcon: 'ic_stat_unisay', iconColor: '#1E7A5C' }],
    })
  } catch {
    /* notifications are best-effort */
  }
}
