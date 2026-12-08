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
const EN_UNIT: Record<string, number> = {
  a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, 'twenty five': 25,
}
const HI = Object.keys(HI_UNIT).join('|')
const EN = Object.keys(EN_UNIT).sort((a, b) => b.length - a.length).join('|')
const unit = (w: string, table: Record<string, number>) => (/^\d+$/.test(w) ? Number(w) : table[w.toLowerCase().replace(/\s+/g, ' ')])

/** Spoken money amounts built from parts: "paanch hazaar", "saade teen sau", "fifteen hundred", "two thousand five hundred". */
function compound(t: string): number | undefined {
  let m = t.match(/\b(dedh|dhai)\s*hazaa?r\b/i)
  if (m) return /dedh/i.test(m[1]) ? 1500 : 2500
  m = t.match(new RegExp(`\\b(saa?de\\s+)?(${HI}|\\d+)\\s*hazaa?r(?:\\s+(${HI})\\s*(?:sau|so)\\b)?`, 'i'))
  if (m) return unit(m[2], HI_UNIT) * 1000 + (m[1] ? 500 : 0) + (m[3] ? unit(m[3], HI_UNIT) * 100 : 0)
  m = t.match(/\b(dedh|dhai)\s*(sau|so)\b/i)
  if (m) return /dedh/i.test(m[1]) ? 150 : 250
  m = t.match(new RegExp(`\\b(saa?de\\s+)?(${HI})\\s*(?:sau|so)\\b`, 'i'))
  if (m) return unit(m[2], HI_UNIT) * 100 + (m[1] ? 50 : 0)
  m = t.match(new RegExp(`\\b(${EN}|\\d+)\\s*thousand(?:\\s+(?:and\\s+)?(${EN})\\s*hundred)?\\b`, 'i'))
  if (m) return unit(m[1], EN_UNIT) * 1000 + (m[2] ? unit(m[2], EN_UNIT) * 100 : 0)
  m = t.match(new RegExp(`\\b(${EN})\\s*hundred(?:\\s+(?:and\\s+)?fifty)?\\b`, 'i'))
  if (m) return unit(m[1], EN_UNIT) * 100 + (/fifty/i.test(m[0]) ? 50 : 0)
  m = t.match(/\b(\d+(?:\.\d+)?)\s*k\b/i)
  if (m) return Math.round(Number(m[1]) * 1000)
  return undefined
}

const WORDS: [RegExp, number][] = [
  // Tamil / Tanglish and Kannada / Kanglish
  [/\b(oru\s*)?aayiram\b|ஆயிரம்/i, 1000],
  [/\b(ondu\s*)?saa?vira\b|ಸಾವಿರ/i, 1000],
  [/\bain?noo?ru\b|\baidu\s*noo?ru\b|ஐநூறு|ಐನೂರು/i, 500],
  [/\bnaanoo?ru\b|நானூறு/i, 400],
  [/\bmunnoo?ru\b|முன்னூறு/i, 300],
  [/\biranoo?ru\b|\birunoo?ru\b|\binnoo?ru\b|இருநூறு/i, 200],
  [/\bnoo?ru\b|நூறு|ನೂರು/i, 100],
  // English
  [/\bhundred\b/i, 100],
]

const SMALL: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, chhe: 6, saat: 7, aath: 8, das: 10,
  oru: 1, onnu: 1, rendu: 2, moonu: 3, naalu: 4, anju: 5, aaru: 6, ezhu: 7, ettu: 8, pathu: 10,
  ondu: 1, eradu: 2, mooru: 3, naalku: 4, aidu: 5, hattu: 10,
}

/** First money-ish or count number in text, with Hinglish/Tanglish number words. */
export function findNumber(text: string): number | undefined {
  const t = asciiDigits(text).replace(/(\d),(\d)/g, '$1$2')
  const c = compound(t)
  if (c) return c
  for (const [re, n] of WORDS) if (re.test(t)) return n
  const d = t.match(/(?:₹|rs\.?\s*|rupees?\s*)?(\d+(?:\.\d+)?)/i)
  if (d) return Number(d[1])
  const w = t.toLowerCase().match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|ek|do|teen|chaar|char|paanch|chhe|saat|aath|das|oru|onnu|rendu|moonu|naalu|anju|aaru|ezhu|ettu|pathu|ondu|eradu|mooru|naalku|aidu|hattu)\b/)
  if (w) return SMALL[w[1]]
  return undefined
}
