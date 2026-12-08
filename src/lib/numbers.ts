/** Normalise Indic digits to ASCII. */
export function asciiDigits(s: string) {
  const blocks = [0x0966, 0x09e6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6] // Devanagari, Bengali, Odia, Tamil, Telugu, Kannada
  return s.replace(/[०-९০-৯୦-୯௦-௯౦-౯೦-೯]/g, (ch) => {
    const c = ch.charCodeAt(0)
    for (const b of blocks) if (c >= b && c <= b + 9) return String(c - b)
    return ch
  })
}

const HI_UNIT: Record<string, number> = { ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7, aath: 8, nau: 9, das: 10 }
const HI_TAIL: Record<string, number> = { pachas: 50, pachaas: 50, pachis: 25, pachees: 25 }
// Tamil and Kannada counting words, used before "aayiram / saavira" (thousand) and "nooru" (hundred).
const SOUTH_UNIT: Record<string, number> = {
  oru: 1, onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7, ettu: 8, onbadhu: 9, pathu: 10,
  ondu: 1, eradu: 2, mooru: 3, naalku: 4, aidu: 5, elu: 7, entu: 8, ombattu: 9, hattu: 10,
}
const EN_ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
}
const EN_TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
const EN_MULT: Record<string, number> = { hundred: 100, thousand: 1000, lakh: 100000, lakhs: 100000 }
const HI = Object.keys(HI_UNIT).join('|')
const SOUTH = Object.keys(SOUTH_UNIT).join('|')
const unit = (w: string, table: Record<string, number>) => (/^\d+$/.test(w) ? Number(w) : table[w.toLowerCase()])

/** English amounts said in words: "thirty five hundred", "forty five thousand", "three hundred and twenty", "2 hundred". */
function english(t: string): number | undefined {
  const words = t.toLowerCase().match(/[a-z]+|\d+(?:\.\d+)?/g) ?? []
  const isNum = (w: string) => w in EN_ONES || w in EN_TENS || /^\d+$/.test(w)
  for (let i = 0; i < words.length; i++) {
    // A run starts at a number word, or at "a / an" or a bare multiplier ("a hundred", "hundred").
    const lead = words[i]
    if (!(isNum(lead) || lead in EN_MULT || ((lead === 'a' || lead === 'an') && words[i + 1] in EN_MULT))) continue
    let total = 0
    let cur = lead === 'a' || lead === 'an' ? 1 : 0
    let seenMult = false
    let j = lead === 'a' || lead === 'an' ? i + 1 : i
    for (; j < words.length; j++) {
      const w = words[j]
      if (w in EN_ONES) cur += EN_ONES[w]
      else if (w in EN_TENS) cur += EN_TENS[w]
      else if (/^\d+$/.test(w)) cur += Number(w)
      else if (w === 'hundred') { cur = (cur || 1) * 100; seenMult = true }
      else if (w in EN_MULT) { total += (cur || 1) * EN_MULT[w]; cur = 0; seenMult = true }
      else if (w === 'and' && seenMult && j + 1 < words.length && (words[j + 1] in EN_ONES || words[j + 1] in EN_TENS)) continue
      else break
    }
    if (seenMult) return total + cur
    i = Math.max(i, j - 1)
  }
  return undefined
}

/** Spoken money amounts built from parts: "paanch hazaar", "saade teen sau", "rendu aayiram", "fifteen hundred". */
function compound(t: string): number | undefined {
  let m = t.match(/\b(dedh|dhai)\s*hazaa?r\b/i)
  if (m) return /dedh/i.test(m[1]) ? 1500 : 2500
  m = t.match(new RegExp(`\\b(saa?de\\s+)?(${HI}|\\d+)\\s*hazaa?r(?:\\s+(${HI})\\s*sau\\b)?`, 'i'))
  if (m) return unit(m[2], HI_UNIT) * 1000 + (m[1] ? 500 : 0) + (m[3] ? unit(m[3], HI_UNIT) * 100 : 0)
  m = t.match(/\b(dedh|dhai)\s*sau\b/i)
  if (m) return /dedh/i.test(m[1]) ? 150 : 250
  m = t.match(new RegExp(`\\b(saa?de\\s+)?(${HI})\\s*sau\\b(?:\\s+(${Object.keys(HI_TAIL).join('|')})\\b)?`, 'i'))
  if (m) return unit(m[2], HI_UNIT) * 100 + (m[1] ? 50 : 0) + (m[3] ? HI_TAIL[m[3].toLowerCase()] : 0)
  m = t.match(new RegExp(`\\b(${SOUTH}|\\d+)\\s*(?:aayiram|saa?vira)\\b`, 'i'))
  if (m) return unit(m[1], SOUTH_UNIT) * 1000
  m = t.match(new RegExp(`\\b(${SOUTH})\\s*noo?ru\\b`, 'i'))
  if (m) return unit(m[1], SOUTH_UNIT) * 100
  const en = english(t)
  if (en) return en
  m = t.match(/\b(\d+(?:\.\d+)?)\s*k\b/i)
  if (m) return Math.round(Number(m[1]) * 1000)
  return undefined
}

const WORDS: [RegExp, number][] = [
  // Tamil / Tanglish and Kannada / Kanglish
  [/\baayiram\b|ஆயிரம்/i, 1000],
  [/\bsaa?vira\b|ಸಾವಿರ/i, 1000],
  [/\bain?noo?ru\b|ஐநூறு|ಐನೂರು/i, 500],
  [/\bnaanoo?ru\b|நானூறு/i, 400],
  [/\bmunnoo?ru\b|முன்னூறு/i, 300],
  [/\biranoo?ru\b|\birunoo?ru\b|\binnoo?ru\b|இருநூறு/i, 200],
  [/\bnoo?ru\b|நூறு|ನೂರು/i, 100],
]

const SMALL: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, chhe: 6, saat: 7, aath: 8, das: 10,
  oru: 1, onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7, ettu: 8, pathu: 10,
  ondu: 1, eradu: 2, mooru: 3, naalku: 4, aidu: 5, hattu: 10,
}

// "do" is two in Hindi and a verb in English: count it only in front of a thing.
const DO_TWO = /\bdo\s+(?=packets?|rotis?|chapat|litres?|liters?|kapd[ae]|pieces?|clothes|bottles?|kilos?|kg\b|extra|din\b|papers?|shirts?|sarees?)/i
const SMALL_RE = /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|ek|teen|chaar|char|paanch|chhe|saat|aath|das|oru|onnu|rendu|moonu|naalu|anju|aaru|ezhu|ettu|pathu|ondu|eradu|mooru|naalku|aidu|hattu)\b/

/** First money-ish or count number in text, with Hinglish, Tanglish and Kanglish number words. */
export function findNumber(text: string): number | undefined {
  const t = asciiDigits(text).replace(/(\d),(\d)/g, '$1$2')
  const c = compound(t)
  if (c) return c
  for (const [re, n] of WORDS) if (re.test(t)) return n
  const d = t.match(/(?:₹|rs\.?\s*|rupees?\s*)?(\d+(?:\.\d+)?)/i)
  if (d) return Number(d[1])
  const w = t.toLowerCase().match(SMALL_RE)
  const two = DO_TWO.exec(t)
  if (w && two) return (w.index ?? 0) < two.index ? SMALL[w[1]] : 2
  if (w) return SMALL[w[1]]
  if (two) return 2
  return undefined
}
