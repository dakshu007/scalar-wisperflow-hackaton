// Takes the deck's pictures from the real app (the keyless build served on http://localhost:4173, or BASE=...).
// Run: node deck/capture.cjs   -> deck/shots/*.jpg and deck/shots/notes.json (the five notes exactly as the app wrote them).
// The browser's date is the finale day, so the demo line reads the same as on stage.
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const OUT = path.join(__dirname, 'shots') + '/'
fs.mkdirSync(OUT, { recursive: true })
const BASE = process.env.BASE || 'http://localhost:4173'
const LINE = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.'
const b64 = (o) => Buffer.from(JSON.stringify(o), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const prefs = () => { try { if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, haptics: false })) } catch {} }
// The page's Date is moved to the finale morning and keeps running. (Playwright's own fake clock also holds the
// animation clock, and cards that fade in then stay invisible in the pictures.)
const SHIFT = new Date('2026-12-13T10:00:00').getTime() - Date.now()
const finaleDay = (shift) => {
  const Real = Date
  class Shifted extends Real {
    constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift) }
    static now() { return Real.now() + shift }
  }
  window.Date = Shifted
}

;(async () => {
  const browser = await chromium.launch()

  // ---- the phone ----
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
  await ctx.addInitScript(finaleDay, SHIFT)
  await ctx.addInitScript(prefs)
  const page = await ctx.newPage()
  const wait = (ms) => page.waitForTimeout(ms)
  // a shorter phone (390 x 700) for the slide that shows four screens side by side
  const short = async () => { await page.setViewportSize({ width: 390, height: 700 }); await wait(500) }
  const tall = async () => { await page.setViewportSize({ width: 390, height: 844 }); await wait(500) }
  const shot = async (name) => { await page.screenshot({ path: OUT + name + '.jpg', type: 'jpeg', quality: 88 }); console.log('shot', name) }

  await page.goto(BASE + '/app'); await wait(800)
  await page.getByText('Try a sample household').click(); await wait(1500)

  await page.getByLabel('Message your household').fill(LINE)
  await page.getByLabel('Review and send').click()
  const send = page.getByRole('button', { name: /Send to \d/ })
  await send.waitFor({ timeout: 20000 }); await wait(1500)
  await shot('review')
  const receipt = (await page.locator('.u-impact').innerText()).replace(/\s+/g, ' ')
  const noticed = (await page.locator('.u-notice').innerText()).replace(/\s+/g, ' ')
  // the cards alone: the first card sits just under the sheet's edge, so no card is cut at the top
  await page.locator('.u-review-card').first().evaluate((el) => {
    let box = el.parentElement
    while (box && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
    if (box) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - 14
  }); await wait(700)
  await shot('review-cards')
  await page.getByRole('button', { name: 'Add paid leave for Lakshmi' }).click(); await wait(900)
  // each card's heading as the app shows it: "Ramesh / Milkman · hears हिन्दी"
  const heads = await page.locator('.u-review-card').evaluateAll((els) => els.map((e) => e.innerText.split('\n').map((t) => t.trim()).filter(Boolean)))
  await send.click(); await wait(3000)
  await wait(11000)                              // the undo bar goes away
  await shot('sent')

  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')))
  const batch = state.messages.filter((m) => m.batchId && !m.id.startsWith('seed') && m.from === 'employer')
  const notes = batch.map((m) => {
    const name = state.helpers.find((h) => h.id === m.helperId).name
    const head = heads.find((h) => h.includes(name)) || []
    const [job, hears] = (head.find((t) => /hears/.test(t)) || '').split(/\s*·\s*hears\s*/)
    return { who: m.helperId, name, job, hears, lang: m.nativeLang, en: m.en, native: m.native }
  })
  fs.writeFileSync(OUT + 'notes.json', JSON.stringify({ line: LINE, receipt, noticed, notes }, null, 2) + '\n')
  console.log(receipt, '|', noticed)
  const sunita = notes.find((n) => n.who === 'sunita')

  // Sunita's side
  await page.goto(BASE + '/h/sunita'); await wait(2000)
  await page.getByRole('button', { name: /Demo replies/ }).click(); await wait(800)
  await page.locator('.u-hp-foot .u-card').first().click(); await wait(3500)

  // back on the employer's phone: her reply, with the two actions
  await page.goto(BASE + '/app'); await wait(3500)
  const chip = page.locator('.u-chip', { hasText: /Approve ₹500/ })
  await short(); await chip.first().evaluate((el) => el.scrollIntoView({ block: 'center' })); await wait(900)
  await shot('s-reply'); await tall()
  await chip.first().click(); await wait(1500)
  await page.getByRole('button', { name: 'Ledger', exact: true }).click(); await wait(3000)
  await shot('ledger')
  const slipHash = (await page.locator('a', { hasText: /See what Sunita gets/ }).getAttribute('href')).split('/p/#')[1]

  await page.getByRole('button', { name: 'Home', exact: true }).click(); await wait(1200)
  await page.getByLabel('Message your household').fill('How much do I owe Sunita this month?')
  await page.getByLabel('Review and send').click(); await page.waitForSelector('.u-answer'); await wait(1500)
  await shot('ask')

  // the pages she opens from WhatsApp
  await page.goto(BASE + '/n/#' + b64({ t: sunita.native, l: 'bn', n: 'Sunita', f: 'Dakshesh' })); await page.reload(); await wait(2500)
  await shot('listen'); await short(); await shot('s-listen'); await tall()
  await page.goto(BASE + '/p/#' + slipHash); await page.reload(); await wait(2500)
  await short(); await shot('s-slip'); await tall()
  await page.goto(BASE + '/d/#' + b64({ n: 'Sunita', l: 'bn', f: 'Dakshesh' })); await page.reload(); await wait(2500)
  await short(); await shot('s-door')
  await ctx.close()

  // ---- the live stage, after the demo line is sent ----
  const big = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 })
  await big.addInitScript(finaleDay, SHIFT)
  await big.addInitScript(prefs)
  const stage = await big.newPage()
  await stage.goto(BASE + '/stage'); await stage.waitForTimeout(1500)
  await stage.click('.st-reset'); await stage.click('.st-reset'); await stage.waitForTimeout(1200)
  const emp = stage.frameLocator('iframe[title="You"]')
  await emp.getByLabel('Message your household').fill(LINE)
  await emp.getByLabel('Review and send').click()
  const go = emp.getByRole('button', { name: /Send to \d/ })
  await go.waitFor({ timeout: 20000 }); await stage.waitForTimeout(800)
  await emp.getByRole('button', { name: 'Add paid leave for Lakshmi' }).click(); await stage.waitForTimeout(600)
  await go.click(); await stage.waitForTimeout(3000)
  await stage.waitForTimeout(11000)
  // only the row of phones (the deck shows it small: the title and the status pills above it would be unreadable)
  const row = await stage.locator('.st-row').boundingBox()
  const pad = 22
  const clip = { x: Math.max(0, row.x - pad), y: Math.max(0, row.y - pad), width: Math.min(1600, row.width + pad * 2), height: Math.min(900 - Math.max(0, row.y - pad), row.height + pad * 2) }
  await stage.screenshot({ path: OUT + 'stage.jpg', type: 'jpeg', quality: 86, clip }); console.log('shot stage', JSON.stringify(clip))
  await browser.close()
})().catch((e) => { console.error('FAILED', e); process.exit(1) })
