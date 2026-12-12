import type { CSSProperties } from 'react'
import type { Action, Helper, Lang, Role } from './types'
import { addDays, fromIso, iso, isContiguous, today } from './dates'

export const LANGS: Record<Lang, { name: string; native: string; bcp: string; font: string }> = {
  en: { name: 'English', native: 'English', bcp: 'en-IN', font: '' },
  hi: { name: 'Hindi', native: 'हिन्दी', bcp: 'hi-IN', font: "'Noto Sans Devanagari Variable', 'Noto Sans Devanagari'" },
  bn: { name: 'Bengali', native: 'বাংলা', bcp: 'bn-IN', font: "'Noto Sans Bengali Variable', 'Noto Sans Bengali'" },
  or: { name: 'Odia', native: 'ଓଡ଼ିଆ', bcp: 'or-IN', font: "'Noto Sans Oriya Variable', 'Noto Sans Oriya'" },
  ta: { name: 'Tamil', native: 'தமிழ்', bcp: 'ta-IN', font: "'Noto Sans Tamil Variable', 'Noto Sans Tamil'" },
  te: { name: 'Telugu', native: 'తెలుగు', bcp: 'te-IN', font: "'Noto Sans Telugu Variable', 'Noto Sans Telugu'" },
  kn: { name: 'Kannada', native: 'ಕನ್ನಡ', bcp: 'kn-IN', font: "'Noto Sans Kannada Variable', 'Noto Sans Kannada'" },
}

export const ROLES: Record<Role, { label: string; emoji: string }> = {
  cook: { label: 'Cook', emoji: '🍳' },
  maid: { label: 'House help', emoji: '🧹' },
  milkman: { label: 'Milkman', emoji: '🥛' },
  paper: { label: 'Newspaper', emoji: '📰' },
  press: { label: 'Press-wala', emoji: '👔' },
  driver: { label: 'Driver', emoji: '🚗' },
  other: { label: 'Helper', emoji: '🙂' },
}

const WD: Record<Lang, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
  or: ['ରବିବାର', 'ସୋମବାର', 'ମଙ୍ଗଳବାର', 'ବୁଧବାର', 'ଗୁରୁବାର', 'ଶୁକ୍ରବାର', 'ଶନିବାର'],
  ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'],
  te: ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం'],
  kn: ['ಭಾನುವಾರ', 'ಸೋಮವಾರ', 'ಮಂಗಳವಾರ', 'ಬುಧವಾರ', 'ಗುರುವಾರ', 'ಶುಕ್ರವಾರ', 'ಶನಿವಾರ'],
}

const REL: Record<Lang, [string, string]> = {
  en: ['today', 'tomorrow'],
  hi: ['आज', 'कल'],
  bn: ['আজ', 'কাল'],
  or: ['ଆଜି', 'କାଲି'],
  ta: ['இன்று', 'நாளை'],
  te: ['ఈరోజు', 'రేపు'],
  kn: ['ಇವತ್ತು', 'ನಾಳೆ'],
}

// Kannada joins "from" and "until" onto the day word, and the join depends on the word.
const KN_FROM: Record<string, string> = { 'ಇವತ್ತು': 'ಇವತ್ತಿನಿಂದ', 'ನಾಳೆ': 'ನಾಳೆಯಿಂದ' }
const KN_TILL: Record<string, string> = { 'ಇವತ್ತು': 'ಇವತ್ತಿನವರೆಗೆ', 'ನಾಳೆ': 'ನಾಳೆಯವರೆಗೆ' }

const RANGE: Record<Lang, (a: string, b: string) => string> = {
  en: (a, b) => `${a} to ${b}`,
  hi: (a, b) => `${a} से ${b} तक`,
  bn: (a, b) => `${a} থেকে ${b} পর্যন্ত`,
  or: (a, b) => `${a}${/\d$/.test(a) ? ' ' : ''}ରୁ ${b} ପର୍ଯ୍ୟନ୍ତ`,
  ta: (a, b) => `${a} முதல் ${b} வரை`,
  te: (a, b) => `${a} నుండి ${b} వరకు`,
  kn: (a, b) => `${KN_FROM[a] ?? (/\d$/.test(a) ? `${a} ರಿಂದ` : `${a}ದಿಂದ`)} ${KN_TILL[b] ?? (/\d$/.test(b) ? `${b} ರವರೆಗೆ` : `${b}ದವರೆಗೆ`)}`,
}

