/**
 * The talk button beside the tab bar (tap to talk; hold to choose, the microphone starts only after letting go on a choice),
 * the menu, and text that cannot be selected (12 Dec).
 * The browser's speech recogniser is replaced by a fake that "hears" window.__say, so this runs anywhere.
 *   node scripts/qa/hold.cjs            (the build served on http://localhost:4173)
 * Last line must be "hold: all N ok".
 */
const { chromium } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:4173'

const FAKE = () => {
  window.__sr = { starts: 0 }
  class FakeSR {
    start() {
      window.__sr.starts++
      this.alive = true
      const me = this
      setTimeout(() => {
        if (!me.alive || !window.__say || window.__said) return
        window.__said = true
        const res = Object.assign([{ transcript: window.__say }], { isFinal: true })
        me.onresult && me.onresult({ results: [res] })
      }, 300)
      // A browser recogniser that stops by itself after a while, as Chrome does at a long pause.
      if (window.__endAfter) setTimeout(() => { if (me.alive) { me.alive = false; me.onend && me.onend() } }, window.__endAfter)
    }
    stop() { if (!this.alive) return; this.alive = false; setTimeout(() => this.onend && this.onend(), 50) }
    abort() { this.alive = false; setTimeout(() => this.onend && this.onend(), 10) }
  }
  window.SpeechRecognition = FakeSR
  window.webkitSpeechRecognition = FakeSR
}

let ok = 0
let bad = 0
const check = (name, cond, extra = '') => {
  if (cond) { ok++; console.log(`ok   ${name}`) } else { bad++; console.log(`FAIL ${name} ${extra}`) }
}

