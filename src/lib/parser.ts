/**
 * Offline parser: understands everyday English, Hinglish, Tanglish and Kanglish
 * household instructions without any API key. The AI path (ai.ts) handles
 * everything else; this keeps the demo working with zero setup and no network.
 */
import type { Action, Clarification, Draft, Helper, Role } from './types'
import { DURATION_RE, addDays, expandDuration, findDates, findDuration, iso, today } from './dates'
import { findNumber } from './numbers'
import { canTemplate, composeMessage } from './i18n'
import { uid } from './store'
import { NATIVE_WORD, toLatin } from './translit'
import { customJobWords } from './jobs'

const ROLE_WORDS: Record<Role, RegExp> = {
  milkman: /\b(milk|milkman|doodh|dudh|doodhwala|doodhwale|doodh ?wala|milk ?wala|milk ?wale|paal|paalkaran|paalkaaran|pal|haalu|halu)\b|பால்|दूध|ಹಾಲು/gi,
  paper: /\b(paper|papers|newspaper|news paper|akhbar|akhbar ?wala|pepar|paperboy|paper ?wala|paper ?wale|paper ?boy|paper ?man)\b|பேப்பர்|अखबार/gi,
  press: /\b(press|presswala|press-wala|press ?wale|iron|ironing|istri|istri ?wala|isthiri|dhobi|clothes|kapde|kapda|thuni|uniforms?)\b|இஸ்திரி|प्रेस/gi,
  cook: /\b(cook|cooking|khana|samayal|roti|rotis|chapati|chapathi|dinner|lunch|breakfast|tiffin|sabzi)\b|சமையல்|खाना/gi,
  maid: /\b(maid|bai|jhadu|pocha|cleaning|vessels|bartan|paathiram|house ?help|house ?keep(?:er|ing))\b/gi,
  driver: /\b(driver|car|gaadi|vandi|pick ?up|drop)\b/gi,
  other: /$^/g,
}
/** The words that mean this person's job: the built-in ones, or the name of a job the family made up ("gardener"). */
const roleSrc = (h: Helper) => (h.job?.label.trim() ? `\\b(?:${customJobWords(h.job)})\\b` : ROLE_WORDS[h.role].source)

