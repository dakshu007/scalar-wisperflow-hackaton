/**
 * "Her door": one link a helper keeps on WhatsApp. She opens it any time and tells the
 * home something first, without waiting for a note: by speaking, or with one of six
 * picture buttons (no reading needed, each is read aloud before it is sent). Her message
 * goes to the employer on WhatsApp, in her language with the English next to it.
 * Like the listen page, everything is inside the link: no account, no server.
 */
import type { Helper, Lang } from './types'
import { getState } from './store'
import { site, waNumber } from './whatsapp'

export interface Door { n: string; l: Lang; f?: string; /** employer's WhatsApp digits */ r?: string }

const LANG_CODES: Lang[] = ['en', 'hi', 'bn', 'or', 'ta', 'te', 'kn']

export function encodeDoor(d: Door): string {
  const bytes = new TextEncoder().encode(JSON.stringify(d))
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeDoor(hash: string): Door | null {
  try {
    const b64 = hash.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/')
    if (!b64) return null
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Door
    if (!d || typeof d !== 'object' || !LANG_CODES.includes(d.l)) return null
    return {
      n: typeof d.n === 'string' ? d.n.slice(0, 60) : '',
      l: d.l,
      f: typeof d.f === 'string' ? d.f.slice(0, 60) : undefined,
      r: typeof d.r === 'string' && /^\d{11,15}$/.test(d.r) ? d.r : undefined,
    }
  } catch {
    return null
  }
}

/** The six things a helper most often needs to say first. Wording written by AI: ask a speaker to read it. */
export const DOOR_SAYS: { key: string; emoji: string; text: Record<Lang, string> }[] = [
  { key: 'sick', emoji: '🤒', text: {
    en: 'I am not well today. I cannot come.',
    hi: 'आज तबीयत ठीक नहीं है। आना नहीं हो पाएगा।',
    bn: 'আজ আমার শরীর ভালো নেই। আসতে পারব না।',
    or: 'ଆଜି ମୋ ଦେହ ଭଲ ନାହିଁ। ଆସିପାରିବି ନାହିଁ।',
    ta: 'இன்னைக்கு உடம்பு சரியில்ல. வர முடியாது.',
    te: 'ఈరోజు ఒంట్లో బాగాలేదు. రాలేను.',
    kn: 'ಇವತ್ತು ಮೈ ಹುಷಾರಿಲ್ಲ. ಬರೋಕೆ ಆಗಲ್ಲ.',
  } },
  { key: 'late', emoji: '⏰', text: {
    en: 'I will come late today.',
    hi: 'आज आने में देर होगी।',
    bn: 'আজ আসতে দেরি হবে।',
    or: 'ଆଜି ଆସିବାକୁ ଡେରି ହେବ।',
    ta: 'இன்னைக்கு வர லேட் ஆகும்.',
    te: 'ఈరోజు రావడం ఆలస్యం అవుతుంది.',
    kn: 'ಇವತ್ತು ಬರೋದು ತಡ ಆಗುತ್ತೆ.',
  } },
  { key: 'leave', emoji: '🏠', text: {
    en: 'I need leave tomorrow.',
    hi: 'कल छुट्टी चाहिए।',
    bn: 'কাল ছুটি চাই।',
    or: 'କାଲି ଛୁଟି ଦରକାର।',
    ta: 'நாளைக்கு லீவு வேணும்.',
    te: 'రేపు సెలవు కావాలి.',
    kn: 'ನಾಳೆ ರಜೆ ಬೇಕು.',
  } },
  { key: 'advance', emoji: '💵', text: {
    en: 'I need an advance.',
    hi: 'मुझे एडवांस चाहिए।',
    bn: 'আমার অ্যাডভান্স দরকার।',
    or: 'ମୋତେ ଆଡଭାନ୍ସ ଦରକାର।',
    ta: 'எனக்கு அட்வான்ஸ் வேணும்.',
    te: 'నాకు అడ్వాన్స్ కావాలి.',
    kn: 'ನನಗೆ ಅಡ್ವಾನ್ಸ್ ಬೇಕು.',
  } },
  { key: 'call', emoji: '📞', text: {
    en: 'Please call me.',
    hi: 'कृपया मुझे फ़ोन कीजिए।',
    bn: 'দয়া করে আমাকে ফোন করুন।',
    or: 'ଦୟାକରି ମୋତେ ଫୋନ କରନ୍ତୁ।',
    ta: 'தயவு செஞ்சு எனக்கு போன் பண்ணுங்க.',
    te: 'దయచేసి నాకు ఫోన్ చేయండి.',
    kn: 'ದಯವಿಟ್ಟು ನನಗೆ ಫೋನ್ ಮಾಡಿ.',
  } },
  { key: 'done', emoji: '✅', text: {
    en: 'Today\'s work is done.',
    hi: 'आज का काम हो गया।',
    bn: 'আজকের কাজ হয়ে গেছে।',
    or: 'ଆଜିର କାମ ସରିଗଲା।',
    ta: 'இன்னைக்கு வேலை முடிஞ்சுது.',
    te: 'ఈరోజు పని అయిపోయింది.',
    kn: 'ಇವತ್ತಿನ ಕೆಲಸ ಮುಗೀತು.',
  } },
]

export const DOOR_UI: Record<Lang, { title: string; invite: string }> = {
  en: { title: 'Tell the home', invite: 'Tap this link any time you want to tell me something.' },
  hi: { title: 'घर को बताइए', invite: 'जब भी मुझे कुछ बताना हो, यह लिंक दबाइए।' },
  bn: { title: 'বাড়িতে জানান', invite: 'আমাকে কিছু জানাতে চাইলে যেকোনো সময় এই লিঙ্কে চাপ দিন।' },
  or: { title: 'ଘରକୁ ଜଣାନ୍ତୁ', invite: 'ମୋତେ କିଛି କହିବାକୁ ଥିଲେ ଯେକୌଣସି ସମୟରେ ଏହି ଲିଙ୍କ ଟିପନ୍ତୁ।' },
  ta: { title: 'வீட்டுக்கு சொல்லுங்க', invite: 'என்கிட்ட ஏதாவது சொல்லணும்னா எப்போ வேணும்னாலும் இந்த லிங்க்க தொடுங்க.' },
  te: { title: 'ఇంటికి చెప్పండి', invite: 'నాకు ఏదైనా చెప్పాలంటే ఎప్పుడైనా ఈ లింక్ నొక్కండి.' },
  kn: { title: 'ಮನೆಗೆ ಹೇಳಿ', invite: 'ನನಗೆ ಏನಾದರೂ ಹೇಳಬೇಕಾದರೆ ಯಾವಾಗ ಬೇಕಾದರೂ ಈ ಲಿಂಕ್ ಒತ್ತಿ.' },
}

/** What reaches the employer on WhatsApp: her language first, the English right under it. */
export const doorMessage = (key: string, l: Lang) => {
  const s = DOOR_SAYS.find((x) => x.key === key)
  if (!s) return ''
  return l === 'en' ? `${s.emoji} ${s.text.en}` : `${s.emoji} ${s.text[l]}\n(${s.text.en})`
}

export function doorLink(helper: Helper): string {
  const { employerName, phone } = getState().settings
  const from = employerName.trim()
  const reply = waNumber(phone)
  return `${site()}d/#${encodeDoor({ n: helper.name, l: helper.lang, ...(from ? { f: from } : {}), ...(reply ? { r: reply } : {}) })}`
}

/** The WhatsApp message that hands her the link, in her language. */
export const doorWaText = (helper: Helper) => `${helper.name}, ${DOOR_UI[helper.lang].invite}\n\n🚪 ${doorLink(helper)}`
