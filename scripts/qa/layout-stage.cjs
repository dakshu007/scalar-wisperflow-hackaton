// The whole stage demo at 1920x1080, 1536x864, 1366x768, 1280x720 and 1024x768, with overlap checks
// (QR card vs title, page taller than the screen, phones cut off) and the Approve button visible without scrolling.
// Expect 'no layout problems' and 'bill ₹5,500' on every line.
// DAY=2026-12-13 runs it with the browser's clock on that day (the finale day must also end at ₹5,500).
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
// The live stage at projector sizes, through the whole demo, with overlap checks inside every phone.
const { chromium } = require('playwright');
const LINE = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.';
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[1920, 1080], [1536, 864], [1366, 768], [1280, 720], [1024, 768]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true })) } catch {} });
    if (process.env.DAY) await ctx.clock.install({ time: new Date(process.env.DAY + 'T10:00:00') });
    await ctx.route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'WA' }));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const notes = [];
    const stageCheck = async (step) => {
      const r = await page.evaluate(() => {
        const out = [];
        const vw = innerWidth, vh = innerHeight;
        if (document.documentElement.scrollHeight > vh + 1) out.push(`page taller than screen by ${document.documentElement.scrollHeight - vh}px`);
        if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than screen by ${document.documentElement.scrollWidth - vw}px`);
        // The ink of the words, not the full-width box they sit in.
        const rect = (s) => { const e = document.querySelector(s); if (!e) return null; if (/st-title|st-sub|st-live/.test(s)) { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); } return e.getBoundingClientRect(); };
        const hit = (a, b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const qr = rect('.st-qr'), title = rect('.st-title'), live = rect('.st-live') || rect('.st-sub'), reset = rect('.st-reset');
        if (hit(qr, title)) out.push('QR card overlaps the title');
        if (hit(qr, live)) out.push('QR card overlaps the status line');
        if (hit(qr, reset)) out.push('QR card overlaps the reset button');
        for (const f of document.querySelectorAll('.st-phone')) { const b = f.getBoundingClientRect(); if (b.bottom > vh + 1) out.push(`a phone and its caption run ${Math.round(b.bottom - vh)}px below the screen`); if (hit(qr, f.querySelector('.st-frame').getBoundingClientRect())) out.push('QR card overlaps a phone'); }
        for (const c of document.querySelectorAll('.st-phone figcaption span')) { if (c.scrollWidth > c.clientWidth + 1) out.push('a caption is cut off'); }
        return out;
      });
      for (const x of r) notes.push(`${step}: ${x}`);
      await page.screenshot({ path: OUT + `stage-${w}-${step}.png` });
    };
    await page.goto((process.env.BASE || 'http://localhost:4173') + '/stage');
    await page.waitForTimeout(1300);
    await page.click('.st-reset'); await page.click('.st-reset');
    await page.waitForTimeout(900);
    await stageCheck('1-reset');
    const emp = page.frameLocator('iframe[title="You"]');
    await emp.getByLabel('Message your household').fill(LINE);
    await emp.getByLabel('Review and send').click();
    const sendBtn = emp.getByRole('button', { name: /Send to \d/ });
    await sendBtn.waitFor({ timeout: 20000 });
    await page.waitForTimeout(900);
    await stageCheck('2-review');
    await sendBtn.click();
    await page.waitForTimeout(900);
    await stageCheck('3-sent');
    const sunita = page.frameLocator('iframe[title^="Sunita"]');
    await sunita.getByRole('button', { name: 'Play' }).last().click();
    await page.waitForTimeout(700);
    await sunita.getByRole('button', { name: /Demo replies/ }).click();
    await page.waitForTimeout(500);
    await sunita.locator('.u-hp-foot .u-card').first().click();
    await page.waitForTimeout(8000); // let the toasts go, as on stage while you talk
    const frame = page.frames().find((f) => f.url().includes('/app'));
    const pos = await frame.evaluate(() => {
      const chip = [...document.querySelectorAll('.u-chip')].find((c) => /Approve ₹500/.test(c.textContent));
      const r = chip.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { visible: top === chip || chip.contains(top), bottom: Math.round(r.bottom), composerTop: Math.round(document.querySelector('.u-composer-wrap').getBoundingClientRect().top) };
    });
    if (!pos.visible) notes.push('4-reply: the Approve button is covered');
    await stageCheck('4-reply');
    await emp.getByRole('button', { name: /Approve ₹500 advance/ }).click();
    await page.waitForTimeout(500);
    await emp.getByRole('button', { name: 'Ledger' }).focus(); await page.keyboard.press('Enter');
    await page.waitForTimeout(1300);
    const total = await emp.locator('.u-bill .total').innerText();
    await stageCheck('5-ledger');
    console.log(`${process.env.DAY ? process.env.DAY + ' ' : ''}${w}x${h}: bill ${total}, approve visible ${pos.visible} (bottom ${pos.bottom} above composer ${pos.composerTop}) | ${notes.length ? notes.join(' ; ') : 'no layout problems'} | errors ${errors.length}`);
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
