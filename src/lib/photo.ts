/**
 * Photo to notes. A school circular, a bill, a note stuck on the fridge, a shopping list in someone's handwriting:
 * the employer takes a photo in the Ask tab, Claude reads it and prepares the notes. The photo is made small
 * on the phone first, is sent only to Claude with that one question, and is not kept afterwards.
 */
export interface Photo { data: string; type: 'image/jpeg' }

const LONG_EDGE = 1568

/** The longest side brought down to what Claude reads well, keeping the shape. */
export function fitSize(w: number, h: number, max = LONG_EDGE): { w: number; h: number } {
  if (!(w > 0) || !(h > 0)) return { w: 0, h: 0 }
  const k = Math.min(1, max / Math.max(w, h))
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) }
}

export async function photoForClaude(file: Blob): Promise<Photo> {
  if (!/^image\//.test(file.type) && file.type !== '') throw new Error('That is not a photo.')
  if (file.size > 30_000_000) throw new Error('That photo is too large.')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('That photo could not be opened.'))
      el.src = url
    })
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight)
    if (!w || !h) throw new Error('That photo could not be opened.')
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('That photo could not be opened.')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(img, 0, 0, w, h)
    const data = canvas.toDataURL('image/jpeg', 0.85).split(',')[1] ?? ''
    if (data.length < 100) throw new Error('That photo could not be opened.')
    return { data, type: 'image/jpeg' }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** What Claude is asked when a photo comes with no words, or with a few. */
export const PHOTO_ASK = 'Read this photo. Tell me in one or two short lines what it says. If any of my helpers must do something because of it, prepare their notes. If it lists things to buy, add them to the shopping list.'