function dayWord(s: string, lang: Lang) {
  if (s === iso(today())) return REL[lang][0]
  if (s === iso(addDays(today(), 1))) return REL[lang][1]
  const d = fromIso(s)
  // More than a week away (or already past), the weekday alone could mean the wrong week: add the date.
  const far = d.getTime() - today().getTime() > 7 * 86400000 || d < today()
  return far ? `${WD[lang][d.getDay()]} ${d.getDate()}` : WD[lang][d.getDay()]
}

/** English days as the cards say them: "on Friday", "from tomorrow to Sunday". */
export function enDates(dates: string[]) {
  if (!dates.length) return ''
  const w = (x: string) => dayWord(x, 'en')
  const on = (x: string) => (/today|tomorrow/.test(w(x)) ? w(x) : `on ${w(x)}`)
  if (dates.length === 1) return on(dates[0])
  if (dates.length === 2) return `${on(dates[0])} and ${w(dates[1])}`
  if (isContiguous(dates)) return `from ${w(dates[0])} to ${w(dates[dates.length - 1])}`
  return `${on(dates[0])}, ${dates.slice(1, -1).map(w).join(', ')} and ${w(dates[dates.length - 1])}`
}

export function datesIn(dates: string[], lang: Lang) {
  if (!dates.length) return ''
  if (dates.length === 1) return dayWord(dates[0], lang)
  if (isContiguous(dates)) return RANGE[lang](dayWord(dates[0], lang), dayWord(dates[dates.length - 1], lang))
  return dates.map((d) => dayWord(d, lang)).join(', ')
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

type ItemKey = 'milk' | 'paper' | 'roti' | 'clothes' | 'packet'
const ITEMS: Record<ItemKey, Record<Lang, string>> = {
  milk: { en: 'milk', hi: 'दूध', bn: 'দুধ', or: 'ଦୁଧ', ta: 'பால்', te: 'పాలు', kn: 'ಹಾಲು' },
  paper: { en: 'newspaper', hi: 'अखबार', bn: 'খবরের কাগজ', or: 'ଖବରକାଗଜ', ta: 'பேப்பர்', te: 'పేపర్', kn: 'ಪೇಪರ್' },
  roti: { en: 'rotis', hi: 'रोटी', bn: 'রুটি', or: 'ରୁଟି', ta: 'சப்பாத்தி', te: 'చపాతీలు', kn: 'ಚಪಾತಿ' },
  clothes: { en: 'clothes', hi: 'कपड़े', bn: 'কাপড়', or: 'ଲୁଗା', ta: 'துணி', te: 'బట్టలు', kn: 'ಬಟ್ಟೆ' },
  packet: { en: 'packets', hi: 'पैकेट', bn: 'প্যাকেট', or: 'ପ୍ୟାକେଟ', ta: 'பாக்கெட்', te: 'ప్యాకెట్లు', kn: 'ಪ್ಯಾಕೆಟ್' },
}

function itemFor(role: Role, item?: string): ItemKey | undefined {
  if (item && item in ITEMS) return item as ItemKey
  if (role === 'milkman') return 'milk'
  if (role === 'paper') return 'paper'
  if (role === 'press') return 'clothes'
  return undefined
}

/** Clothes words in the helper's own script ("school uniform" -> "ସ୍କୁଲ ୟୁନିଫର୍ମ"); other words stay as said. */
const CLOTHES: [RegExp, Record<Exclude<Lang, 'en'>, string>][] = [
  [/^schools?$/, { hi: 'स्कूल', bn: 'স্কুল', or: 'ସ୍କୁଲ', ta: 'ஸ்கூல்', te: 'స్కూల్', kn: 'ಸ್ಕೂಲ್' }],
  [/^uniforms?$/, { hi: 'यूनिफॉर्म', bn: 'ইউনিফর্ম', or: 'ୟୁନିଫର୍ମ', ta: 'யூனிஃபார்ம்', te: 'యూనిఫాం', kn: 'ಯುನಿಫಾರ್ಮ್' }],
  [/^shirts?$/, { hi: 'शर्ट', bn: 'শার্ট', or: 'ସାର୍ଟ', ta: 'சட்டை', te: 'చొక్కా', kn: 'ಶರ್ಟ್' }],
  [/^(?:sarees?|saris?)$/, { hi: 'साड़ी', bn: 'শাড়ি', or: 'ଶାଢ଼ୀ', ta: 'புடவை', te: 'చీర', kn: 'ಸೀರೆ' }],
  [/^(?:pants?|trousers?)$/, { hi: 'पैंट', bn: 'প্যান্ট', or: 'ପ୍ୟାଣ୍ଟ', ta: 'பேண்ட்', te: 'ప్యాంట్', kn: 'ಪ್ಯಾಂಟ್' }],
  [/^kurtas?$/, { hi: 'कुर्ता', bn: 'কুর্তা', or: 'କୁର୍ତ୍ତା', ta: 'குர்தா', te: 'కుర్తా', kn: 'ಕುರ್ತಾ' }],
  [/^(?:bedsheets?|sheets?)$/, { hi: 'चादर', bn: 'চাদর', or: 'ଚାଦର', ta: 'பெட்ஷீட்', te: 'బెడ్‌షీట్', kn: 'ಬೆಡ್‌ಶೀಟ್' }],
  [/^office$/, { hi: 'ऑफिस', bn: 'অফিস', or: 'ଅଫିସ', ta: 'ஆபீஸ்', te: 'ఆఫీస్', kn: 'ಆಫೀಸ್' }],
  [/^dress(?:es)?$/, { hi: 'ड्रेस', bn: 'ড্রেস', or: 'ଡ୍ରେସ', ta: 'டிரஸ்', te: 'డ్రెస్', kn: 'ಡ್ರೆಸ್' }],
]
export function localItem(item: string, lang: Lang) {
  if (lang === 'en') return item
  return item.split(/\s+/).map((w) => CLOTHES.find(([re]) => re.test(w.toLowerCase()))?.[1][lang] ?? w).join(' ')
}

/** Render one structured action as a sentence in the given language. */
export function actionSentence(a: Action, h: Helper, lang: Lang): string {
  const d = datesIn(a.dates, lang)
  const e = enDates(a.dates)
  const item = itemFor(h.role, a.item)
  const it = item ? ITEMS[item][lang] : ''
  const q = a.qty ?? 1
  switch (a.type) {
    case 'pause':
      if (item) {
        return {
          en: `No ${it} needed ${e}.`,
          hi: `${d} ${it} मत देना।`,
          bn: `${d} ${it} দিও না।`,
          or: `${d} ${it} ଦିଅନ୍ତୁ ନାହିଁ।`,
          ta: `${d} ${it} வேண்டாம்.`,
          te: `${d} ${it} వద్దు.`,
          kn: `${d} ${it} ಬೇಡ.`,
        }[lang]
      }
      return {
        en: `No need to come ${e}.`,
        hi: `${d} आने की ज़रूरत नहीं है।`,
        bn: `${d} আসার দরকার নেই।`,
        or: `${d} ଆସିବା ଦରକାର ନାହିଁ।`,
        ta: `${d} வர வேண்டாம்.`,
        te: `${d} రావద్దు.`,
        kn: `${d} ಬರುವ ಅಗತ್ಯ ಇಲ್ಲ.`,
      }[lang]
    case 'leave':
      return a.paid !== false
        ? {
            en: `You have paid leave ${e} - no salary cut.`,
            hi: `${d} आपकी छुट्टी है, पैसे नहीं कटेंगे।`,
            bn: `${d} আপনার ছুটি, টাকা কাটা হবে না।`,
            or: `${d} ଆପଣଙ୍କ ଛୁଟି, ଟଙ୍କା କଟିବ ନାହିଁ।`,
            ta: `${d} உங்களுக்கு லீவு, சம்பளம் பிடிக்க மாட்டோம்.`,
            te: `${d} మీకు సెలవు, జీతం కట్ అవ్వదు.`,
            kn: `${d} ನಿಮಗೆ ರಜೆ, ಸಂಬಳ ಕಡಿತ ಇಲ್ಲ.`,
          }[lang]
        : {
            // Unpaid leave says so plainly, in the same words the paid one uses for "no cut".
            en: `Leave noted ${e} - unpaid.`,
            hi: `${d} छुट्टी लिख ली है, पैसे कटेंगे।`,
            bn: `${d} ছুটি লিখে রাখা হলো, টাকা কাটা হবে।`,
            or: `${d} ଛୁଟି ଲେଖି ରଖାଗଲା, ଟଙ୍କା କଟିବ।`,
            ta: `${d} லீவு குறிச்சு வச்சாச்சு, சம்பளம் பிடிப்போம்.`,
            te: `${d} సెలవు రాసుకున్నాం, జీతం కట్ అవుతుంది.`,
            kn: `${d} ರಜೆ ಬರೆದುಕೊಂಡಿದ್ದೇವೆ, ಸಂಬಳ ಕಡಿತ ಆಗುತ್ತೆ.`,
          }[lang]
    case 'extra': {
      const make = h.role === 'cook'
      const label = it || ITEMS.packet[lang]
      return {
        // An item the wording does not know ("rice") is kept as it was said, in English.
        en: `${make ? 'Please make ' : ''}${q} extra ${it || a.item || label} ${e}.`,
        hi: `${d} ${q} ${label} ज़्यादा ${make ? 'बनाना' : 'देना'}।`,
        bn: `${d} ${q}টা ${label} বেশি ${make ? 'বানিও' : 'দিও'}।`,
        or: `${d} ${q}ଟି ${label} ଅଧିକ ${make ? 'ବନାନ୍ତୁ' : 'ଦିଅନ୍ତୁ'}।`,
        ta: `${d} ${q} ${label} எக்ஸ்ட்ரா ${make ? 'செய்யுங்க' : 'குடுங்க'}.`,
        te: `${d} ${q} ${label} ఎక్స్ట్రా ${make ? 'చేయండి' : 'ఇవ్వండి'}.`,
        kn: `${d} ${q} ${label} ಜಾಸ್ತಿ ${make ? 'ಮಾಡಿ' : 'ಕೊಡಿ'}.`,
      }[lang]
    }
    case 'count':
      return {
        en: `${q} clothes given ${e}.`,
        hi: `${d} ${q} कपड़े दिए।`,
        bn: `${d} ${q}টা কাপড় দেওয়া হলো।`,
        or: `${d} ${q}ଟି ଲୁଗା ଦିଆଗଲା।`,
        ta: `${d} ${q} துணி குடுத்தோம்.`,
        te: `${d} ${q} బట్టలు ఇచ్చాము.`,
        kn: `${d} ${q} ಬಟ್ಟೆ ಕೊಟ್ಟಿದ್ದೇವೆ.`,
      }[lang]
    case 'advance':
      return {
        en: `₹${a.amount} advance noted.`,
        hi: `₹${a.amount} एडवांस लिख लिया है।`,
        bn: `₹${a.amount} অ্যাডভান্স লিখে রাখা হলো।`,
        or: `₹${a.amount} ଆଡଭାନ୍ସ ଲେଖି ରଖାଗଲା।`,
        ta: `₹${a.amount} அட்வான்ஸ் எழுதி வச்சாச்சு.`,
        te: `₹${a.amount} అడ్వాన్స్ రాసుకున్నాం.`,
        kn: `₹${a.amount} ಅಡ್ವಾನ್ಸ್ ಬರೆದುಕೊಂಡಿದ್ದೇವೆ.`,
      }[lang]
    case 'note':
      if (a.noteKey === 'guests') {
        const n = a.qty
        return {
          en: `Guests are coming ${e}${n ? `, ${n} people` : ''}. Please cook a little more.`,
          hi: `${d} मेहमान आ रहे हैं${n ? `, ${n} लोग` : ''}। थोड़ा ज़्यादा खाना बनाना।`,
          bn: `${d} অতিথি আসছেন${n ? `, ${n} জন` : ''}। একটু বেশি রান্না করবে।`,
          or: `${d} ଅତିଥି ଆସୁଛନ୍ତି${n ? `, ${n} ଜଣ` : ''}। ଟିକେ ଅଧିକ ରାନ୍ଧନ୍ତୁ।`,
          ta: `${d} விருந்தாளிங்க வர்றாங்க${n ? `, ${n} பேர்` : ''}. கொஞ்சம் அதிகமா சமைங்க.`,
          te: `${d} అతిథులు వస్తున్నారు${n ? `, ${n} మంది` : ''}. కొంచెం ఎక్కువ వండండి.`,
          kn: `${d} ಅತಿಥಿಗಳು ಬರುತ್ತಿದ್ದಾರೆ${n ? `, ${n} ಜನ` : ''}. ಸ್ವಲ್ಪ ಜಾಸ್ತಿ ಅಡುಗೆ ಮಾಡಿ.`,
        }[lang]
      }
      if (a.noteKey === 'leave_cancelled') {
        return {
          en: `Your leave ${e} is cancelled. Please come as usual.`,
          hi: `${d} की छुट्टी रद्द है। रोज़ की तरह आना।`,
          bn: `${d} ছুটি বাতিল। রোজের মতো আসবেন।`,
          or: `${d} ଛୁଟି ବାତିଲ। ସବୁଦିନ ପରି ଆସନ୍ତୁ।`,
          ta: `${d} லீவு கேன்சல். வழக்கம் போல வாங்க.`,
          te: `${d} సెలవు రద్దు. ఎప్పటిలాగే రండి.`,
          kn: `${d} ರಜೆ ರದ್ದು. ಎಂದಿನಂತೆ ಬನ್ನಿ.`,
        }[lang]
      }
      if (a.noteKey === 'intro') {
        return {
          en: 'From today I will send you messages through Unisay, read aloud in your language. You can reply by voice any time. If you don\'t want this, just tell me.',
          hi: 'आज से आपको Unisay पर आपकी भाषा में संदेश मिलेंगे, पढ़कर सुनाए जाएँगे। आप कभी भी बोलकर जवाब दे सकते हैं। अगर आप यह नहीं चाहते, तो बस बता दीजिए।',
          bn: 'আজ থেকে Unisay-এ আপনার ভাষায় বার্তা পাবেন, পড়ে শোনানো হবে। যেকোনো সময় বলে উত্তর দিতে পারেন। না চাইলে শুধু জানিয়ে দিন।',
          or: 'ଆଜିଠାରୁ Unisay ରେ ଆପଣଙ୍କ ଭାଷାରେ ବାର୍ତ୍ତା ପାଇବେ, ପଢ଼ି ଶୁଣାଯିବ। ଯେକୌଣସି ସମୟରେ କହି ଉତ୍ତର ଦେଇପାରିବେ। ନ ଚାହିଁଲେ କେବଳ କୁହନ୍ତୁ।',
          ta: 'இன்னையில இருந்து Unisay மூலமா உங்க மொழியில மெசேஜ் வரும், படிச்சுக் காட்டும். எப்போ வேணும்னாலும் பேசி பதில் சொல்லலாம். வேண்டாம்னா சொல்லிடுங்க.',
          te: 'ఈరోజు నుండి Unisay ద్వారా మీ భాషలో మెసేజ్‌లు వస్తాయి, చదివి వినిపిస్తాయి. ఎప్పుడైనా మాట్లాడి జవాబు ఇవ్వొచ్చు. వద్దనుకుంటే చెప్పండి.',
          kn: 'ಇವತ್ತಿನಿಂದ Unisay ಮೂಲಕ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮೆಸೇಜ್ ಬರುತ್ತೆ, ಓದಿ ಕೇಳಿಸುತ್ತೆ. ಯಾವಾಗ ಬೇಕಾದರೂ ಮಾತಾಡಿ ಉತ್ತರ ಕೊಡಬಹುದು. ಬೇಡ ಅಂದ್ರೆ ಹೇಳಿ.',
        }[lang]
      }
      if (a.noteKey === 'thanks') {
        return {
          en: 'Thank you for your work. It means a lot to us.',
          hi: 'आपके काम के लिए धन्यवाद। हमें बहुत अच्छा लगा।',
          bn: 'আপনার কাজের জন্য ধন্যবাদ। আমাদের খুব ভালো লেগেছে।',
          or: 'ଆପଣଙ୍କ କାମ ପାଇଁ ଧନ୍ୟବାଦ। ଆମକୁ ବହୁତ ଭଲ ଲାଗିଲା।',
          ta: 'உங்க வேலைக்கு நன்றி. எங்களுக்கு ரொம்ப சந்தோஷம்.',
          te: 'మీ పనికి ధన్యవాదాలు. మాకు చాలా సంతోషం.',
          kn: 'ನಿಮ್ಮ ಕೆಲಸಕ್ಕೆ ಧನ್ಯವಾದಗಳು. ನಮಗೆ ತುಂಬಾ ಸಂತೋಷ.',
        }[lang]
      }
      if (a.noteKey === 'only_iron') {
        const x = a.item ? localItem(a.item, lang) : 'these clothes'
        return {
          en: a.item ? `Iron only the ${x}.` : 'Iron only these clothes.',
          hi: `सिर्फ़ ${x} प्रेस करना।`,
          bn: `শুধু ${x} ইস্ত্রি করবে।`,
          or: `କେବଳ ${x} ଇସ୍ତ୍ରି କରନ୍ତୁ।`,
          ta: `${x} மட்டும் இஸ்திரி பண்ணுங்க.`,
          te: `${x} మాత్రమే ఇస్త్రీ చేయండి.`,
          kn: `${x} ಮಾತ್ರ ಇಸ್ತ್ರಿ ಮಾಡಿ.`,
        }[lang]
      }
      return lang === 'en' ? cap(a.noteText || '') : ''
  }
}

export function canTemplate(a: Action) {
  return a.type !== 'note' || Boolean(a.noteKey)
}

export function composeMessage(h: Helper, actions: Action[], lang: Lang) {
  const body = actions.map((a) => actionSentence(a, h, lang)).filter(Boolean).join(' ')
  const first = lang === 'en' && !/^(I |I'|₹)/.test(body) ? body.charAt(0).toLowerCase() + body.slice(1) : body
  return `${h.name}, ${first}`
}

export const UI: Record<Lang, { listen: string; reply: string; hisaab: string; received: string; listening: string; from: string; noMsgs: string; tapStop: string; ok: string }> = {
  en: { listen: 'Listen', reply: 'Hold to reply', hisaab: 'My hisaab', received: 'Message received.', listening: 'Listening…', from: 'Messages from home', noMsgs: 'No messages yet', tapStop: 'Tap to send', ok: 'Okay' },
  hi: { listen: 'सुनें', reply: 'बोलकर जवाब दें', hisaab: 'मेरा हिसाब', received: 'संदेश मिल गया।', listening: 'सुन रहे हैं…', from: 'घर से संदेश', noMsgs: 'अभी कोई संदेश नहीं', tapStop: 'भेजने के लिए दबाएँ', ok: 'ठीक है' },
  bn: { listen: 'শুনুন', reply: 'বলে উত্তর দিন', hisaab: 'আমার হিসাব', received: 'বার্তা পৌঁছে গেছে।', listening: 'শুনছি…', from: 'বাড়ি থেকে বার্তা', noMsgs: 'এখনও কোনো বার্তা নেই', tapStop: 'পাঠাতে চাপুন', ok: 'ঠিক আছে' },
  or: { listen: 'ଶୁଣନ୍ତୁ', reply: 'କହି ଉତ୍ତର ଦିଅନ୍ତୁ', hisaab: 'ମୋ ହିସାବ', received: 'ବାର୍ତ୍ତା ମିଳିଗଲା।', listening: 'ଶୁଣୁଛି…', from: 'ଘରୁ ବାର୍ତ୍ତା', noMsgs: 'ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ବାର୍ତ୍ତା ନାହିଁ', tapStop: 'ପଠାଇବାକୁ ଦବାନ୍ତୁ', ok: 'ଠିକ ଅଛି' },
  ta: { listen: 'கேளுங்க', reply: 'பேசி பதில் சொல்லுங்க', hisaab: 'என் கணக்கு', received: 'செய்தி கிடைச்சுது.', listening: 'கேட்டுக்கிட்டு இருக்கு…', from: 'வீட்டிலிருந்து செய்திகள்', noMsgs: 'இன்னும் செய்தி இல்லை', tapStop: 'அனுப்ப அழுத்துங்க', ok: 'சரி' },
  te: { listen: 'వినండి', reply: 'మాట్లాడి జవాబు ఇవ్వండి', hisaab: 'నా లెక్క', received: 'సందేశం అందింది.', listening: 'వింటున్నాం…', from: 'ఇంటి నుండి సందేశాలు', noMsgs: 'ఇంకా సందేశాలు లేవు', tapStop: 'పంపడానికి నొక్కండి', ok: 'సరే' },
  kn: { listen: 'ಕೇಳಿ', reply: 'ಮಾತಾಡಿ ಉತ್ತರ ಕೊಡಿ', hisaab: 'ನನ್ನ ಲೆಕ್ಕ', received: 'ಸಂದೇಶ ಸಿಕ್ಕಿತು.', listening: 'ಕೇಳುತ್ತಿದ್ದೇವೆ…', from: 'ಮನೆಯಿಂದ ಸಂದೇಶ', noMsgs: 'ಇನ್ನೂ ಸಂದೇಶ ಇಲ್ಲ', tapStop: 'ಕಳುಹಿಸಲು ಒತ್ತಿ', ok: 'ಸರಿ' },
}

/** Month-end voice bill. */
export function billSentence(h: Helper, lang: Lang, work: number, advance: number, total: number) {
  const kind = h.pay.kind
  // What is counted. A unit with a checked translation is translated (packets, papers, clothes);
  // any other unit ("litres", "cans", "washes") is said as it was typed, the same as the slip row.
  const unit = h.pay.kind === 'monthly' ? '' : (h.pay.unit ?? '').trim()
  const known = kind === 'perUnit' ? (h.role === 'paper' || /^(news)?papers?$/i.test(unit) ? 'paper' : !unit || /^packets?$/i.test(unit) ? 'packet' : null) : !unit || /^cloth(e?s)?$/i.test(unit) ? 'clothes' : null
  const each = (l: Lang) => (known ? ITEMS[known][l] : unit)
  const typed = `${work} ${unit}`
  const item = known === 'clothes'
  const workTxt = {
    en: kind === 'monthly' ? `${work} days worked` : `${work} ${unit || each('en')}`,
    hi: kind === 'monthly' ? `${work} दिन काम` : kind === 'perUnit' ? `${work} ${each('hi')}` : item ? `${work} कपड़े` : typed,
    bn: kind === 'monthly' ? `${work} দিন কাজ` : kind === 'perUnit' ? `${work} ${each('bn')}` : item ? `${work}টা কাপড়` : typed,
    or: kind === 'monthly' ? `${work} ଦିନ କାମ` : kind === 'perUnit' ? `${work} ${each('or')}` : item ? `${work}ଟି ଲୁଗା` : typed,
    ta: kind === 'monthly' ? `${work} நாள் வேலை` : kind === 'perUnit' ? `${work} ${each('ta')}` : item ? `${work} துணி` : typed,
    te: kind === 'monthly' ? `${work} రోజులు పని` : kind === 'perUnit' ? `${work} ${each('te')}` : item ? `${work} బట్టలు` : typed,
    kn: kind === 'monthly' ? `${work} ದಿನ ಕೆಲಸ` : kind === 'perUnit' ? `${work} ${each('kn')}` : item ? `${work} ಬಟ್ಟೆ` : typed,
  }[lang]
  const adv = advance
    ? {
        en: `, minus ₹${advance} advance`,
        hi: `, ₹${advance} एडवांस कटा`,
        bn: `, ₹${advance} অ্যাডভান্স বাদ`,
        or: `, ₹${advance} ଆଡଭାନ୍ସ କଟା`,
        ta: `, ₹${advance} அட்வான்ஸ் கழிச்சு`,
        te: `, ₹${advance} అడ్వాన్స్ తీసివేసి`,
        kn: `, ₹${advance} ಅಡ್ವಾನ್ಸ್ ಕಳೆದು`,
      }[lang]
    : ''
  const t = total.toLocaleString('en-IN')
  return {
    en: `${h.name}, this month ${workTxt}${adv}. Total ₹${t}.`,
    hi: `${h.name}, इस महीने ${workTxt}${adv}। कुल ₹${t}।`,
    bn: `${h.name}, এই মাসে ${workTxt}${adv}। মোট ₹${t}।`,
    or: `${h.name}, ଏହି ମାସରେ ${workTxt}${adv}। ମୋଟ ₹${t}।`,
    ta: `${h.name}, இந்த மாசம் ${workTxt}${adv}. மொத்தம் ₹${t}.`,
    te: `${h.name}, ఈ నెల ${workTxt}${adv}. మొత్తం ₹${t}.`,
    kn: `${h.name}, ಈ ತಿಂಗಳು ${workTxt}${adv}. ಒಟ್ಟು ₹${t}.`,
  }[lang]
}

export function langStyle(lang: Lang): CSSProperties {
  return LANGS[lang].font ? { fontFamily: `'Google Sans Variable', ${LANGS[lang].font}, var(--font, sans-serif)` } : {}
}