;(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, permissions: ['microphone'] })
  await ctx.addInitScript(() => { if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, theme: 'light', haptics: false })) })
  await ctx.addInitScript(FAKE)
  const p = await ctx.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(`${BASE}/app`)
  await p.getByRole('button', { name: 'Try a sample household' }).click()
  await p.waitForTimeout(600)
  const btn = p.getByRole('button', { name: 'Talk to your home' })
  const say = async (text, endAfter = 0) => p.evaluate(([t, e]) => { window.__say = t; window.__said = false; window.__endAfter = e }, [text, endAfter])
  const press = async () => {
    const bb = await btn.boundingBox()
    await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2)
    await p.mouse.down()
    return bb
  }

  // 1. Tap: listens, and stops by itself after a pause.
  await say('Sunita akka ku two days paid leave')
  await btn.click()
  await p.waitForTimeout(500)
  check('tap opens the talk panel', await p.locator('.u-talk-panel').isVisible())
  const sendTap = p.getByRole('button', { name: /Send to \d/ })
  await sendTap.waitFor({ timeout: 7000 }).catch(() => {})
  check('tap: a pause ends the listen and the notes open', await sendTap.isVisible())
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)
  await p.getByLabel('Close').click().catch(() => {}); await p.waitForTimeout(500)

  // 2. Hold: only the three choices rise. The microphone does not start while the button is held.
  await say('Raju school uniform mattum iron pannunga')
  const before = await p.evaluate(() => window.__sr.starts)
  await press()
  await p.waitForTimeout(600)
  check('hold shows the three choices', (await p.locator('[data-drop]').count()) === 3)
  check('hold does not open the talk panel', !(await p.locator('.u-talk-panel').isVisible()))
  await p.waitForTimeout(1500)
  check('held: the microphone has not started', (await p.evaluate(() => window.__sr.starts)) === before)
  // Let go on nothing (the top of the screen): nothing listens, the choices go away.
  await p.mouse.move(195, 120, { steps: 6 })
  await p.mouse.up()
  await p.waitForTimeout(700)
  check('let go on nothing: the choices close', (await p.locator('[data-drop]').count()) === 0)
  check('let go on nothing: still no microphone, no panel', (await p.evaluate(() => window.__sr.starts)) === before && !(await p.locator('.u-talk-panel').isVisible()))

  // 2b. A slow tap (held, let go on the button itself) talks, like a tap.
  await press()
  await p.waitForTimeout(600)
  await p.mouse.up()
  await p.waitForTimeout(400)
  check('slow tap: the talk panel opens', await p.locator('.u-talk-panel').isVisible())
  const sendSlow = p.getByRole('button', { name: /Send to \d/ })
  await sendSlow.waitFor({ timeout: 7000 }).catch(() => {})
  check('slow tap: a pause ends it and the notes open', await sendSlow.isVisible())
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.getByLabel('Close').click().catch(() => {}); await p.waitForTimeout(500)

  // 2c. Hold, slide onto "Tell your helpers", let go: then it listens, and the notes open after a pause.
  await say('Raju school uniform mattum iron pannunga')
  const before2 = await p.evaluate(() => window.__sr.starts)
  await press()
  await p.waitForTimeout(500)
  const tell = await p.locator('[data-drop="auto"]').boundingBox()
  await p.mouse.move(tell.x + tell.width / 2, tell.y + tell.height / 2, { steps: 6 })
  await p.waitForTimeout(200)
  check('sliding onto a choice does not start the microphone', (await p.evaluate(() => window.__sr.starts)) === before2)
  check('the title says what letting go will do', /Let go to tell your helpers/.test(await p.locator('.u-hold-title').innerText()))
  await p.mouse.up()
  await p.waitForTimeout(400)
  check('let go on Tell your helpers: now it listens', (await p.evaluate(() => window.__sr.starts)) === before2 + 1)
  const sendHold = p.getByRole('button', { name: /Send to \d/ })
  await sendHold.waitFor({ timeout: 7000 }).catch(() => {})
  check('the notes open', await sendHold.isVisible())
  check('what was said is kept', /uniform/.test(await p.locator('.u-sheet').first().innerText().catch(() => '')))
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.getByLabel('Close').click().catch(() => {}); await p.waitForTimeout(500)

  // 3. Hold, slide onto "Add people", let go: it keeps listening for people and stops at a pause.
  await say('Meena is my cook, she speaks Tamil, salary 5000')
  let bb = await press()
  await p.waitForTimeout(450)
  const people = await p.locator('[data-drop="people"]').boundingBox()
  await p.mouse.move(people.x + people.width / 2, people.y + people.height / 2, { steps: 6 })
  await p.waitForTimeout(150)
  check('the choice under the finger lights up', await p.locator('[data-drop="people"].on').isVisible())
  await p.mouse.up()
  await p.waitForTimeout(400)
  check('dropped on Add people: listening, for people', /who helps at home/i.test(await p.locator('.u-talk-chip').innerText().catch(() => '')))
  const add = p.getByRole('button', { name: /^Add/ }).last()
  await p.locator('.u-name-input').first().waitFor({ timeout: 9000 }).catch(() => {})
  check('a pause ends it and the add-people cards open', (await p.locator('.u-name-input').count()) > 0)
  check('the person is read', (await p.locator('.u-name-input').first().inputValue().catch(() => '')) === 'Meena')
  void add
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)
  await p.getByLabel('Close').click().catch(() => {}); await p.waitForTimeout(500)

  // 4. Hold, slide onto "Ask Unisay": the question goes to the Ask tab and is answered there.
  await say('How much do I owe Sunita this month?')
  bb = await press()
  await p.waitForTimeout(450)
  const askBox = await p.locator('[data-drop="ask"]').boundingBox()
  await p.mouse.move(askBox.x + askBox.width / 2, askBox.y + askBox.height / 2, { steps: 6 })
  await p.mouse.up()
  await p.locator('.u-ask-answer').first().waitFor({ timeout: 9000 }).catch(() => {})
  check('dropped on Ask: the Ask tab answers', /\/app\/ask/.test(p.url()) && (await p.locator('.u-ask-answer').count()) > 0)
  await p.waitForFunction(() => { const a = [...document.querySelectorAll('.u-ask-answer')].pop(); return a && !/Thinking/.test(a.innerText) }, null, { timeout: 8000 }).catch(() => {})
  const answerText = await p.locator('.u-ask-answer').last().innerText().catch(() => '')
  check('the answer is about Sunita', /Sunita/.test(answerText), answerText.slice(0, 160))

  // 5. The menu: open it on a scrolled page and close it; the tab bar stays at the bottom and the document never scrolls.
  await p.goto(`${BASE}/app/people`)
  await p.waitForTimeout(700)
  await p.locator('#u-page').evaluate((e) => e.scrollTo(0, 500))
  await p.getByLabel('Menu').click()
  await p.waitForTimeout(600)
  const dockIn = await p.locator('.u-dock').boundingBox()
  check('menu open: the tab bar stays at the bottom', Math.abs(dockIn.y + dockIn.height - 844) < 2, JSON.stringify(dockIn))
  await p.mouse.wheel(0, 600)
  await p.waitForTimeout(300)
  await p.mouse.click(370, 420)
  await p.waitForTimeout(700)
  const dockOut = await p.locator('.u-dock').boundingBox()
  check('menu closed: the tab bar is at the bottom', Math.abs(dockOut.y + dockOut.height - 844) < 2, JSON.stringify(dockOut))
  check('the document itself never scrolls', (await p.evaluate(() => document.scrollingElement.scrollTop)) === 0)
  check('the page is not moved aside', (await p.locator('#u-page').evaluate((e) => getComputedStyle(e).transform)) === 'none')

  // 6. Holding on text does not select it; boxes you type in still can.
  check('text cannot be selected', (await p.evaluate(() => getComputedStyle(document.querySelector('.u-title') || document.querySelector('h1')).userSelect)) === 'none')
  await p.goto(`${BASE}/app`)
  await p.waitForTimeout(600)
  check('a box you type in can be selected', (await p.evaluate(() => getComputedStyle(document.querySelector('.u input, .u textarea')).userSelect)) !== 'none')

  check('no page errors', errors.length === 0, errors.join(' | '))
  await b.close()
  console.log(bad ? `hold: ${bad} failed, ${ok} ok` : `hold: all ${ok} ok`)
  process.exit(bad ? 1 : 0)
})()
