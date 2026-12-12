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
import { ensureNotificationPermission, hasNotificationPermission, isNative } from './native'
import { getPrefs, subscribePrefs } from './prefs'
import { getState } from './store'
import { morningBrief } from './ask'

/** `self`: "remind me to pay the milkman" is for the employer, nobody is messaged. */
export interface Reminder { at: Date; rest: string; self: boolean }

const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5, an: 1, a: 1 }
/** The sentence has to open with "Remind ...". "Sunita, remind the watchman ..." and "Remember that ..." are something else. */
const LEAD = /^\s*(?:(?:please|pls|kindly|hey unisay|ok unisay|okay unisay|unisay)[\s,]+)*remind\s+/i
/**
 * The time of the reminder: an optional day word, then "at 5 pm" / "5:30 pm" / "6 mani ku" / "in 2 hours", then an optional
 * day word or part of the day. Only words that touch the time are read: "tomorrow" later in the sentence belongs to the note.
 * Groups: 1 day before; 2-4 "at H:MM am"; 5-7 "H:MM pm" or "H mani"; 8-9 "in N hours"; 10 part of the day or day after.
 */
const TIME = /(?:\b(today|tomorrow|tonight|this (?:morning|afternoon|evening))\s+)?(?:\b(?:at|by|around)\s+(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|o'?clock)?|\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|mani(?:kku| ku|ku)?|baje|gante(?:ge)?)|\bin\s+(\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|half)\s*(?:an?\s+)?(minutes?|mins?|hours?|hrs?))(?![\p{L}\d])(?:\s+(in the (?:morning|afternoon|evening)|at night|tonight|today|tomorrow)(?![\p{L}]))?/iu
/** A weekday or a date right after the time: Unisay only rings today or tomorrow, so that sentence is left as a normal note. */
const OTHER_DAY = /^[\s,]*(?:on\s+)?(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\b|the\s+\d|\d{1,2}(?:st|nd|rd|th)\b|day after)/i

/**
 * Reads "Remind Sunita at 5 pm to switch on the motor" and gives the time and the sentence without the reminder words.
 * The time must come right after "Remind <who>": "Remind Sunita to come at 7" is a note about 7 o'clock, sent now.
 * Null when the sentence is not a reminder. A time with no am / pm means the next time the clock shows it
 * (5 said at 3 pm is 5 pm; 5 said at 6 pm is 5 am tomorrow); a bare 12 is noon.
 */
export function reminderTime(said: string, now = new Date()): Reminder | null {
  const lead = LEAD.exec(said)
  // "Did I remind Sunita at 5?" is a question, not a reminder.
  if (!lead || /\?\s*$/.test(said)) return null
  const body = said.slice(lead[0].length)
  const t = TIME.exec(body)
  if (!t) return null
  // Who it is for sits between "remind" and the time: "me", a name, "the cook", or "me to tell Sunita".
  let who = body.slice(0, t.index).trim().replace(/[,:]+$/, '').trim()
  const viaMe = /^me\s+to\s+(?:tell|ask|message|inform)\s+/i.exec(who)
  if (viaMe) who = who.slice(viaMe[0].length).trim()
  const self = !viaMe && (who === '' || /^me$/i.test(who))
  if (!self && (!/^[\p{L}\p{M}' .]{1,40}$/u.test(who) || who.split(/\s+/).length > 4 || /\b(?:to|that|on|for|about|if|when|not|every)\b/i.test(who))) return null
  let after = body.slice(t.index + t[0].length)
  if (OTHER_DAY.test(after)) return null

  const dayWords = `${t[1] ?? ''} ${t[10] ?? ''}`.toLowerCase()
  let at: Date
  if (t[8]) {
    const n = /^\d/.test(t[8]) ? Number(t[8]) : NUM[t[8].toLowerCase()] ?? 1
    const mins = /^h/i.test(t[9]) ? n * 60 : n
    if (mins <= 0 || mins > 24 * 60) return null
    at = new Date(now.getTime() + mins * 60_000)
  } else {
    let h = Number(t[2] ?? t[5])
    const min = Number(t[3] ?? t[6] ?? 0)
    if (h > 23 || min > 59) return null
    const mark = `${t[4] ?? ''} ${t[7] ?? ''} ${dayWords}`
    const pm = /p\.?m|evening|afternoon|night/.test(mark) || (h === 12 && !/a\.?m|morning/.test(mark))
    const am = !pm && /a\.?m|morning/.test(mark)
    if (pm && h < 12) h += 12
    if (am && h === 12) h = 0
    at = new Date(now)
    at.setHours(h, min, 0, 0)
    if (/tomorrow/.test(dayWords)) at.setDate(at.getDate() + 1)
    else if (!pm && !am && h < 12) {
      // No am / pm said: take the next time the clock shows it.
      while (at.getTime() <= now.getTime()) at = new Date(at.getTime() + 12 * 3600_000)
    } else if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1)
  }
  if (at.getTime() - now.getTime() > 7 * 86_400_000) return null
  after = after.replace(/^[\s,.:;-]+/, '').replace(/^(?:to|that)\s+/i, '').replace(/\s{2,}/g, ' ').trim()
  if (after.length <= 2) return null
  return { at, rest: self ? after : `${who}, ${after}`, self }
}

/**
 * "Remind Sunita to come at 7 tomorrow" has no reminder time of its own, so it is sent now as a note:
 * "Sunita, come at 7 tomorrow". "Remind me ..." and anything not starting with "Remind" are left as said.
 */
export function plainRemind(said: string): string {
  const m = /^\s*(?:(?:please|pls|kindly)[\s,]+)*remind\s+(?!me\b)([\p{L}\p{M}' ]{1,30}?)\s+(?:to|that)\s+(\S.*)$/iu.exec(said)
  return m ? `${m[1].trim()}, ${m[2].trim()}` : said
}

export const clockText = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(am|pm)$/i, (x) => x.toLowerCase())

/** Ids come from the clock, so a reminder made after the app was closed and opened never replaces one still waiting. */
const newId = () => 10_000 + (Math.floor(Date.now() / 100) % 2_000_000_000)

/** A notification at that time. False when this is not the Android app or notifications are not allowed. */
export async function scheduleReminder(at: Date, title: string, body: string): Promise<boolean> {
  if (!isNative) return false
  try {
    if (!(await ensureNotificationPermission())) return false
    await LocalNotifications.schedule({ notifications: [{ id: newId(), title, body, largeBody: body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_unisay', iconColor: '#0F7A6C' }] })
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
    // This runs by itself when the records change, so it only looks: the question is asked once, by the switch in Settings.
    if (!getState().helpers.length || !(await hasNotificationPermission())) return false
    const now = new Date()
    const notifications = MORNING_IDS.map((id, i) => {
      const at = new Date(now)
      at.setHours(7, 0, 0, 0)
      if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1)
      at.setDate(at.getDate() + i)
      const body = morningBrief(getState(), at)
      return { id, title: 'Today at home', body, largeBody: body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_unisay', iconColor: '#0F7A6C' }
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
