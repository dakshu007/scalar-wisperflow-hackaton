/**
 * The words on the main buttons, in the app language chosen in Settings (English, Tamil or Hindi).
 * Only what a parent in Easy mode needs to read: the rest of the app stays in English for now.
 * Accessibility labels stay in English so screen readers and tests keep working.
 */
import { getPrefs, usePrefs, type AppLang } from './prefs'

const T = {
  home: { en: 'Home', ta: 'முகப்பு', hi: 'होम' },
  people: { en: 'People', ta: 'ஆட்கள்', hi: 'लोग' },
  ledger: { en: 'Ledger', ta: 'கணக்கு', hi: 'हिसाब' },
  ask: { en: 'Ask', ta: 'கேள்', hi: 'पूछें' },
  tapSpeak: { en: 'Tap and speak', ta: 'தொட்டுப் பேசுங்க', hi: 'दबाकर बोलिए' },
  sayWho: { en: 'Say who helps at home', ta: 'யார் உதவுறாங்கனு சொல்லுங்க', hi: 'बताइए कौन मदद करता है' },
  understanding: { en: 'Understanding…', ta: 'புரிஞ்சுக்கிறேன்…', hi: 'समझ रहे हैं…' },
  listening: { en: 'Listening…', ta: 'கேட்கிறேன்…', hi: 'सुन रहे हैं…' },
  tellHome: { en: 'Tell your home…', ta: 'சொல்லுங்க…', hi: 'कहिए…' },
  whoHelps: { en: 'Who helps at home?', ta: 'யார் உதவுறாங்க?', hi: 'कौन मदद करता है?' },
  talk: { en: 'Talk', ta: 'பேசு', hi: 'बोलें' },
  review: { en: 'Review', ta: 'சரிபாருங்க', hi: 'जाँच लें' },
  send: { en: 'Send', ta: 'அனுப்பு', hi: 'भेजें' },
  done: { en: 'Done', ta: 'சரி', hi: 'ठीक है' },
  askHome: { en: 'Ask your home', ta: 'வீட்டைப் பற்றி கேளுங்க', hi: 'घर के बारे में पूछिए' },
  morning: { en: 'Good morning', ta: 'காலை வணக்கம்', hi: 'सुप्रभात' },
  afternoon: { en: 'Good afternoon', ta: 'மதிய வணக்கம்', hi: 'नमस्ते' },
  evening: { en: 'Good evening', ta: 'மாலை வணக்கம்', hi: 'शुभ संध्या' },
} satisfies Record<string, Record<AppLang, string>>

export type TextKey = keyof typeof T

export const tr = (k: TextKey, lang: AppLang = getPrefs().appLang) => T[k][lang] ?? T[k].en

/** "Send to 4" in the chosen language. */
export const sendTo = (n: number, lang: AppLang = getPrefs().appLang) =>
  lang === 'ta' ? `${n} பேருக்கு அனுப்பு` : lang === 'hi' ? `${n} को भेजें` : `Send to ${n}`

export function greetingIn(lang: AppLang = getPrefs().appLang) {
  const h = new Date().getHours()
  return tr(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening', lang)
}

/** In a component: re-renders when the app language changes. */
export function useTr() {
  const { appLang } = usePrefs()
  return (k: TextKey) => tr(k, appLang)
}
