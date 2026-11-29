// Render deck/deck.html to a text-based PDF (selectable words, one slide per page).
const path = require('path')
const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await page.goto('file://' + path.resolve(__dirname, '../deck/deck.html'), { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.pdf({ path: path.resolve(__dirname, '../public/Unisay-Pitch-Deck.pdf'), width: '1280px', height: '720px', printBackground: true })
  for (let i = 0; i < 10; i++) {
    await page.evaluate((i) => document.querySelectorAll('.slide')[i].scrollIntoView(), i)
    await page.screenshot({ path: process.argv[2] ? `${process.argv[2]}/slide-${i + 1}.png` : undefined, clip: undefined })
  }
  await browser.close()
})()
