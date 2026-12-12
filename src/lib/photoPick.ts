/**
 * A face for a person (or for you): pick a picture, cut it to a small square and keep it as a JPEG.
 * About 10 KB a face, so a household of photos fits easily in the phone's storage.
 */

/** The size the face is kept at (enough for the 88 px avatar on a sharp phone screen). */
const SIDE = 192

/** Reads one picture into a small square face. Null when nothing was picked or it could not be read. */
export function pickPhoto(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.style.display = 'none'
    let done = false
    const finish = (v: string | null) => {
      if (done) return
      done = true
      input.remove()
      resolve(v)
    }
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) return finish(null)
      faceFrom(file).then(finish, () => finish(null))
    }
    // Some browsers fire "cancel" when the picker is closed with nothing chosen.
    input.addEventListener('cancel', () => finish(null))
    document.body.appendChild(input)
    input.click()
  })
}

/** Centre-crops a picture to a square and shrinks it to a small JPEG data URL. */
export async function faceFrom(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => bad(new Error('That picture could not be read.'))
      i.src = url
    })
    const w = img.naturalWidth
    const h = img.naturalHeight
    if (!w || !h) throw new Error('That picture is empty.')
    const side = Math.min(w, h)
    const canvas = document.createElement('canvas')
    canvas.width = SIDE
    canvas.height = SIDE
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This phone cannot shrink pictures.')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, (w - side) / 2, (h - side) / 2.6, side, side, 0, 0, SIDE, SIDE)
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Only small JPEG / PNG / WebP data URLs are shown as a face (anything else is ignored). */
export function isFace(v: unknown): v is string {
  return typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(v) && v.length < 200_000
}
