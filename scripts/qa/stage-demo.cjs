// Stage demo at 4 projector sizes: Unisay notices Lakshmi was not mentioned and offers her paid leave (tap Add),
// the receipt shows ₹204 off the bills, a DOUBLE tap on Send must send 5 notes (not 10), the page must fit the window,
// and 'Approve ₹500 advance' must be clickable without scrolling after Sunita's reply.
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
// The reviewer's A2: after Sunita's reply the Approve chip must be visible and clickable WITHOUT scrolling.
const { chromium } = require('playwright');
const LINE = 'Friday to Sunday naanga ooru la irukka maatom so paal vendam paper vendam Sunita akka ku two days paid leave Raju school uniform mattum iron pannunga';
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[1920, 1080], [1366, 768], [1280, 720], [1024, 768]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { try { localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true })) } catch {} });
    const page = await ctx.newPage();
    await page.goto((process.env.BASE || 'http://localhost:4173') + '/stage');
    await page.waitForTimeout(1200);
    await page.click('.st-reset'); await page.click('.st-reset');
    await page.waitForTimeout(900);
    const fits = await page.evaluate(() => ({ doc: document.documentElement.scrollHeight, win: innerHeight }));
    const emp = page.frameLocator('iframe[title="You"]');
    await emp.getByLabel('Message your household').fill(LINE);
    await emp.getByLabel('Review and send').click();
    const sendBtn = emp.getByRole('button', { name: /Send to \d/ });
    await sendBtn.waitFor({ timeout: 20000 });
    await page.waitForTimeout(600);
    const noticed = (await emp.locator('.u-notice').innerText()).replace(/\s+/g, ' ');
    const receipt = (await emp.locator('.u-impact').innerText()).replace(/\s+/g, ' ');
    await page.screenshot({ path: OUT + `notice-${w}.png` });
    await emp.getByRole('button', { name: 'Add paid leave for Lakshmi' }).click();
    await page.waitForTimeout(500);
    const label = await sendBtn.innerText();
    await sendBtn.dblclick();           // A3: a double tap
    await page.waitForTimeout(1500);
    const sent = await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')).messages.filter((m) => m.batchId && !m.id.startsWith('seed')).length);
    const live = (await page.locator('.st-live').innerText()).replace(/\s+/g, ' ');
    const sunita = page.frameLocator('iframe[title^="Sunita"]');
    await sunita.getByRole('button', { name: /Demo replies/ }).click();
    await page.waitForTimeout(400);
    await sunita.locator('.u-hp-foot .u-card').first().click();
    await page.waitForTimeout(3000);
    // where is the chip, inside the employer iframe, without any scrolling by us?
    const frame = page.frames().find((f) => f.url().includes('/app'));
    const pos = await frame.evaluate(() => {
      const chip = [...document.querySelectorAll('.u-chip')].find((c) => /Approve ₹500/.test(c.textContent));
      const r = chip.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const comp = document.querySelector('.u-composer-wrap').getBoundingClientRect();
      return { chipBottom: Math.round(r.bottom), composerTop: Math.round(comp.top), hit: top === chip || chip.contains(top) };
    });
    await page.screenshot({ path: OUT + `a2-${w}.png` });
    console.log(`${w}x${h}: noticed "${noticed}" | receipt "${receipt}" | button after Add: ${label} | page ${fits.doc} vs window ${fits.win} | notes sent after double tap: ${sent} | ${live} | chip bottom ${pos.chipBottom}, composer top ${pos.composerTop}, clickable ${pos.hit}`);
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
