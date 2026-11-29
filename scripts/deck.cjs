// Render deck/deck.html to a text-based PDF (selectable words, one slide per page).
// Illustrations from deck/arts.json are inlined as plain vectors (no filters or shadows,
// which some PDF viewers draw as grey boxes).
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
;(async () => {
  const dir = path.resolve(__dirname, '../deck')
  const arts = JSON.parse(fs.readFileSync(path.join(dir, 'arts.json'), 'utf8'))
  const clean = (svg) => svg.replace(/<defs>.*?<\/defs>/s, '').replace(/ filter="url\(#[^)]*\)"/g, '').replace(/ width="\d+" height="\d+"/, '')
  let html = fs.readFileSync(path.join(dir, 'deck.html'), 'utf8')
  html = html.replace(/\{\{art:(\w+)\}\}/g, (_, k) => clean(arts[k] || ''))
  const built = path.join(dir, '.deck.built.html')
  fs.writeFileSync(built, html)
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.goto('file://' + built, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({ path: path.resolve(__dirname, '../public/Unisay-Pitch-Deck.pdf'), width: '1280px', height: '720px', printBackground: true })
  await browser.close()
  fs.unlinkSync(built)
})()
