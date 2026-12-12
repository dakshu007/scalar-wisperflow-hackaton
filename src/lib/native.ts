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
  shareWhatsApp(options: { phone: string; text: string; audio?: string; name?: string }): Promise<{ audio: boolean }>
  addListener(event: 'share', handler: (data: Shared) => void): Promise<{ remove: () => Promise<void> }>
  addListener(event: 'widget', handler: (data: { action?: string }) => void): Promise<{ remove: () => Promise<void> }>
  setWidgets(options: WidgetPayload): Promise<void>
}

/** What the home screen widgets show (see widgets.ts and Widgets.java). */
export interface WidgetPayload {
  today: { date: string; lines: string[] }
  month: { title: string; total: string; lines: string[] }
}

/** What another app shared into Unisay: plain text, or one audio file as base64. */
export interface Shared { text?: string; audio?: string; mime?: string; name?: string }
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

/**
 * Android only: open WhatsApp straight on a person's chat with the note ready,
 * and with the voice note attached as an audio file when one is given (base64 MP3).
 * Rejects when WhatsApp isn't installed, so the caller can fall back to a web link.
 */
export function whatsAppNative(options: { phone: string; text: string; audio?: string; name?: string }) {
  if (!isAndroid) return Promise.reject(new Error('not android'))
  return Native.shareWhatsApp(options)
}

/**
 * Android only: something was shared into Unisay from another app (a WhatsApp reply).
 * The native side keeps a share until this listener is attached, so a share that opens
 * the app from cold is not lost.
 */
export function onShare(handler: (data: Shared) => void) {
  if (!isAndroid) return
  try {
    void Native.addListener('share', (data) => { try { handler(data ?? {}) } catch { /* a bad share must never break the app */ } }).catch(() => {})
  } catch { /* older build without the share bridge */ }
}

/** Android only: hands the home screen widgets what to show. Silent anywhere else and on an older build. */
export function setWidgets(data: WidgetPayload) {
  if (!isAndroid) return
  try { void Native.setWidgets(data).catch(() => {}) } catch { /* an older build has no widgets */ }
}

/** Android only: a home screen widget was tapped ("today", "month" or "talk"). Kept by the native side until heard. */
export function onWidget(handler: (action: string) => void) {
  if (!isAndroid) return
  try {
    void Native.addListener('widget', (data) => { try { if (data?.action) handler(data.action) } catch { /* never break the app */ } }).catch(() => {})
  } catch { /* older build */ }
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

/** Whether notifications are allowed right now. Never shows the system question. */
export async function hasNotificationPermission() {
  if (!isNative) return false
  try { return (await LocalNotifications.checkPermissions()).display === 'granted' } catch { return false }
}

/** A system notification, e.g. when a helper replies. */
export async function notify(title: string, body: string) {
  if (!isNative || !getPrefs().notifications) return
  if (permission === 'unknown') await ensureNotificationPermission()
  if (permission !== 'granted') return
  try {
    await LocalNotifications.schedule({
      notifications: [{ id: notifyId++, title, body, smallIcon: 'ic_stat_unisay', iconColor: '#5A60D8' }],
    })
  } catch {
    /* notifications are best-effort */
  }
}
