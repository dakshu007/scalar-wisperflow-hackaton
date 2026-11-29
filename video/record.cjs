// Records video/composer.html (served from the built site) into a 1080p MP4 with the narration.
// Usage: node video/record.cjs <base-url> <narration.mp3> <out-dir>
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { chromium } = require('playwright')

const [base, audio, out] = process.argv.slice(2)
const LEAD = 1.0
const TAIL = 3.0
// Scene windows (seconds into the narration) found with ffmpeg silencedetect.
const SCENES = [
  [0.0, 13.6, 'Every home in India runs on its helpers. The cook. The house help. The milkman. The press-wala. And every instruction — no milk tomorrow, two days leave, extra rotis for guests — is another phone call. Often, in the wrong language.'],
  [15.78, 28.01, "Many helpers speak Bengali, Odia or Telugu, and many can't read a text message. Things get missed. And at the end of the month, nobody agrees on how many days, how many packets, or how much advance was paid."],
  [30.21, 35.7, 'So I built Unisay. Speak once, and everyone at home hears it in their own language.'],
  [38.11, 58.08, 'I tap Talk, and say it the way I talk at home, in Tanglish. Unisay splits it by person, understands the dates and the amounts, and shows me one card for each person, in Hindi, Telugu, Bengali and Odia. It reads it back before anything goes. If it mishears a name, it asks. And it never guesses money.'],
  [61.02, 82.47, "When I say yes, each helper gets a voice note in their own language. This is Sunita's screen, in Bengali. No reading, no typing. Just play, and one big mic to reply. She says the gas is almost finished, and she needs a five hundred rupee advance. I see it in English, with one tap to add gas to the shopping list, and approve the advance."],
  [84.73, 101.17, "Everything that's said becomes the ledger. Leave, paused deliveries, extras and advances add up to one fair bill, read aloud to Sunita in Bengali, with UPI to pay. And Summarise insights tells me what the month costs, what I've paid, and what's still to give."],
  [103.51, 119.73, "It's made for everyone at home. A welcome tour. Easy mode, with bigger text for parents and grandparents. Light and dark. And it works offline, with no keys. Add a Claude, Gemini or OpenAI key to understand any sentence, and ElevenLabs for natural voices."],
  [122.03, 128.68, 'Unisay. Speak once. Run the home. Download the Android app, or try it in your browser, today.'],
].map(([start, end, text]) => ({ start, end, text }))

;(async () => {
  const frames = path.join(out, 'frames')
  fs.mkdirSync(frames, { recursive: true })
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: 'light' })
  const page = await ctx.newPage()
  page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log('page:', m.text()) })
  page.on('pageerror', (e) => console.log('pageerror:', e.message))
  await page.addInitScript(({ S, LEAD }) => { window.SCENES = S; window.LEAD = LEAD }, { S: SCENES, LEAD })
  await page.goto(base + 'video.html', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__ready, null, { timeout: 60000 })

  const cdp = await ctx.newCDPSession(page)
  const list = []
  let n = 0
  cdp.on('Page.screencastFrame', async (f) => {
    const file = path.join(frames, `f${String(n++).padStart(6, '0')}.jpg`)
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'))
    list.push({ t: f.metadata.timestamp, file })
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }) } catch {}
  })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  await page.waitForTimeout(800)
  const start = Date.now() / 1000
  await page.evaluate(() => window.__go())
  const total = LEAD + SCENES[SCENES.length - 1].end + TAIL
  await page.waitForTimeout(total * 1000)
  await cdp.send('Page.stopScreencast')
  await browser.close()

  // Timed concat list: each frame lasts until the next one.
  const usable = list.filter((f, i) => f.t >= start || (list[i + 1] && list[i + 1].t > start))
  let txt = ''
  for (let i = 0; i < usable.length; i++) {
    const a = Math.max(usable[i].t, start) - start
    const b = i + 1 < usable.length ? usable[i + 1].t - start : total
    const d = Math.max(0.001, Math.min(b, total) - a)
    txt += `file '${usable[i].file}'\nduration ${d.toFixed(4)}\n`
  }
  txt += `file '${usable[usable.length - 1].file}'\n`
  fs.writeFileSync(path.join(out, 'frames.txt'), txt)
  console.log('frames', usable.length, 'over', total.toFixed(1), 's ≈', (usable.length / total).toFixed(1), 'fps')

  const mp4 = path.join(out, 'Unisay-Demo.mp4')
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', path.join(out, 'frames.txt'),
    '-i', audio,
    '-filter_complex', `[0:v]fps=30,format=yuv420p[v];[1:a]adelay=${LEAD * 1000}:all=1,apad,loudnorm=I=-16:TP=-1.5:LRA=11[a]`,
    '-map', '[v]', '-map', '[a]', '-t', total.toFixed(2),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', mp4], { stdio: 'inherit' })
  console.log('wrote', mp4)
})()
