// Render deck/deck.html to a text-based PDF (selectable words, one slide per page).
// Illustrations from deck/arts.json are inlined as plain vectors (no filters or shadows,
// which some PDF viewers draw as grey boxes).
//   {{art:name}}        a line drawing from deck/arts.json
//   {{note:who.field}}  the demo notes exactly as the app wrote them (deck/shots/notes.json, made by deck/capture.cjs)
//   {{qr:https://...}}  a QR code, drawn as plain vector squares
// Before the PDF is written every slide is measured: anything outside its slide, outside the safe margins,
// cut off by its box, running into the footer, or squeezing the top line is listed and the run fails.
const fs = require('fs')
const path = require('path')
const QRCode = require('qrcode')
const { chromium } = require('playwright')
;(async () => {
  const dir = path.resolve(__dirname, '../deck')
  const arts = JSON.parse(fs.readFileSync(path.join(dir, 'arts.json'), 'utf8'))
  const demo = JSON.parse(fs.readFileSync(path.join(dir, 'shots/notes.json'), 'utf8'))
  const notes = Object.fromEntries(demo.notes.map((n) => [n.who, n]))
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  const clean = (svg) => svg.replace(/<defs>.*?<\/defs>/s, '').replace(/ filter="url\(#[^)]*\)"/g, '').replace(/ width="\d+" height="\d+"/, '')
  let html = fs.readFileSync(path.join(dir, 'deck.html'), 'utf8')
  html = html.replace(/\{\{art:(\w+)\}\}/g, (_, k) => clean(arts[k] || ''))
  html = html.replace(/\{\{note:(\w+)\.(\w+)\}\}/g, (_, who, field) => {
    if (!notes[who] || notes[who][field] == null) throw new Error(`deck: no note ${who}.${field} in deck/shots/notes.json`)
    return esc(notes[who][field])
  })
  const qrs = [...new Set([...html.matchAll(/\{\{qr:([^}]+)\}\}/g)].map((m) => m[1]))]
  for (const url of qrs) {
    const svg = (await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' })).replace(/<\?xml[^>]*\?>/, '').trim()
    html = html.split(`{{qr:${url}}}`).join(svg)
  }
  const built = path.join(dir, '.deck.built.html')
  fs.writeFileSync(built, html)
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.goto('file://' + built, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(300)
  const found = await page.evaluate(() => {
    const out = []
    const name = (el) => `<${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').join('.') : ''}> "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`
    const slides = [...document.querySelectorAll('.slide')]
    slides.forEach((s, i) => {
      const r = s.getBoundingClientRect()
      const foot = s.querySelector('.foot') && s.querySelector('.foot').getBoundingClientRect()
      const top = s.querySelector('.kicker')
      if (top && !top.closest('.title') && Math.abs(top.getBoundingClientRect().top - r.top - 56) > 1.5) out.push(`slide ${i + 1}: the top line is not at 56 px (the slide is too full) ${name(top)}`)
      if (Math.round(r.width) !== 1280 || Math.round(r.height) !== 720) out.push(`slide ${i + 1}: is ${Math.round(r.width)}x${Math.round(r.height)}, not 1280x720`)
      s.querySelectorAll('*').forEach((el) => {
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return
        const b = el.getBoundingClientRect()
        if (!b.width || !b.height) return
        if (!el.closest('[data-bleed]') && (b.left < r.left - 1 || b.right > r.right + 1 || b.top < r.top - 1 || b.bottom > r.bottom + 1)) out.push(`slide ${i + 1}: outside the slide ${name(el)}`)
        const cs = getComputedStyle(el)
        if (cs.overflow !== 'visible' && el !== s && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) out.push(`slide ${i + 1}: cut off ${name(el)}`)
        const words = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
        if (words) {
          const range = document.createRange(); range.selectNodeContents(el)
          const t = range.getBoundingClientRect()
          if (t.left < r.left + 40 || t.right > r.right - 40 || t.top < r.top + 20 || t.bottom > r.bottom - 16) out.push(`slide ${i + 1}: words outside the safe margins ${name(el)}`)
          if (foot && !el.closest('.foot') && t.bottom > foot.top - 4) out.push(`slide ${i + 1}: words run into the footer ${name(el)}`)
          if (t.right > b.right + 1.5 && cs.whiteSpace === 'nowrap') out.push(`slide ${i + 1}: words wider than their box ${name(el)}`)
        }
      })
    })
    return { slides: slides.length, out }
  })
  found.out.forEach((line) => console.log(line))
  console.log(`deck: ${found.slides} slides, ${found.out.length} layout problems`)
  await page.pdf({ path: path.resolve(__dirname, '../public/Unisay-Pitch-Deck.pdf'), width: '1280px', height: '720px', printBackground: true })
  await browser.close()
  if (process.env.KEEP_BUILT) console.log('kept', built); else fs.unlinkSync(built)
  if (found.out.length) process.exit(1)
})().catch((e) => { console.error(e); process.exit(1) })
