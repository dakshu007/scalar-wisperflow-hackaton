/**
 * Timed reminders and the morning brief, both as notifications on the employer's own phone.
 *
 *   "Remind Sunita at 5 pm to switch on the motor"
 *
 * WhatsApp cannot hold a message until 5 pm, and Unisay has no server. So the note is made now,
 * and at 5 pm the phone says "Time to send Sunita's note": one tap on WhatsApp and it goes.
 * The time is read here with plain rules; the note itself goes through the usual path.
 */
import { LocalNotifications } from '@capacitor/local-notifications'
import { ensureNotificationPermission, isNative } from './native'
import { getPrefs, subscribePrefs } from './prefs'
import { getState } from './store'
import { morningBrief } from './ask'

/** `self`: "remind me to pay the milkman" is for the employer, nobody is messaged. */
export interface Reminder { at: Date; rest: string; self: boolean }

const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5, an: 1, a: 1 }
const REMIND = /\b(?:remind(?:er)?|nyabagam|ninaivu|yaad dila\w*)\b/i
const CLOCK = /\b(?:at|by|around)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|o'?clock|in the (?:morning|evening|afternoon)|at night)?(?:\s+(?:in the (morning|evening|afternoon))|\s+(at night|tonight))?/i
const BARE = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\b/i
const MANI = /\b(\d{1,2})(?:[:.](\d{2}))?\s*(?:mani(?:kku| ku|ku)?|baje|gante(?:ge)?)\b/i
const IN = /\bin\s+(\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|half)\s*(?:an?\s+)?(minutes?|mins?|hours?|hrs?)\b/i
const WORDY = /\b(?:in the |this )?(morning|afternoon|evening|tonight|night)\b/i

/**
 * Reads "remind ... at 5 pm ..." and gives the time and the sentence without the reminder words.
 * Null when the sentence is not a reminder or has no clock time. A time with no am / pm means the next time
 * the clock shows it (5 said at 3 pm is 5 pm; 5 said at 6 pm is 5 am tomorrow, unless "evening" is said).
 */
export function reminderTime(said: string, now = new Date()): Reminder | null {
  if (!REMIND.test(said)) return null
  // "Did I remind Sunita at 5?" is a question, not a reminder.
  if (/\?\s*$/.test(said) || /^(?:did|has|have|what|who|when|is|are|how)\b/i.test(said.trim())) return null
  const self = /\bremind me\b/i.test(said) && !/\bremind me to (?:tell|ask|message|inform)\b/i.test(said)
  let at: Date | null = null
  let cut = ''
  const tomorrow = /\b(?:tomorrow|naalai(?:kku|ku)?|kal|naale|repu)\b/i.test(said)
  const m = IN.exec(said)
  if (m) {
    const n = /^\d/.test(m[1]) ? Number(m[1]) : NUM[m[1].toLowerCase()] ?? 1
    const mins = /^h/i.test(m[2]) ? n * 60 : n
    if (mins <= 0 || mins > 24 * 60) return null
    at = new Date(now.getTime() + mins * 60_000)
    cut = m[0]
  } else {
    const c = CLOCK.exec(said) ?? BARE.exec(said) ?? MANI.exec(said)
    if (!c) return null
    let h = Number(c[1])
    const min = c[2] ? Number(c[2]) : 0
    if (h > 23 || min > 59) return null
    const tail = `${c[3] ?? ''} ${c[4] ?? ''} ${c[5] ?? ''} ${WORDY.exec(said)?.[1] ?? ''}`.toLowerCase()
    const pm = /p\.?m|evening|afternoon|night/.test(tail)
    const am = /a\.?m|morning/.test(tail)
    if (pm && h < 12) h += 12
    if (am && h === 12) h = 0
    at = new Date(now)
    at.setHours(h, min, 0, 0)
    if (tomorrow) at.setDate(at.getDate() + 1)
    else if (!pm && !am && h <= 12) {
      // No am / pm said: take the next time the clock shows it.
      while (at.getTime() <= now.getTime()) at = new Date(at.getTime() + 12 * 3600_000)
    } else if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1)
    cut = c[0]
  }
  if (!at || at.getTime() - now.getTime() > 7 * 86_400_000) return null
  const rest = said
    .replace(cut, ' ')
    .replace(/\b(?:please\s+)?(?:remind(?:er)?)\s+(?:me\s+)?(?:to\s+(?:tell|ask|message)\s+)?/i, ' ')
    .replace(/\b(?:tomorrow|tonight|in the (?:morning|evening|afternoon)|this (?:morning|evening|afternoon))\b/gi, ' ')
    .replace(/^\s*to\s+/i, '')
    .replace(/^(\s*\p{L}+)\s+to\s+/u, '$1, ')
    .replace(/^(\s*\p{L}+)\s+that\s+/u, '$1, ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.])/g, '$1')
    .trim()
  if (rest.length <= 2) return null
  return { at, rest: self ? rest.replace(/^(\p{L}+), /u, '$1 to ') : rest, self }
}

export const clockText = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(am|pm)$/i, (x) => x.toLowerCase())

let nextId = 5000 + Math.floor(Math.random() * 1000)

/** A notification at that time. False when this is not the Android app or notifications are not allowed. */
export async function scheduleReminder(at: Date, title: string, body: string): Promise<boolean> {
  if (!isNative) return false
  try {
    if (!(await ensureNotificationPermission())) return false
    await LocalNotifications.schedule({ notifications: [{ id: nextId++, title, body, largeBody: body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_unisay', iconColor: '#5A60D8' }] })
    return true
  } catch {
    return false
  }
}

const MORNING_IDS = [7001, 7002, 7003]

/**
 * The morning brief: "Today at home" at 7 am, for the next three mornings. Each one is written now, for its own day,
 * and written again every time the app is opened or something changes, so it is never older than the last time Unisay was used.
 */
export async function planMornings(): Promise<boolean> {
  if (!isNative) return false
  try {
    await LocalNotifications.cancel({ notifications: MORNING_IDS.map((id) => ({ id })) })
    if (!getPrefs().morning) return true
    if (!getState().helpers.length || !(await ensureNotificationPermission())) return false
    const now = new Date()
    const notifications = MORNING_IDS.map((id, i) => {
      const at = new Date(now)
      at.setHours(7, 0, 0, 0)
      if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1)
      at.setDate(at.getDate() + i)
      const body = morningBrief(getState(), at)
      return { id, title: 'Today at home', body, largeBody: body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_unisay', iconColor: '#5A60D8' }
    })
    await LocalNotifications.schedule({ notifications })
    return true
  } catch {
    return false
  }
}

let watching = false
let timer: ReturnType<typeof setTimeout> | undefined
/** Keep the next mornings fresh: on start, when the switch changes, and a little after the records change. */
export function watchMornings(subscribeState: (l: () => void) => () => void) {
  if (watching || !isNative) return
  watching = true
  const soon = () => { clearTimeout(timer); timer = setTimeout(() => void planMornings(), 4000) }
  subscribePrefs(soon)
  subscribeState(soon)
  soon()
}