const NEG = /\b(no|not|don'?t|dont|doesn'?t|does not|stop|cancel|band|bandh|mat|nahi|nahin|vendam|venda|vendaam|venam|vaenam|venaam|skip|illa|vaa?ndaam|bedaa?|bedi|bara?bed[ia]|vaddu|oddu)\b|வேண்டாம்|मत|नहीं|ಬೇಡ/i
const LEAVE_WORD = /\b(leave|chutti|chhutti|holiday|liv|leev|off day|day off|lev|raje|selavu|sick|unwell|fever|jwara|jvara|kaichal|kaaichal|bukhar|bukhaar|bimaar|beemar|biimaar|not feeling well|udambu sari ?(?:illa|yilla))\b|லீவு|छुट्टी|ರಜೆ/i
// "Lakshmi didn't come today", "Sunita won't come tomorrow", "Lakshmi can take Saturday off": a day off, said another way.
// "Don't charge for it", "cut it from the bill": a missed delivery to take off the bill.
const NO_CHARGE = /\bbill\s+(?:se|la|le|il|alli|mein|me)?\s*(?:kaat|kam|kammi|kurai|minus|cut)\w*|\b(?:remove|minus|deduct)\s+(?:it\s+)?from\s+(?:the\s+)?bill\b|\b(?:don'?t|do not|dont|no|not)\s+(?:charge|count|bill)\b|\b(?:cut|minus|deduct|reduce|kaat|kaatna|kam)\b[^.]*\b(?:bill|pay|paisa|paise|amount)\b|\b(?:from|off)\s+the\s+bill\b/i
// Said with a subject: it counts only when that subject is the helper ("the vendor won't come" is not her leave).
const ABSENT_SAID = /\b(?:did ?n'?t|did not|has ?n'?t|has not|have ?n'?t|have not|won'?t|will not|wo not|can'?t|cannot|can not|could ?n'?t|could not|is ?n'?t|is not|was ?n'?t|was not)\s+(?:be\s+)?(?:come|coming|turn(?:ed)? up|show(?:ed)? up|able to come|delivered|deliver)\b|\b(?:nahi|nahin)\s+(?:aayi|aaya|aayegi|aayega|aa payegi|aa payega|aa rahi|aa raha)\b|\bvarala\b|\bvara(?:la|ma)?(?:tt?aa?ng?a|tta)\w*|\bbaralilla\b|\bbarlilla\b|\bbaro(?:ll|d?il)l?a\b|\bbaralla\b|\bbartilla\b|\babsent\b|\b(?:(?:is|are|will be)\s+)?off\b(?=\s+(?:today|tomorrow|this|next|from|for|till|until|on\s+(?:the\s+)?\d|on\s+(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b|\s*[,.;!]|\s*$)/gi
// Said as a day off: "take Saturday off", "take the day off on Friday".
const ABSENT_DAY = /\b(?:take|takes|taking|took)\s+(?:the\s+|a\s+)?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|today|day|days|\w+\s+days?)\s+off\b|\b(?:take|takes|taking|took)\s+(?:the\s+day\s+)?off\s+(?=on\b|tomorrow\b|today\b|this\b|next\b|from\b|for\b)/i
// "X is sick", "X is on leave", "I'm on leave": a state said about someone; it is hers only when X is her.
const STATE = /(?:\b(?:is|was|are|am|were|has|had|have|got)|['’](?:s|m|re))\s+(?:been\s+|got\s+|having\s+|a\s+)?(?:on\s+)?(?:leave|sick|unwell|absent|ill|not well|fever|off)\b/gi
// Words that can sit between her name and "won't come": days, fillers, "was", "is".
const ABSENT_SKIP = new Set(['today', 'tomorrow', 'yesterday', 'tonight', 'aaj', 'kal', 'parso', 'naale', 'naalaiku', 'nalaiku', 'naalaikku', 'inniki', 'inniku', 'innaiku', 'innaikku', 'indru', 'ivattu', 'nenne', 'nethu', 'netru', 'also', 'too', 'please', 'again', 'still', 'even', 'just', 'probably', 'maybe', 'said', 'says', 'that', 'on', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'morning', 'evening', 'is', 'was', 'were', 'are', 'has', 'had', 'been', 'be', 'will', 'would', 'probably'])
const ABSENT_WHO = new Set(['she', 'he', 'you', 'they', 'u', 'nee', 'neenga', 'aap', 'tum', 'avanga', 'aval', 'avan'])
const HONOR_AFTER = '(?:\\s+(?:akka|didi|amma|bai|baiji|ji|anna|bhaiya|bhai|garu|avaru|aunty|auntie|chechi|thambi))?'
/** Is the person said just before `at` this helper? "Lakshmi won't come" yes; "the vendor won't come", "Sunita, amma naalaiku varala", "I'm on leave" no. */
function subjectIsHer(t: string, at: number, helper?: Helper): boolean {
  // Only this part of the sentence: "Sunita, Lakshmi won't come" is about Lakshmi.
  let before = t.slice(0, at).toLowerCase().split(/[.;!?।]/).pop() ?? ''
  for (;;) {
    const w = /([\p{L}']+)[\s]*$/u.exec(before)
    if (!w || !ABSENT_SKIP.has(w[1])) break
    before = before.slice(0, w.index)
  }
  if (!before.trim() || /^[\s,]*$/.test(before)) return true
  const last = (/([\p{L}']+)[\s]*$/u.exec(before)?.[1] ?? '').replace(/['’]s$/, '')
  if (/^(?:i|i'm|we|me|my|our)$/.test(last)) return false
  if (ABSENT_WHO.has(last)) return true
  if (helper) {
    const name = nameRegex(helper.name, '')
    if (name && new RegExp(`${name.source}${HONOR_AFTER}[\\s,]*$`, 'i').test(before)) return true
    // "The milkman didn't come" is him; "the milk didn't come" is a complaint about the milk ...
    // ... unless the day is to come off the bill: "milk didn't come yesterday, so don't charge".
    const role = new RegExp(roleSrc(helper), 'i')
    if (role.test(last) && (/(?:wala|wale|wali|walli|man|boy|kaaran|kaari|bai|maid|cook|driver)$/.test(last) || NO_CHARGE.test(t))) return true
    return false
  }
  // No helper known yet: only "the vendor", "my mother" are someone else.
  const words = before.match(/[\p{L}']+/gu) ?? []
  return !/^(?:the|my|our|a|an|his|her|their|your|this|that|i|we)$/.test(words[words.length - 2] ?? '')
}
/** Is she the one not coming? "Lakshmi won't come tomorrow" yes; "the vegetable vendor won't come", "milk didn't come" no. */
function absentFor(t: string, helper?: Helper) {
  if (ABSENT_DAY.test(t)) return true
  for (const m of t.matchAll(ABSENT_SAID)) {
    // "Can't come tomorrow? Then come Tuesday": a question back, not a day off.
    if (/^[^,.;!]*\?/.test(t.slice(m.index! + m[0].length))) continue
    if (subjectIsHer(t, m.index!, helper)) return true
  }
  return false
}
// Said about a person, not to them: "Lakshmi won't come", "Lakshmi is absent", "Raju is off tomorrow".
const STATEMENT = /^[\s,]*(?:(?:akka|didi|anna|bhaiya|amma|ji)\s+)?(?:is|was|isn'?t|wasn'?t|won'?t|will not|can'?t|cannot|couldn'?t|didn'?t|did not|has|had|doesn'?t|does not|nahi|absent|off|sick)\b/i
/** The sentence with what is said about other people or things blanked out. */
function aboutHer(t: string, helper: Helper) {
  let out = ownLeaveWords(t, helper).replace(/\b(?:is|are|was|isn'?t|aren'?t|wasn'?t)\s+(?:not\s+)?working\b/gi, (x) => ' '.repeat(x.length))
  for (const m of t.matchAll(ABSENT_SAID)) if (!subjectIsHer(t, m.index!, helper)) out = out.slice(0, m.index) + ' '.repeat(m[0].length) + out.slice(m.index! + m[0].length)
  return out
}
/** Leave words with the states said about other people taken out: "the cook next door is on leave", "Sunita's son is sick". */
function ownLeaveWords(t: string, helper?: Helper) {
  let out = t
  for (const m of t.matchAll(STATE)) if (!subjectIsHer(t, m.index!, helper)) out = out.slice(0, m.index) + ' '.repeat(m[0].length) + out.slice(m.index! + m[0].length)
  return out
}
// Said after the day: "did not come", "absent". No day said means today, not tomorrow.
const PAST_ABSENT = /\b(?:did ?n'?t|did not|has ?n'?t|has not|have ?n'?t|have not)\s+(?:come|turn(?:ed)? up|show(?:ed)? up)\b|\babsent\b|\b(?:nahi|nahin)\s+(?:aayi|aaya)\b|\bvarala\b|\bbaralilla\b|\bbarlilla\b/i
// "Pay Raju 300 for the ironing", "Give Sunita 200 rupees for vegetables": money handed over, never a quantity of anything.
const RUPEE = /₹|\brs\.?(?=\s*\d)|\b\d[\d,]*\s*(?:rs|rupees?|rupaye|rupay|roobai|rubai)\b/i
const PAY_VERB = /\b(?:pay|paying)\b/i
// "leave the keys with the watchman", "leave it outside": the English verb, not a day off.
const LEAVE_VERB = /\b(?:before|after|when|once|until|till|as|then)\s+(?:you|she|he|they|u)\s+leave\b|\bleave\s+(?=(?:early|late|by|at|after|before|now|soon|on time)\b)|\bleave\s+(?:it|them|everything|(?:the|a|an|my|our|your|his|her|some)\s+(?!day\b|days\b|whole\b|next\b|coming\b|week\b|\d))/gi
// "don't give leave", "cancel her leave", "chutti mat dena": saying no to leave must never grant it.
const NEG_LEAVE = /\b(?:don'?t|dont|do not|no|not|cancel|mat|nahi|venam|vendam|venda|beda)\b\W+(?:[\w']+\W+){0,2}?(?:leave|chutti|chhutti|raje)\b|\b(?:leave|chutti|chhutti|raje)\b\W+(?:[\w']+\W+)?(?:mat|nahi|nahin|venam|vendam|venda|beda|cancel(?:led)?)\b(?:\s+(?:nu|dena|do|de|kudu\w*|kodu\w*|kodbedi|milegi|hai|denge)\b|\W*$|\s*[,.;])/i
// Pay words that belong to the leave said just before them.
const NO_CUT = /\b(?:no|without|not?)\s+(?:salary\s+|pay\s+)?cut\b|\b(?:don'?t|dont|do not|never)\s+cut\b|\bcut\s+(?:illa|nahi|mat|venam|vendam|beda)\b|\bpaise?\s+(?:nahi|mat)\s+kat\w*|\bsambalam\s+(?:pidikka|cut)\s*(?:vendam|venam|venda|maatom)\b|\b(?:with|full)\s+pay\b|(?<!un)\bpaid\b/i
const UNPAID = /\bunpaid\b|\bwithout pay\b|\bloss of pay\b|\blop\b|\bcut\s+(?:the\s+|her\s+|his\s+)?(?:salary|pay)\b|\b(?:salary|pay)\s+cut\b|\bcut pannu\w*|\bpaise?\s+kat\w*|\bkatenge\b|\bkaa?tna\b/i
const EXTRA = /\b(extra|more|zyada|jyada|adhigama|innoru|kooda|additional|jaa?sti|hechchu|ekkuva)\b|அதிகமா|ज़्यादा|ಜಾಸ್ತಿ/i
const ADVANCE = /\b(advance|adv|udhaar|udhar|kadan)\b|அட்வான்ஸ்|एडवांस/i
const ONLY = /\b(only|mattum|sirf|bas|matram|maatram|mathra|matra)\b|மட்டும்|सिर्फ़|ಮಾತ್ರ/i
const GIVEN = /\b(gave|given|kuduthen|kuduthom|diye|diya|handed)\b/i
const AWAY = /out of town|ooru la irukka maatom|bahar|not home|veetla illa|away|\bon (?:a )?(?:vacation|holiday trip)\b/i
// Coming to work, as opposed to cooking or cleaning something.
const COME = /\b(come|coming|comes|aana|aao|aaiye|vara|varanum|vaanga|varadheenga|baa|banni|bara?bed[ia]|baruvudu|work|duty|kaam|velai|kelasa|deliver|delivery|deliveries)\b/i
// "No paper anymore": stopped for good, which is not a day-by-day pause. Said as a note.
const FOR_GOOD = /\b(?:anymore|any more|from now on|permanently|for good|forever|inimel|inime|ab se nahi|ab nahi)\b/i
// Hours of work are not a quantity: "2 ghante extra kaam" is not "2 extra packets".
const HOURS = /\b\d+(?:\.\d+)?\s*(?:extra\s+|more\s+)?(?:hours?|hrs?|ghante|ghanta|gante|mani neram|minutes?|mins?)\b/gi
// Common slips when typing fast.
const TYPOS: [RegExp, string][] = [[/\b(?:tomorow|tommorow|tommorrow|tomorroe|tmrw|tmrow|tmr)\b/gi, 'tomorrow'], [/\b(?:todya|tday)\b/gi, 'today'], [/\bcme\b/gi, 'come'], [/\bwont\b/gi, "won't"], [/\bdidnt\b/gi, "didn't"], [/\bcant\b/gi, "can't"]]
// Clock times, phone numbers and head-counts are numbers, but never a quantity or an amount.
const TIME = /\b(?:at|by|around)\s+\d{1,2}(?::\d{2})?\s*(?:am|pm|o'?clock|baje|mani|manikku)?\b|\b\d{1,2}(?::\d{2})?\s*(?:am|pm|o'?clock|baje|mani|manikku|gante|ganta)\b/gi
const PHONE = /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g
const HEADS = /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:people|guests|persons|members|log|peru|jana)\b/gi
// Words that join two clauses, or two people who share one instruction.
const SEP = /[,;&]|\b(?:and|aur|so|but|also|then|tell|ask|plus)\b/gi
const EVERYONE = /\b(everyone|everybody|all of you|ellarum|ellaarum|ellaru|ellarigu|sab log|sab ko|sabko|sabhi)\b[\s,]*/i
// "Lakshmi leave tomorrow, but Sunita should come", "Sunita is sick so Lakshmi will cook": what comes after "but" or "so" is a new instruction.
const CONTRAST = /\b(?:but|aana|aanaa|aanal|lekin|magar|aadre|kaani|so|isliye|adhanaala|adhunaala|aadudarinda)\b/gi
// "..., actually no, keep it" / "Sorry, ignore that": the clause just before is taken back.
const TAKE_BACK = /(?:^|[,.!?;]\s*)(?:(?:actually|wait|sorry|oh|no|ok|okay)\b[,\s]*)*(?:keep it(?: as (?:it is|usual))?|never ?mind|forget (?:it|that|this)|ignore (?:it|that|this)|scratch that|cancel that|don'?t cancel(?: it| that)?)(?=\s*(?:[,.!?;]|$))[.!]?/i
const DUR_AFTER_DAY = new RegExp(`^\\s*(?:for\\s+)?(?:${DURATION_RE.source})`, 'i')
const CONNECT = /^[\s,&]*(?:(?:and|aur|um|the|didi|akka|anna|bhaiya|amma|ji|both|ko|ku|kum)\b[\s,&]*)*$/i
const FILLER = new Set(['please', 'pls', 'ku', 'ko', 'ki', 'ge', 'ji', 'akka', 'didi', 'anna', 'bhaiya', 'amma', 'the', 'a', 'to', 'for', 'on', 'from', 'need', 'needed', 'we', 'i', 'is', 'it', 'dena', 'do', 'nu', 'sollunga', 'bolo', 'heli'])

interface Mention { helperId: string; start: number; end: number; how: 'name' | 'fuzzy' | 'role' }

function lev(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

const STOP = new Set(['the', 'and', 'so', 'to', 'for', 'akka', 'didi', 'anna', 'bhaiya', 'ku', 'ko', 'ki', 'la', 'ji', 'amma', 'please', 'only', 'pannunga', 'iron', 'mattum', 'sirf', 'bas', 'karo', 'karna', 'press', 'do', 'tell', 'that', 'him', 'her',
  'ge', 'raje', 'beda', 'haalu', 'naale', 'dina', 'eradu', 'maadi', 'madi', 'mathra', 'matra', 'kodi', 'jaasti', 'avare', 'avarige'])
// Spoken case endings stuck to a name: "Sunitage" (Kannada), "Sunitakku" (Tamil).
const NAME_TAIL = '(?:i?ge|k?ku|ukku)?'
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** The same name however it is spelt: Lakshmi / Laxmi, Sunita / Sunitha. */
const sound = (w: string) => w.toLowerCase().replace(/ksh/g, 'ks').replace(/x/g, 'ks').replace(/th/g, 't').replace(/dh/g, 'd').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/aa/g, 'a').replace(/w/g, 'v')

/** A regex for a helper's name: the full name, or its first word, with an optional spoken ending. */
function nameRegex(name: string, flags = 'g') {
  const full = name.trim().toLowerCase()
  if (!full) return null
  const first = full.split(/\s+/)[0]
  const alts = [...new Set([full, ...(first.length >= 3 && first !== full ? [first] : [])])].map((n) => esc(n).replace(/\s+/g, '\\s+'))
  return new RegExp(`(?<![a-z])(?:${alts.join('|')})${NAME_TAIL}(?![a-z])`, flags)
}

const sentenceBreak = (between: string) => /[.?!।](\s|$)/.test(between)

function findMentions(text: string, helpers: Helper[]): Mention[] {
  const out: Mention[] = []
  const lower = text.toLowerCase()
  for (const h of helpers) {
    const re = nameRegex(h.name)
    if (!re) continue
    let m: RegExpExecArray | null
    while ((m = re.exec(lower))) {
      if (!m[0]) { re.lastIndex++; continue }
      out.push({ helperId: h.id, start: m.index, end: m.index + m[0].length, how: 'name' })
    }
  }
  // Other spellings ("Laxmi", "Sunitha") are the same person; near misses ("Ramessh") are asked about.
  const words = [...lower.matchAll(/[a-z]{4,}/g)]
  for (const w of words) {
    if (out.some((o) => w.index! >= o.start && w.index! < o.end)) continue
    if (STOP.has(w[0])) continue
    for (const h of helpers) {
      const n = h.name.trim().toLowerCase().split(/\s+/)[0]
      if (!/^[a-z]+$/.test(n)) continue
      if (sound(w[0]) === sound(n)) {
        out.push({ helperId: h.id, start: w.index!, end: w.index! + w[0].length, how: 'name' })
        break
      }
      const d = lev(w[0], n)
      if (d > 0 && d <= (n.length > 5 ? 2 : 1) && Math.abs(w[0].length - n.length) <= 2) {
        out.push({ helperId: h.id, start: w.index!, end: w.index! + w[0].length, how: 'fuzzy' })
      }
    }
  }
  // Names written in Tamil, Hindi or Kannada script ("சுனிதா", "सुनीता", "ರಮೇಶ") match by how they sound.
  for (const w of text.matchAll(NATIVE_WORD)) {
    if (out.some((o) => w.index! >= o.start && w.index! < o.end)) continue
    const latin = toLatin(w[0])
    if (latin.length < 3) continue
    for (const h of helpers) {
      const n = h.name.trim().toLowerCase().split(/\s+/)[0]
      if (!/^[a-z]+$/.test(n) || n.length < 3) continue
      // A case ending can be glued on: "சுனிதாவுக்கு" (to Sunita) starts with "sunita".
      const sure = latin === n || sound(latin) === sound(n) || (latin.startsWith(n) && latin.length - n.length <= 6)
      const near = !sure && lev(latin.slice(0, n.length + 1), n) <= (n.length > 5 ? 2 : 1)
      if (sure || near) {
        out.push({ helperId: h.id, start: w.index!, end: w.index! + w[0].length, how: sure ? 'name' : 'fuzzy' })
        break
      }
    }
  }
  for (const h of helpers) {
    const re = new RegExp(roleSrc(h), 'gi')
    let m: RegExpExecArray | null
    while ((m = re.exec(lower))) {
      if (out.some((o) => m!.index >= o.start && m!.index < o.end)) continue
      out.push({ helperId: h.id, start: m.index, end: m.index + m[0].length, how: 'role' })
    }
  }
  out.sort((a, b) => a.start - b.start)
  // Merge consecutive mentions of the same helper inside one sentence (e.g. "Raju … uniform … iron")
  const merged: Mention[] = []
  for (const m of out) {
    const last = merged[merged.length - 1]
    if (last && last.helperId === m.helperId && !sentenceBreak(text.slice(last.end, m.start))) {
      last.end = Math.max(last.end, m.end)
      if (m.how === 'name') last.how = 'name'
      continue
    }
    merged.push({ ...m })
  }
  return merged
}

function onlyIronItem(seg: string, helper: Helper) {
  const name = nameRegex(helper.name)
  const cleaned = (name ? seg.toLowerCase().replace(name, ' ') : seg.toLowerCase())
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
  return cleaned.join(' ').trim() || undefined
}

export interface ParseResult {
  drafts: Draft[]
  clarifications: Clarification[]
}

const isLeave = (t: string, helper?: Helper) => LEAVE_WORD.test(ownLeaveWords(t, helper).replace(LEAVE_VERB, ' ')) || absentFor(t, helper)
/** Does this stretch say what to do? */
const instructionIn = (t: string) => isLeave(t) || ADVANCE.test(t) || EXTRA.test(t) || ONLY.test(t) || GIVEN.test(t) || NEG.test(t) || AWAY.test(t)
const uniq = (xs: string[]) => [...new Set(xs)].sort()

type Span = { start: number; end: number }
/** Clause breaks in a stretch of text. "Friday and Saturday" is one date list, not a break. */
function separators(text: string): Span[] {
  const dates = findDates(text).map((d) => ({ start: d.index, end: d.index + d.text.length }))
  const out: Span[] = []
  for (const m of text.matchAll(SEP)) {
    const start = m.index!
    const end = start + m[0].length
    if (dates.some((d) => start >= d.start && end <= d.end)) continue
    const before = dates.some((d) => d.end <= start && !text.slice(d.end, start).trim())
    const after = dates.some((d) => d.start >= end && !text.slice(end, d.start).trim())
    if (before && after) continue
    out.push({ start, end })
  }
  return out
}

/** Numbers that could be a quantity or an amount: dates, lengths, clock times, phone numbers and head-counts removed. */
function countable(t: string) {
  let out = t
  for (const d of findDates(t)) out = out.replace(d.text, ' ')
  // "bol do", "de do": a Hindi verb, not the number two.
  return out.replace(/\b(?:bol|de|kar|bata|le|rakh|dila|bhej|dikha)\s+do\b/gi, ' ').replace(DURATION_RE, ' ').replace(PHONE, ' ').replace(TIME, ' ').replace(HEADS, ' ').replace(HOURS, ' ')
}

/** "No" that means "don't come / don't deliver", not "no onion in the sabzi". */
function isPause(said: string, helper: Helper) {
  // What is said about someone else ("Kumar anna is not coming", "the mixie is not working") is not about her day.
  const t = aboutHer(said, helper)
  // "Water the plants while we are away": a job to do while the family is away is not a day off.
  if (AWAY.test(t)) return NEG.test(t) || !/\b(?:water|feed|clean|collect|check|lock|open|come|switch|keep|take care|look after|sweep|mop)\b/i.test(t)
  if (!NEG.test(t)) return false
  // "Cancel the stop, milk from tomorrow as usual": starting again, not stopping.
  if (/\b(?:as usual|resume|restart|start again|cancel the stop|like before)\b/i.test(t)) return false
  if (helper.role === 'cook' && NO_COOKING.test(t) && !FOR_GOOD.test(t)) return true
  // "The mixie is not working": a machine, not her work.
  // "Don't come for dinner, only lunch": one meal, not the day.
  if (COME.test(t) && !/\bcome\s+for\s+(?:breakfast|lunch|dinner|tiffin)\b/i.test(t)) return true
  const delivers = helper.role === 'milkman' || helper.role === 'paper'
  if (FOR_GOOD.test(t)) return false
  if (delivers && new RegExp(roleSrc(helper), 'i').test(t)) {
    // "Don't throw the paper in the balcony" is about where, not "no paper".
    const name = nameRegex(helper.name)
    let rest = (name ? t.toLowerCase().replace(name, ' ') : t.toLowerCase())
    for (const d of findDates(rest)) rest = rest.replace(d.text.toLowerCase(), ' ')
    return saysStop(rest, helper) || !HANDLING.test(rest)
  }
  // "Sunita tomorrow vendam": nothing else is said, so it is about coming.
  // "No lunch", "don't cook rice", "no curd": one meal or one thing, not the whole day.
  if (/\b(?:breakfast|lunch|dinner|tiffin|rice|roti|rotis|chapati|chapatis|curry|dal|sabzi|food|curd|dahi|tea|coffee|snacks?|ghee|butter|paneer)\b/i.test(t)) return false
  const name = nameRegex(helper.name)
  let rest = (name ? t.toLowerCase().replace(name, ' ') : t.toLowerCase())
  for (const d of findDates(rest)) rest = rest.replace(d.text.toLowerCase(), ' ')
  const words = rest.replace(DURATION_RE, ' ').replace(new RegExp(NEG.source, 'gi'), ' ').replace(new RegExp(roleSrc(helper), 'gi'), ' ').match(/[a-z']+/g) ?? []
  // One word left may only be the work itself ("Lakshmi no duty tomorrow"), never a thing to do ("don't use it").
  const left = words.filter((w) => !FILLER.has(w))
  return left.length === 0 || (!delivers && left.length === 1 && /^(?:work|duty|kaam|velai|kelasa|job|service|necessary|required)$/.test(left[0]))
}

// How or where it is delivered, not whether: "don't throw the paper in the balcony", "don't leave milk outside".
const COMPLAINT = /\b(?:rate|price|cost|chalega|badha\w*|quality|watery|paani|patla|sour|khatta)\b/i
const HANDLING = new RegExp(`\\b(?:throw|throwing|put|keep|drop|place|leave|wet|torn|fold|outside|inside|balcony|gate|door|bag|late|early|ring|bell|bill)\\b|${COMPLAINT.source}`, 'i')
/** "No milk tomorrow", "stop milk", "paper vendam": a clear stop of the delivery, whatever else is said around it. */
function saysStop(t: string, helper: Helper) {
  const role = `(?:${roleSrc(helper)})`
  return new RegExp(`\\b(?:no|stop|skip|cancel|band|bandh)\\s+(?:the\\s+)?(?:[a-z]+\\s+)?${role}|${role}\\s+(?:[a-z]+\\s+)?(?:vendam|venda|vendaam|venam|band|bandh|mat|beda|bedaa|stop|skip|cancel|vaddu)\\b`, 'i').test(t)
}
// "Khana mat banana", "don't cook today", "no lunch today": the cook is not needed that day.
const NO_COOKING = /\b(?:khana|cooking|samayal|samaiyal)\s+(?:mat|nahi|nahin|vendam|venam|beda)\b|\b(?:don'?t|do not|no need to)\s+cook\b(?=\s*(?:today|tomorrow|tonight|on\b|this\b|next\b|from\b|for\s+(?:\d|two|three|a\s)|till\b|until\b|[,.;!]|$))|\bno\s+cooking\b(?!\s*(?:only|just|but))/i
const THANKS = /\b(?:thank\s*(?:you|u)|thanks|thank|nandri|dhanyavaa?d|dhanyawaa?d|shukriya|dhanyavada(?:galu|lu)?)\b/gi
const THANKS_FILLER = new Set(['say', 'tell', 'big', 'so', 'much', 'very', 'sollu', 'bol', 'bolna', 'kehna', 'keh', 'helu', 'cheppu', 'cheppandi', 'and', 'her', 'him', 'them', 'my', 'our', 'everyone', 'everybody', 'all', 'ellarukum', 'sabko'])

/** "Say thank you to Sunita", "Sunita ku thanks sollu": only a thank-you, nothing else asked in the clause. */
function isThanks(u: string, helper: Helper) {
  if (!new RegExp(THANKS.source, 'i').test(u)) return false
  // "Tell Sunita to thank Lakshmi" asks Sunita to do the thanking: it is an instruction, not a thank-you to her.
  if (/\bto\s+thank\b/i.test(u)) return false
  const name = nameRegex(helper.name)
  let rest = name ? u.toLowerCase().replace(name, ' ') : u.toLowerCase()
  rest = rest.replace(THANKS, ' ').replace(new RegExp(roleSrc(helper), 'gi'), ' ')
  return (rest.match(/[a-z']+/g) ?? []).filter((w) => !FILLER.has(w) && !THANKS_FILLER.has(w)).length === 0
}

/** A free note in her own words: "Tell Lakshmi to", "the maid to", "Sunita akka ku" go from the front (the card starts with her name). */
function noteText(u: string, helper: Helper) {
  const name = nameRegex(helper.name, 'i')?.source ?? '(?!)'
  const who = `(?:${name}|(?:the|my|our)?\\s*(?:${roleSrc(helper)}))`
  const honor = `(?:\\s+(?:akka|didi|anna|bhaiya|amma|ji)\\b)?`
  const text = u
    .replace(/^[\s,.;-]+|[\s,.;-]+$/g, '')
    // "..., so sweep the kitchen": the joining word in front goes.
    .replace(/^(?:so|and|but|then|aur|also)\s+/i, '')
    // "make paneer tomorrow and": the joining word before the next person's part goes.
    .replace(/(?:[\s,]+(?:and|aur|so|but|then|plus))+[\s,.;-]*$/i, '')
    // "..., Sunita also": once her name is gone, a lone "also" after a comma goes too.
    .replace(new RegExp(`,\\s*(?:${name})?\\s*(?:also|too|bhi)\\s*[.!]*$`, 'i'), '')
    // "Sunita's salary is now 7000": said to her, so "your salary".
    .replace(new RegExp(`^(?:please\\s+)?${name}'s\\b`, 'i'), 'your')
    // "Can Lakshmi come early?": asked to her, so "can you come early?".
    .replace(new RegExp(`^(?:please\\s+)?(can|could|will|would)\\s+${who}${honor}\\b`, 'i'), (_, v: string) => `${v} you`)
    .replace(new RegExp(`^(?:please\\s+)?(?:(?:tell|ask|remind|request|inform)\\s+)?${who}(?:'s)?${honor}(?:\\s+(?:ko|ku|kku|ge|kitta|se)\\b)?(?:\\s+(?:bol\\s+do|bolo|bol|bata\\s+do|batao|sollunga|sollu|heli|helu)\\b)?(?:\\s+(?:to|that)\\b)?[\\s,.:;-]*`, 'i'), '')
    // "Lakshmi needs to clean the balcony": the card is to her, so "please clean the balcony".
    .replace(/^(?:needs to|need to|has to|have to)\s+/i, 'please ')
    .replace(new RegExp(`\\b${name}'s\\b`, 'gi'), 'your')
    // "my mother is coming, Sunita cook without onion": her name inside the note is already on the card.
    .replace(new RegExp(`([,.;]\\s*)${name}${honor}(?:\\s*,)?\\s+`, 'gi'), '$1')
    .trim()
  return text
}

interface Context { before?: string[]; after?: string[]; durBefore?: number }
interface Outcome { actions: Action[]; conf: number; ask: Clarification[] }

/** One clause about one helper → one action (or a question, or a plain note). */
function readUnit(u: string, helper: Helper, m: Mention, ctx: Context, first: boolean): Outcome {
  const found = findDates(u)
  let dates = found.length ? uniq(found.flatMap((d) => d.dates)) : ctx.before ?? ctx.after
  const dur = findDuration(u) ?? (first ? ctx.durBefore : undefined)
  if (dur) dates = expandDuration(dates?.[0] ?? iso(addDays(today(), 1)), dur)
  // "Lakshmi didn't come" with no day: today.
  const dateList = dates ?? [iso(PAST_ABSENT.test(u) && absentFor(u, helper) ? today() : addDays(today(), 1))]
  const guessed = !dates
  const nums = countable(u)
  const num = findNumber(nums)
  const actions: Action[] = []
  const ask: Clarification[] = []
  let conf = m.how === 'name' ? 0.95 : m.how === 'role' ? 0.88 : 0.6
  const note = (c: number) => {
    const text = noteText(u, helper)
    if (text) actions.push({ type: 'note', dates: [], noteText: text })
    conf = Math.min(conf, c)
  }

  const UNIT_AFTER = /\d\s*(?:extra\s+|more\s+)?(?:packets?|rotis?|chapatis?|clothes|litres?|liters?|kgs?|kilos?|grams?|gms?|g|ml|dozen|bottles?|cans?|pieces?|papers?|shirts?|people|guests)\b/i
  const money = Boolean(num) && !ADVANCE.test(u) && !UNIT_AFTER.test(nums) && (RUPEE.test(u) || PAY_VERB.test(u) || (num! >= 50 && /\b(?:give|giving|add)\b/i.test(u) && !/\d\s*(?:extra|more)\s+[a-z]/i.test(nums.replace(/\b(?:extra|more)\s+(?:for|to|as)\b/gi, ' '))))
  if (ADVANCE.test(u)) {
    if (num && num >= 50 && num <= 200000) actions.push({ type: 'advance', dates: [iso(today())], amount: num })
    else ask.push({ id: uid(), kind: 'amount', helperId: helper.id, text: `How much advance for ${helper.name}?`, dates: [iso(today())] })
  } else if (money && num) {
    // "2 sarees 100 rupees each": the amount is the number said with rupees, not the first number.
    const said$ = /(?:₹\s*|\brs\.?\s*)(\d[\d,]*)|\b(\d[\d,]*)\s*(?:rupees?|rupaye|rupay|rs)\b/i.exec(u)
    const amt = said$ ? Number((said$[1] ?? said$[2]).replace(/,/g, '')) : num
    // "Pay Raju 300 for the extra ironing": a payment, told to her as one; the amount is never read as clothes or packets.
    // A plain "pay Raju 300 for X" is said as a payment; anything more ("make a cake, I will give 500 for it") keeps her words, with the amount in rupees.
    const plain = new RegExp(`^\\W*(?:please\\s+)?(?:pay|give)\\s+(?:\\w+\\s+){0,2}?(?:₹|rs\\.?\\s*)?\\d[\\d,]*\\s*(?:rupees?|rs)?\\s*(?:(?:for|towards)\\b.*)?$`, 'i').test(u.trim())
    const why = /\b(?:for|towards)\b\s+(.+)$/i.exec(u.replace(/[\s,.;!?-]+$/, ''))
    const what = why ? ` for ${why[1].replace(RUPEE, '').replace(/\s+(?:de\s*do|dena|kudu\w*|kodu\w*|please)\b.*$/i, '').trim()}` : ''
    const toPay = /\badd\b.*\b(?:pay|salary)\b/i.test(u)
    const said = noteText(u, helper).replace(/(?:₹\s*|rs\.?\s*)?\b(\d[\d,]*)(?:\s*(?:rupees?|rupaye|rupay|rs)\b)?(?!\s*(?:hours?|hrs?|am|pm|days?)\b)/gi, (x, d: string) => (Number(d.replace(/,/g, '')) === amt ? `₹${amt}` : x))
    // "Add 100 to her salary from January": the month it starts is part of the promise.
    const since = /\b(?:from|starting(?:\s+from)?)\s+([^,.;!?]+?)\s*[.!]*$/i.exec(u.trim())
    actions.push({ type: 'note', dates: [], noteText: toPay ? `I am adding ₹${amt} to your pay${since ? ` from ${since[1]}` : ''}.` : plain || !said ? `I am ${PAY_VERB.test(u) ? 'paying' : 'giving'} you ₹${amt}${what}.` : said })
    conf = Math.min(conf, 0.8)
  } else if (isLeave(u, helper)) {
    // "Cancel Sunita's leave tomorrow": the ready-made "your leave is cancelled, please come as usual".
    if (NEG_LEAVE.test(u) && /^\W*(?:please\s+)?cancel\b/i.test(u) && found.length) actions.push({ type: 'note', dates: dateList, noteKey: 'leave_cancelled' })
    else if (NEG_LEAVE.test(u)) note(0.6)
    else if (absentFor(u, helper) && !LEAVE_WORD.test(ownLeaveWords(u, helper).replace(LEAVE_VERB, ' ')) && helper.pay.kind !== 'monthly') {
      // "Ramesh won't come tomorrow": no delivery that day.
      actions.push({ type: 'pause', dates: dateList })
    } else {
      actions.push({ type: 'leave', dates: dateList, paid: NO_CUT.test(u) ? true : !UNPAID.test(u) })
      if (guessed) conf = Math.min(conf, 0.75)
    }
  } else if (helper.role === 'press' && ONLY.test(u) && !/\bdry[\s-]?clean/i.test(u)) {
    actions.push({ type: 'note', dates: [], noteKey: 'only_iron', item: onlyIronItem(u, helper) })
  } else if (helper.role === 'press' && num && (GIVEN.test(u) || /clothes|kapde|thuni|batte/i.test(u))) {
    const kinds = [...nums.matchAll(/(\d+)\s*(?:shirts?|pants?|trousers?|sarees?|saris?|kurtas?|dress(?:es)?|clothes|kapde|kapda|pieces?|uniforms?|bed ?sheets?|towels?|t-?shirts?)\b/gi)]
    actions.push({ type: 'count', dates: found.length ? dateList : [iso(today())], qty: kinds.length > 1 ? kinds.reduce((a, k) => a + Number(k[1]), 0) : num })
  } else if (EXTRA.test(u) && num && !/\d\s*(?:kgs?|kilos?|grams?|gms?|g)\b/i.test(nums)) {
    actions.push({ type: 'extra', dates: dateList, qty: num, item: /roti|chapat/i.test(u) ? 'roti' : undefined })
    if (guessed) conf = Math.min(conf, 0.8)
  } else if (isPause(u, helper)) {
    actions.push({ type: 'pause', dates: dateList })
    if (guessed) conf = Math.min(conf, 0.75)
  } else if (isThanks(u, helper)) {
    actions.push({ type: 'note', dates: [], noteKey: 'thanks' })
  } else note(0.7)
  return { actions, conf, ask }
}

/** Everything said about one helper in one stretch: split into clauses when more than one thing is asked. */
function readSegment(seg: string, helper: Helper, m: Mention, ctx: Context): Outcome {
  // "Doodh ka rate kitna badha diya, 32 nahi chalega": a complaint about the price is one note, never "no milk".
  if ((helper.role === 'milkman' || helper.role === 'paper') && COMPLAINT.test(seg) && !saysStop(seg, helper)) return readUnit(seg, helper, m, ctx, true)
  // "Milk didn't come yesterday, so don't charge": one thing, the missed day.
  if ((helper.role === 'milkman' || helper.role === 'paper') && NO_CHARGE.test(seg) && absentFor(seg, helper)) return readUnit(seg, helper, m, ctx, true)
  const seps = separators(seg)
  const parts: string[] = []
  let at = 0
  for (const s of seps) {
    parts.push(seg.slice(at, s.start))
    at = s.end
  }
  parts.push(seg.slice(at))
  const units: string[] = []
  let lead = ''
  for (const p of parts.map((x) => x.trim()).filter(Boolean)) {
    const payWords = (NO_CUT.test(p) || UNPAID.test(p)) && !isLeave(p, helper) && !ADVANCE.test(p)
    // "naalaiku vara vendam, next week vaanga": "come next week" is its own line, not more days off.
    if (units.length && COME.test(p) && !NEG.test(p) && !isLeave(p, helper) && findDates(p).length) units.push(p)
    else if (units.length && (payWords || !instructionIn(p))) units[units.length - 1] += ` ${p}`
    else if (instructionIn(p)) {
      // "Please make paneer butter masala tomorrow, 2 extra rotis also": the dish is its own line, not lost in the rotis.
      if (lead && (wantsSomething(lead, helper) || (COME.test(lead) && !NEG.test(lead) && findDates(lead).length > 0))) {
        units.push(lead)
        units.push(p)
      } else units.push(`${lead} ${p}`.trim())
      lead = ''
    } else lead = `${lead} ${p}`.trim()
  }
  // One thing asked (or nothing we recognise): read the stretch as it was said.
  if (units.length <= 1) return readUnit(seg, helper, m, ctx, true)
  const out: Outcome = { actions: [], conf: 1, ask: [] }
  // "No need to come on Christmas, take a holiday": a part with no day of its own keeps the day said before it
  // (or, with none before it, the day said after it: "the cook is sick so no lunch today").
  const days = units.map((u) => { const f = findDates(u); return f.length ? uniq(f.flatMap((d) => d.dates)) : undefined })
  // Only between parts of the same kind: "2 extra packets, no milk on Friday" keeps the extra for tomorrow.
  const off = units.map((u) => isLeave(u, helper) || NEG.test(u) || AWAY.test(u))
  // A part that says nothing but a day ("cook today, Sunita no need to come") is only the day: shared, never a note of its own.
  const bare = units.map((u) => !instructionIn(u) && !saysSomething(u.toLowerCase().replace(nameRegex(helper.name) ?? /$^/, ' ').replace(new RegExp(roleSrc(helper), 'gi'), ' ')))
  let said: number | undefined
  units.forEach((u, i) => {
    const own = days[i]
    const from = said ?? days.findIndex((d, j) => j > i && Boolean(d))
    const near = from !== undefined && from >= 0 && (off[from] === off[i] || bare[from]) ? days[from] : undefined
    const r = readUnit(u, helper, m, near && !own && !findDuration(u) ? { ...ctx, before: near } : ctx, i === 0)
    if (own) said = i
    if (bare[i] && own && r.actions.every((a) => a.type === 'note')) return
    out.actions.push(...r.actions)
    out.ask.push(...r.ask)
    out.conf = Math.min(out.conf, r.conf)
  })
  // "Hindi paper band karo, sirf English wala do": a change of what comes, not a stop.
  if ((helper.role === 'paper' || helper.role === 'milkman') && ONLY.test(seg) && out.actions.some((a) => a.type === 'pause') && !AWAY.test(seg)) {
    const text = noteText(seg, helper)
    if (text) return { actions: [{ type: 'note', dates: [], noteText: text }], conf: Math.min(out.conf, 0.7), ask: out.ask }
  }
  // "We are away next week so take leave": the leave is for the days away, not a separate "tomorrow".
  const pause = out.actions.find((a) => a.type === 'pause')
  const leave = out.actions.find((a) => a.type === 'leave')
  if (pause && leave && AWAY.test(seg) && findDates(seg).length === 1 && pause.dates.length > 1 && leave.dates.length === 1 && !pause.dates.includes(leave.dates[0])) {
    leave.dates = [...pause.dates]
    out.actions = out.actions.filter((a) => a !== pause)
  }
  return out
}

/** Remove instructions the speaker took back in the same breath. */
function dropTakenBack(text: string) {
  let t = text
  for (let i = 0; i < 6; i++) {
    const m = TAKE_BACK.exec(t)
    if (!m) break
    const before = t.slice(0, m.index)
    const cut = Math.max(...[',', '.', '!', '?', ';', '।'].map((c) => before.lastIndexOf(c)))
    t = `${before.slice(0, cut < 0 ? 0 : cut + 1)} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, ' ').replace(/^[\s,.;]+/, '').trim()
  }
  return t
}

/** A stretch before an instruction that asks for something itself ("make paneer tomorrow"), not just a name, a day or "guests are coming". */
function wantsSomething(t: string, helper: Helper) {
  const name = nameRegex(helper.name)
  let rest = name ? t.toLowerCase().replace(name, ' ') : t.toLowerCase()
  for (const d of findDates(rest)) rest = rest.replace(d.text.toLowerCase(), ' ')
  return /\b(?:make|cook|prepare|clean|wash|mop|iron|bring|buy|get|keep|put|cut|fold|banao|banana|pannunga|seyyunga|maadi)\b/i.test(rest) && saysSomething(rest)
}
const QUIET = new Set([...FILLER, ...STOP, 'too', 'also', 'bhi', 'um', 'kum', 'both', 'as', 'well', 'same', 'aur', 'and', 'ka', 'ke', 'la', 'kitta', 'kku', 'for', 'with', 'her', 'him', 'them'])
/** Words after a name that ask something of her (not just "too", "akka ku", a date or a full stop). */
function saysSomething(t: string) {
  let rest = t.toLowerCase()
  for (const d of findDates(rest)) rest = rest.replace(d.text.toLowerCase(), ' ')
  return (rest.replace(DURATION_RE, ' ').match(/[a-z']{2,}/g) ?? []).some((w) => !QUIET.has(w))
}

/** The same thing said twice in one breath ("sick today so she will not come") is one card line, and a "don't come" on a day off is already said by the leave. */
function tidy(actions: Action[]): Action[] {
  const seen = new Set<string>()
  const leaveDays = new Set(actions.filter((a) => a.type === 'leave').flatMap((a) => a.dates))
  return actions.filter((a) => {
    if (a.type === 'pause' && a.dates.length && a.dates.every((d) => leaveDays.has(d))) return false
    // "Sunita is sick, she won't come for 3 days": the shorter leave inside the longer one is the same leave.
    if (a.type === 'leave' && actions.some((b) => b !== a && b.type === 'leave' && b.paid === a.paid && b.dates.length > a.dates.length && a.dates.every((d) => b.dates.includes(d)))) return false
    const key = JSON.stringify({ ...a, dates: [...a.dates].sort() })
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function parseOffline(transcript: string, helpers: Helper[]): ParseResult {
  const text = dropTakenBack(TYPOS.reduce((t, [re, w]) => t.replace(re, w), transcript.replace(/\s+/g, ' ').trim()))
  const allDates = findDates(text)
  const seps = separators(text)
  const byHelper = new Map<string, { actions: Action[]; confidence: number }>()
  const clarifications: Clarification[] = []

  const sameSentence = (a: number, b: number) => sentenceStart(text, a) === sentenceStart(text, b)
  const boundsOf = (list: Mention[], i: number) => {
    const m = list[i]
    const sStart = sentenceStart(text, m.start)
    const sEnd = sentenceEnd(text, m.end)
    const prev = list[i - 1]
    const next = list[i + 1]
    const prevEnd = prev && prev.end > sStart ? prev.end : sStart
    const limit = next && next.start < sEnd ? next.start : sEnd
    const sepBefore = [...seps].reverse().find((s) => s.end <= m.start && s.start >= prevEnd)
    const sepAfter = seps.find((s) => s.start >= m.end && s.start < limit)
    return { sStart, sEnd, prevEnd, limit, next: next && next.start < sEnd ? next : undefined, back: sepBefore ? sepBefore.end : prevEnd, sepAfter }
  }

  // "Lakshmi, wash the clothes": "clothes" is part of Lakshmi's chore, not a message for the press-wala.
  const found = findMentions(text, helpers)
  const mentions = found.filter((m, i) => {
    if (m.how !== 'role') return true
    const b = boundsOf(found, i)
    const named = found.slice(0, i).some((p) => p.end > b.sStart && p.how !== 'role' && p.helperId !== m.helperId)
    return !named || instructionIn(text.slice(b.back, b.sepAfter ? b.sepAfter.start : b.limit))
  })

  // "Everyone, we are away next week": said to nobody by name, so it is for the whole household.
  let everyone = !mentions.length && EVERYONE.test(text)
    ? helpers.map((helper) => {
        const r = readSegment(text.replace(EVERYONE, ' ').trim(), helper, { helperId: helper.id, start: 0, end: 0, how: 'role' }, {})
        // People who deliver or are paid by the piece don't take "leave": for them it means "don't come".
        const actions = r.actions.filter((a) => a.type !== 'note' || a.noteKey === 'thanks').map((a): Action => (a.type === 'leave' && helper.pay.kind !== 'monthly' ? { type: 'pause', dates: a.dates } : a))
        return { helper, actions, conf: r.conf }
      }).filter((x) => x.actions.length)
    : []
  // "Everyone, Diwali bonus 1000 each": nothing we have wording for, so everyone gets it as a note.
  if (!mentions.length && !everyone.length && EVERYONE.test(text)) {
    const said = text.replace(EVERYONE, ' ').replace(/^[\s,.;:-]+/, '').trim()
    if (said.replace(/[^\p{L}]/gu, '').length > 2) everyone = helpers.map((helper) => ({ helper, actions: [{ type: 'note', dates: [], noteText: said } as Action], conf: 0.8 }))
  }
  for (const e of everyone) byHelper.set(e.helper.id, { actions: e.actions, confidence: Math.min(e.conf, 0.85) })

  // Sentences without any helper mention → ask "who is this for?"
  const sentences = everyone.length ? [] : text.split(/(?<=[.!?।])\s+/)
  let cursor = 0
  for (const s of sentences) {
    const start = text.indexOf(s, cursor)
    cursor = start + s.length
    const has = mentions.some((m) => m.start >= start && m.start < start + s.length)
    if (!has && s.replace(/[^\p{L}\p{M}]/gu, '').length > 12 && !/^(so|ok|okay|seri|haan|accha)\b/i.test(s)) {
      // Pure context sentences like "Friday to Sunday we're out of town" are fine.
      const isContext = findDates(s).length > 0 && !isLeave(s) && !ADVANCE.test(s) && !EXTRA.test(s)
      if (!isContext) {
        clarifications.push({ id: uid(), kind: 'who', text: `Who is this for? “${s.trim()}”`, segment: s.trim(), actions: [{ type: 'note', dates: [], noteText: s.trim() }] })
      }
    }
  }

  const results = mentions.map((m, i) => {
    const helper = helpers.find((h) => h.id === m.helperId)!
    const b = boundsOf(mentions, i)
    let start = m.start
    let end = b.limit
    if (m.how === 'role') {
      // "No milk tomorrow", "6 roti extra": the instruction or the number can sit before the item word.
      // Stay inside this clause, so "no milk and no paper" gives each its own "no".
      if (b.next && b.sepAfter) end = b.sepAfter.start
      const fwd = text.slice(m.start, end)
      if (!instructionIn(fwd) || (EXTRA.test(fwd) && !findNumber(countable(fwd)))) start = b.back
    } else {
      // Indian word order puts the instruction after the name ("Raju, iron only the uniform"),
      // and speech recognition often drops full stops. So read forward from the name first,
      // and only reach back to the words before it ("two days leave for Sunita") when nothing follows.
      const lead = text.slice(b.sStart, m.start)
      const fwd = text.slice(m.start, b.limit).toLowerCase().replace(nameRegex(helper.name) ?? /$^/, ' ')
      // "Sunita make paneer and Lakshmi mop the floor": Lakshmi's own words follow her name, so Sunita's part stays Sunita's.
      if (!instructionIn(text.slice(m.start, b.limit)) && b.prevEnd > b.sStart && saysSomething(fwd)) start = Math.max(b.back, b.prevEnd)
      else if (!instructionIn(text.slice(m.start, b.limit))) {
        start = b.prevEnd
        // ... but never across "but": that belongs to the person before.
        const contrast = [...text.slice(b.prevEnd, m.start).matchAll(CONTRAST)].pop()
        if (contrast) start = b.prevEnd + contrast.index! + contrast[0].length
      }
      // "Cancel Sunita's leave", "Don't let Sunita ...": a "no" that opens the sentence belongs to the name after it.
      // "Pay Raju 300 for ...": the word that says it is money comes before the name too.
      else if (b.prevEnd === b.sStart && (NEG.test(lead) || /^\W*(?:please\s+)?(?:pay|give)\b/i.test(lead)) && lead.trim().split(/\s+/).length <= 4) start = b.sStart
    }
    const seg = text.slice(start, end)
    const before = allDates.filter((d) => d.index < start)
    const after = allDates.filter((d) => d.index >= end && d.index < b.sEnd)
    // "On Friday for three days, stop milk": the length said right after the day goes with it.
    const last = before[before.length - 1]
    const durAfterDay = last ? DUR_AFTER_DAY.exec(text.slice(last.index + last.text.length, last.index + last.text.length + 30)) : null
    // "on the 26th and 27th": days listed together count together.
    const run = (list: typeof allDates, from: number, step: 1 | -1) => {
      const out = [list[from]]
      for (let k = from + step; k >= 0 && k < list.length; k += step) {
        const [a, z] = step === 1 ? [out[out.length - 1], list[k]] : [list[k], out[out.length - 1]]
        if (!/^\s*(?:,|and|aur|&|um)?\s*$/i.test(text.slice(a.index + a.text.length, z.index))) break
        out.push(list[k])
      }
      return uniq(out.flatMap((d) => d.dates))
    }
    const ctx: Context = {
      before: last ? run(before, before.length - 1, -1) : undefined,
      after: after.length ? run(after, 0, 1) : undefined,
      durBefore: findDuration(text.slice(b.back, start)) ?? (durAfterDay ? findDuration(durAfterDay[0]) : undefined),
    }
    const r = readSegment(seg, helper, m, ctx)
    // "Sunita and Lakshmi both leave tomorrow": Sunita shares what is said to Lakshmi.
    const shares = Boolean(b.next) && CONNECT.test(text.slice(m.end, b.next!.start)) && !r.ask.length && r.actions.every((a) => a.type === 'note' && !a.noteKey)
    return { m, helper, seg, start, end, r, shares, ctx }
  })
  // "Sunita, Lakshmi won't come tomorrow, please do the dishes": Sunita is spoken to, Lakshmi is spoken about.
  // Lakshmi keeps her own first part; what follows it is for Sunita.
  for (let i = 0; i < results.length - 1; i++) {
    const cur = results[i]
    const next = results[i + 1]
    if (cur.r.actions.length || cur.r.ask.length || cur.helper.id === next.helper.id || !sameSentence(cur.m.start, next.m.start)) continue
    if (!/^[\s,]*$/.test(text.slice(cur.m.end, next.m.start)) || !STATEMENT.test(text.slice(next.m.end))) continue
    const from = next.m.end - next.start
    const cut = separators(next.seg).find((sp) => sp.start >= from)
    if (!cut) continue
    const own = next.seg.slice(0, cut.start)
    const rest = next.seg.slice(cut.end)
    if (!saysSomething(rest)) continue
    next.r = readSegment(own, next.helper, next.m, next.ctx)
    cur.r = readSegment(rest, cur.helper, cur.m, {})
    cur.shares = false
  }
  for (let i = results.length - 2; i >= 0; i--) {
    const cur = results[i]
    const next = results[i + 1]
    if (!cur.shares || !sameSentence(cur.m.start, next.m.start)) continue
    // Never share nothing, and job words ("milk and paper") share only a real instruction, not a note.
    if (!next.r.actions.length && !next.r.ask.length) continue
    if (cur.m.how === 'role' && !next.r.actions.some((a) => a.type !== 'note')) continue
    cur.r = {
      actions: next.r.actions.map((a) => ({ ...a, dates: [...a.dates] })),
      conf: Math.min(cur.m.how === 'fuzzy' ? 0.6 : 0.9, next.r.conf),
      ask: next.r.ask.map((q) => (q.kind === 'amount' ? { ...q, id: uid(), helperId: cur.helper.id, text: `How much advance for ${cur.helper.name}?` } : q)).filter((q) => q.kind === 'amount'),
    }
  }

  // "Lakshmi please come early tomorrow, Sunita also": "also" alone gives her what the person before was told.
  for (let i = 1; i < results.length; i++) {
    const cur = results[i]
    const prev = results[i - 1]
    if (cur.r.actions.length || cur.r.ask.length || !prev.r.actions.length || cur.helper.id === prev.helper.id || !sameSentence(prev.m.start, cur.m.start)) continue
    const own = text.slice(cur.m.start, cur.end).toLowerCase().replace(nameRegex(cur.helper.name) ?? /$^/, ' ')
    if (!/\b(?:also|too|bhi|kooda|koodave|um|as well|same)\b/.test(own) || saysSomething(own)) continue
    cur.r = { actions: prev.r.actions.map((a) => ({ ...a, dates: [...a.dates] })), conf: Math.min(prev.r.conf, 0.85), ask: [] }
  }

  // "Resume milk and paper": no instruction we have wording for, so both hear the whole clause as a note.
  for (let i = 1; i < results.length; i++) {
    const cur = results[i]
    const prev = results[i - 1]
    if (cur.m.how !== 'role' || prev.m.how !== 'role' || cur.r.ask.length || prev.r.ask.length) continue
    if (!sameSentence(prev.m.start, cur.m.start) || !CONNECT.test(text.slice(prev.m.end, cur.m.start))) continue
    const notesOnly = (r: Outcome) => r.actions.every((a) => a.type === 'note' && !a.noteKey)
    if (!notesOnly(prev.r) || !notesOnly(cur.r)) continue
    const clause = text.slice(prev.start, cur.end).replace(/^[\s,.;-]+|[\s,.;-]+$/g, '')
    if (!clause) continue
    for (const x of [prev, cur]) x.r = { actions: [{ type: 'note', dates: [], noteText: clause }], conf: Math.min(x.r.conf, 0.7), ask: [] }
  }

  // "Stop milk and paper": the paper shares the "stop" said for the milk.
  for (let i = 1; i < results.length; i++) {
    const cur = results[i]
    const prev = results[i - 1]
    if (cur.m.how !== 'role' || cur.r.ask.length || !cur.r.actions.every((a) => a.type === 'note' && !a.noteKey)) continue
    if (!sameSentence(prev.m.start, cur.m.start) || !CONNECT.test(text.slice(prev.m.end, cur.m.start))) continue
    const pause = prev.r.actions.filter((a) => a.type === 'pause')
    if (!pause.length) continue
    const own = findDates(cur.seg)
    cur.r = { actions: pause.map((a) => ({ ...a, dates: own.length ? uniq(own.flatMap((d) => d.dates)) : [...a.dates] })), conf: Math.min(prev.r.conf, 0.88), ask: [] }
  }

  for (const { m, helper, seg, r } of results) {
    clarifications.push(...r.ask)
    if (r.actions.length) {
      const cur = byHelper.get(helper.id)
      if (cur) {
        cur.actions.push(...r.actions)
        cur.confidence = Math.min(cur.confidence, r.conf)
      } else byHelper.set(helper.id, { actions: [...r.actions], confidence: r.conf })
    }
    if (m.how === 'fuzzy' && (r.actions.length || r.ask.length)) {
      clarifications.push({ id: uid(), kind: 'who', text: `Did you mean ${helper.name}?`, guessId: helper.id, segment: seg.trim(), actions: [] })
    }
  }

  for (const v of byHelper.values()) v.actions = tidy(v.actions)
  const drafts: Draft[] = [...byHelper.entries()].map(([helperId, v]) => {
    const h = helpers.find((x) => x.id === helperId)!
    const templ = v.actions.every(canTemplate)
    return {
      helperId,
      actions: v.actions,
      en: composeMessage(h, v.actions, 'en'),
      native: templ ? composeMessage(h, v.actions, h.lang) : '',
      confidence: v.confidence,
      translated: templ ? 'template' : 'none',
    }
  })

  return { drafts, clarifications }
}

function sentenceStart(text: string, pos: number) {
  const before = text.slice(0, pos)
  const i = Math.max(before.lastIndexOf('. '), before.lastIndexOf('? '), before.lastIndexOf('! '), before.lastIndexOf('। '))
  return i < 0 ? 0 : i + 2
}
function sentenceEnd(text: string, pos: number) {
  const rest = text.slice(pos)
  const m = rest.search(/[.?!।](\s|$)/)
  return m < 0 ? text.length : pos + m + 1
}

/* ---------------- Helper replies (offline) ---------------- */

const SHOP_ITEMS: [RegExp, string][] = [
  [/\bgas\b|cylinder|गैस|গ্যাস|ଗ୍ୟାସ|கேஸ்|గ్యాస్|সিলিন্ডার|ಗ್ಯಾಸ್/i, 'Gas cylinder'],
  [/\batta\b|आटा|আটা|ଅଟା|மாவு|పిండి/i, 'Atta'],
  [/\boil\b|tel\b|तेल|তেল|ତେଲ|எண்ணெய்|నూనె/i, 'Cooking oil'],
  [/\brice\b|chawal|चावल|চাল|ଚାଉଳ|அரிசி|బియ్యం/i, 'Rice'],
  [/\bsugar\b|cheeni|चीनी|চিনি|ଚିନି|சர்க்கரை|చక్కెర/i, 'Sugar'],
  [/\bdahi\b|curd|दही|দই|ଦହି|தயிர்|పెరుగు/i, 'Curd'],
  [/\bsoap\b|sabun|साबुन|সাবান|ସାବୁନ|சோப்பு|సబ్బు/i, 'Soap'],
  [/\bonions?\b|pyaz|प्याज|পেঁয়াজ|ପିଆଜ|வெங்காயம்|ఉల్లి/i, 'Onions'],
  [/\btomato(es)?\b|टमाटर|টমেটো|ଟମାଟୋ|தக்காளி|టమాటా/i, 'Tomatoes'],
  [/\bdish ?wash|vim\b|बर्तन साबुन/i, 'Dishwash liquid'],
]
const FINISHED = /போச்சு|khatam|khatm|\bover\b|finished|empty|shesh|theernthu|theernduchu|aayiduchu|ayipoyindi|खत्म|ख़त्म|শেষ|ଶେଷ|தீர்ந்து|முடிஞ்சு|అయిపోయింది|নেই|नहीं है|ନାହିଁ|ಮುಗಿದಿದೆ|ಮುಗಿತು|ಖಾಲಿ/i
const R_ADV = /advance|udhaar|udhar|एडवांस|उधार|অ্যাডভান্স|ধার|ଆଡଭାନ୍ସ|அட்வான்ஸ்|అడ్వాన్స్|ಅಡ್ವಾನ್ಸ್|ಮುಂಗಡ/i
const R_LEAVE = /\bleave\b|chutti|छुट्टी|नहीं आ|nahi aa|ছুটি|আসতে পারব না|ଛୁଟି|ଆସିପାରିବି ନାହିଁ|லீவு|வர முடியாது|సెలవు|రాలేను|ರಜೆ|ಬರಲು ಆಗಲ್ಲ|ಬರೋಕೆ ಆಗಲ್ಲ/i
const R_CLOTHES = /clothes|kapde|कपड़े|কাপড়|ଲୁଗା|துணி|బట్టలు|ಬಟ್ಟೆ/i
const R_RATE = /\brate\b|\bprice\b|रेट|दाम|দাম|ଦାମ|விலை|ధర|ಬೆಲೆ/i

export function replyChips(text: string, helper: Helper) {
  const chips: import('./types').Chip[] = []
  const found = findDates(text)
  // Money and counts: never a number that was a length of time, a date or a clock time.
  const num = findNumber(countable(text))
  if (FINISHED.test(text) || /lagbe|chahiye|vendum|kavali|चाहिए|লাগবে|ଦରକାର|வேணும்|కావాలి|ಬೇಕು/i.test(text)) {
    for (const [re, name] of SHOP_ITEMS) if (re.test(text)) chips.push({ id: uid(), kind: 'shopping', label: `Add ${name.toLowerCase()} to shopping list`, item: name })
  }
  if (R_ADV.test(text)) {
    chips.push(num && num >= 50 ? { id: uid(), kind: 'advance', label: `Approve ₹${num} advance`, amount: num } : { id: uid(), kind: 'advance', label: 'Advance requested - set amount', amount: 0 })
  }
  if (R_LEAVE.test(text.replace(LEAVE_VERB, ' '))) {
    const days = findDuration(text)
    const first = found.length ? [...new Set(found.flatMap((x) => x.dates))].sort() : [iso(addDays(today(), 1))]
    const dates = days ? expandDuration(first[0], days) : first
    chips.push({ id: uid(), kind: 'leave', label: `Approve leave (${dates.length} day${dates.length > 1 ? 's' : ''})`, dates })
  }
  if (R_CLOTHES.test(text) && num && helper.role === 'press') {
    chips.push({ id: uid(), kind: 'count', label: `Log ${num} clothes today`, qty: num, dates: [iso(today())] })
  }
  if (R_RATE.test(text) && num && helper.pay.kind !== 'monthly') {
    chips.push({ id: uid(), kind: 'rate', label: `Update rate to ₹${num}`, amount: num })
  }
  return chips
}
