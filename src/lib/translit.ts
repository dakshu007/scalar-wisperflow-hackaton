/**
 * A rough Latin spelling for a word written in Devanagari (Hindi), Tamil or Kannada,
 * so "சுனிதா", "सुनीता" and "ಸುನಿತಾ" can be matched to "Sunita". Only used to find
 * names: the result is compared with a little tolerance, never shown to anyone.
 */
type Table = { cons: Record<string, string>; signs: Record<string, string>; vowels: Record<string, string>; virama: string; nasal: string[] }

const DEVANAGARI: Table = {
  cons: {
    क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
    त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh',
    स: 's', ह: 'h', ळ: 'l', क़: 'k', ख़: 'kh', ग़: 'g', ज़: 'z', ड़: 'd', ढ़: 'dh', फ़: 'f', य़: 'y',
  },
  signs: { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॅ': 'e', 'ॉ': 'o' },
  vowels: { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au' },
  virama: '्',
  nasal: ['ं', 'ँ'],
}

const TAMIL: Table = {
  cons: {
    க: 'k', ங: 'n', ச: 's', ஞ: 'n', ட: 't', ண: 'n', த: 't', ந: 'n', ப: 'p', ம: 'm', ய: 'y', ர: 'r', ல: 'l', வ: 'v', ழ: 'l', ள: 'l',
    ற: 'r', ன: 'n', ஜ: 'j', ஷ: 'sh', ஸ: 's', ஹ: 'h',
  },
  signs: { 'ா': 'a', 'ி': 'i', 'ீ': 'i', 'ு': 'u', 'ூ': 'u', 'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o', 'ௌ': 'au' },
  vowels: { அ: 'a', ஆ: 'a', இ: 'i', ஈ: 'i', உ: 'u', ஊ: 'u', எ: 'e', ஏ: 'e', ஐ: 'ai', ஒ: 'o', ஓ: 'o', ஔ: 'au' },
  virama: '்',
  nasal: [],
}

const KANNADA: Table = {
  cons: {
    ಕ: 'k', ಖ: 'kh', ಗ: 'g', ಘ: 'gh', ಙ: 'n', ಚ: 'ch', ಛ: 'chh', ಜ: 'j', ಝ: 'jh', ಞ: 'n', ಟ: 't', ಠ: 'th', ಡ: 'd', ಢ: 'dh', ಣ: 'n',
    ತ: 't', ಥ: 'th', ದ: 'd', ಧ: 'dh', ನ: 'n', ಪ: 'p', ಫ: 'ph', ಬ: 'b', ಭ: 'bh', ಮ: 'm', ಯ: 'y', ರ: 'r', ಲ: 'l', ವ: 'v', ಶ: 'sh', ಷ: 'sh',
    ಸ: 's', ಹ: 'h', ಳ: 'l',
  },
  signs: { 'ಾ': 'a', 'ಿ': 'i', 'ೀ': 'i', 'ು': 'u', 'ೂ': 'u', 'ೃ': 'ru', 'ೆ': 'e', 'ೇ': 'e', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'o', 'ೌ': 'au' },
  vowels: { ಅ: 'a', ಆ: 'a', ಇ: 'i', ಈ: 'i', ಉ: 'u', ಊ: 'u', ಋ: 'ru', ಎ: 'e', ಏ: 'e', ಐ: 'ai', ಒ: 'o', ಓ: 'o', ಔ: 'au' },
  virama: '್',
  nasal: ['ಂ'],
}

function tableFor(ch: string): Table | null {
  const c = ch.codePointAt(0) ?? 0
  if (c >= 0x0900 && c <= 0x097f) return DEVANAGARI
  if (c >= 0x0b80 && c <= 0x0bff) return TAMIL
  if (c >= 0x0c80 && c <= 0x0cff) return KANNADA
  return null
}

/** Words written in Devanagari, Tamil or Kannada, with where they start in the text. */
export const NATIVE_WORD = /[ऀ-ॿ஀-௿ಀ-೿]+/g

export function toLatin(word: string): string {
  const chars = [...word.normalize('NFC')]
  let out = ''
  let inherent = false // the last letter ended on an unwritten "a"
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const t = tableFor(ch)
    if (!t) continue
    if (t.cons[ch] !== undefined) {
      // Devanagari nukta letters come as base + ़
      let base = t.cons[ch]
      if (chars[i + 1] === '़') { i++; base = { k: 'k', kh: 'kh', g: 'g', j: 'z', d: 'd', dh: 'dh', ph: 'f', y: 'y' }[base] ?? base }
      const next = chars[i + 1]
      if (next === t.virama) { out += base; i++; inherent = false; continue }
      if (next !== undefined && t.signs[next] !== undefined) { out += base + t.signs[next]; i++; inherent = false; continue }
      out += `${base}a`
      inherent = true
      continue
    }
    if (t.vowels[ch] !== undefined) { out += t.vowels[ch]; inherent = false; continue }
    if (t.nasal.includes(ch)) { out += 'n'; inherent = false }
  }
  // Hindi and Kannada names usually drop (or soften) an unwritten last "a": रमेश is Ramesh, but सुनीता keeps its written "a".
  return (inherent ? out.slice(0, -1) : out).toLowerCase()
}

/**
 * The same sounds written in Devanagari, for a phone that has a Hindi voice but no voice
 * for the note's language (Odia is the common case). Bengali, Odia, Tamil, Telugu and
 * Kannada letters sit at the same place in their Unicode blocks as the Devanagari letter
 * for the same sound, so one shift carries most of the note over. The Hindi voice then
 * reads the helper's own words with a Hindi accent, instead of staying silent.
 * Only for the device voice: the text on screen stays in the helper's script.
 */
const BLOCKS: [start: number, end: number][] = [[0x0980, 0x09ff], [0x0b00, 0x0b7f], [0x0b80, 0x0bff], [0x0c00, 0x0c7f], [0x0c80, 0x0cff]]

// Letters that do not land on the right Devanagari letter by shifting alone (keyed by the shifted code).
const FIX: Record<number, string> = {
  0x094e: 'त्', // Bengali khanda ta
  0x0970: 'र', 0x0971: 'व', // Assamese ra / wa, Odia wa
  0x090e: 'ए', 0x0912: 'ओ', 0x0946: 'े', 0x094a: 'ो', // southern short e / o: Hindi has only the long ones
  0x0929: 'न', 0x0931: 'र', 0x0934: 'ळ', // Tamil na, ra, zha
  0x095f: 'य', // Bengali / Odia ya
  0x0955: '', 0x0956: '', 0x0957: '', // length marks (only seen in decomposed text)
}

export function toDevanagari(text: string): string {
  let out = ''
  for (const ch of text.normalize('NFC')) {
    const c = ch.codePointAt(0) ?? 0
    const block = BLOCKS.find(([a, b]) => c >= a && c <= b)
    if (!block) { out += ch; continue }
    const d = 0x0900 + (c - block[0])
    if (FIX[d] !== undefined) { out += FIX[d]; continue }
    // Letters, vowel signs, virama, nukta letters and digits; anything else in the block (currency signs, fractions) is dropped.
    const known = (d >= 0x0901 && d <= 0x0939) || (d >= 0x093c && d <= 0x094d) || (d >= 0x0958 && d <= 0x0963) || (d >= 0x0966 && d <= 0x096f)
    if (known) out += String.fromCodePoint(d)
  }
  // Bengali য় arrives as ya + a dot (normalising splits it): Hindi has no such letter, plain ya is the sound.
  return out.replace(/\u092f\u093c/g, '\u092f')
}
