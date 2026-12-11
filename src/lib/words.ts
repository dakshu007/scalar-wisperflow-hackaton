/**
 * One word a day. The employer learns one everyday word of each helper's language:
 * a small thing that changes how a home sounds. Fourteen words, a new one each day.
 * Written by AI, simple and common; a speaker should still read them once.
 */
import type { Lang } from './types'

export const WORD_MEANS = ['hello', 'thank you', 'water', 'food', 'today', 'tomorrow', 'good', 'home', 'milk', 'how are you?', 'okay', 'a day off', 'money', 'tea']

/** [in her script, how to say it] in the order of WORD_MEANS. */
export const WORDS: Partial<Record<Lang, [string, string][]>> = {
  hi: [['नमस्ते', 'namaste'], ['धन्यवाद', 'dhanyavaad'], ['पानी', 'paani'], ['खाना', 'khaana'], ['आज', 'aaj'], ['कल', 'kal'], ['अच्छा', 'achchha'], ['घर', 'ghar'], ['दूध', 'doodh'], ['कैसे हैं?', 'kaise hain?'], ['ठीक है', 'theek hai'], ['छुट्टी', 'chhutti'], ['पैसा', 'paisa'], ['चाय', 'chai']],
  bn: [['নমস্কার', 'nomoshkar'], ['ধন্যবাদ', 'dhonnobad'], ['জল', 'jol'], ['খাবার', 'khabar'], ['আজ', 'aaj'], ['কাল', 'kaal'], ['ভালো', 'bhalo'], ['বাড়ি', 'bari'], ['দুধ', 'dudh'], ['কেমন আছেন?', 'kemon achhen?'], ['ঠিক আছে', 'thik achhe'], ['ছুটি', 'chhuti'], ['টাকা', 'taka'], ['চা', 'cha']],
  or: [['ନମସ୍କାର', 'namaskar'], ['ଧନ୍ୟବାଦ', 'dhanyabad'], ['ପାଣି', 'pani'], ['ଖାଇବା', 'khaiba'], ['ଆଜି', 'aaji'], ['କାଲି', 'kali'], ['ଭଲ', 'bhala'], ['ଘର', 'ghara'], ['କ୍ଷୀର', 'khira'], ['କେମିତି ଅଛନ୍ତି?', 'kemiti achhanti?'], ['ଠିକ ଅଛି', 'thik achhi'], ['ଛୁଟି', 'chhuti'], ['ଟଙ୍କା', 'tanka'], ['ଚା', 'cha']],
  ta: [['வணக்கம்', 'vanakkam'], ['நன்றி', 'nandri'], ['தண்ணீர்', 'thanneer'], ['சாப்பாடு', 'saappaadu'], ['இன்று', 'indru'], ['நாளை', 'naalai'], ['நல்லது', 'nalladhu'], ['வீடு', 'veedu'], ['பால்', 'paal'], ['எப்படி இருக்கீங்க?', 'eppadi irukkeenga?'], ['சரி', 'sari'], ['லீவு', 'leevu'], ['பணம்', 'panam'], ['டீ', 'tea']],
  te: [['నమస్కారం', 'namaskaram'], ['ధన్యవాదాలు', 'dhanyavaadaalu'], ['నీళ్ళు', 'neellu'], ['భోజనం', 'bhojanam'], ['ఈరోజు', 'eeroju'], ['రేపు', 'repu'], ['మంచిది', 'manchidi'], ['ఇల్లు', 'illu'], ['పాలు', 'paalu'], ['ఎలా ఉన్నారు?', 'ela unnaru?'], ['సరే', 'sare'], ['సెలవు', 'selavu'], ['డబ్బు', 'dabbu'], ['టీ', 'tea']],
  kn: [['ನಮಸ್ಕಾರ', 'namaskara'], ['ಧನ್ಯವಾದ', 'dhanyavaada'], ['ನೀರು', 'neeru'], ['ಊಟ', 'oota'], ['ಇವತ್ತು', 'ivattu'], ['ನಾಳೆ', 'naale'], ['ಒಳ್ಳೆಯದು', 'olleyadu'], ['ಮನೆ', 'mane'], ['ಹಾಲು', 'haalu'], ['ಹೇಗಿದ್ದೀರಾ?', 'hegiddeera?'], ['ಸರಿ', 'sari'], ['ರಜೆ', 'raje'], ['ದುಡ್ಡು', 'duddu'], ['ಟೀ', 'tea']],
}

export interface DayWord { native: string; say: string; means: string }

/** Today's word in a language (the same for the whole day), or null for English. */
export function wordOfDay(lang: Lang, now = new Date()): DayWord | null {
  const words = WORDS[lang]
  if (!words) return null
  const day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000)
  const i = ((day % words.length) + words.length) % words.length
  return { native: words[i][0], say: words[i][1], means: WORD_MEANS[i] }
}
