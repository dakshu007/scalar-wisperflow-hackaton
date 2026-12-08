// Landing page at 5 sizes: overflow, text too close to the edge, pictures that fail to load, 4xx requests.
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[320, 568], [412, 915], [820, 1180], [1366, 768], [1920, 1080]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const bad = []; page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith('http://localhost')) bad.push(r.status() + ' ' + r.url().replace((process.env.BASE || 'http://localhost:4173') + '', '')); });
    await page.goto((process.env.BASE || 'http://localhost:4173') + '/', { waitUntil: 'networkidle' });
    // scroll through so lazy pictures and reveal animations run
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += h * 0.8) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(250); }
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const vw = innerWidth; const out = [];
      if (document.documentElement.scrollWidth > vw + 1) out.push(`page wider than screen by ${document.documentElement.scrollWidth - vw}px`);
      const seen = new Set();
      for (const el of document.querySelectorAll('h1, h2, h3, p, a, button, img, video, li, figure')) {
        const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
        let clipped = false; for (let p = el.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(cs.overflowX)) { clipped = true; break; } }
        const name = (el.getAttribute('alt') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 36);
        if (!clipped && (b.left < -1 || b.right > vw + 1) && !seen.has(name)) { seen.add(name); out.push(`runs off the screen: ${name} (${Math.round(b.left)}..${Math.round(b.right)})`); }
        else if (!clipped && el.matches('h1,h2,h3,p,li') && b.width < vw - 8 && (b.left < 10 || b.right > vw - 10) && !seen.has(name)) { seen.add(name); out.push(`text close to the edge: ${name} (left ${Math.round(b.left)}, right gap ${Math.round(vw - b.right)})`); }
        if (el.tagName === 'IMG' && el.complete && el.naturalWidth === 0) out.push(`picture did not load: ${el.getAttribute('src')}`);
      }
      return out;
    });
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
    await page.screenshot({ path: OUT + `landing-${w}.png` });
    console.log(`${w}x${h}: ${r.length ? r.join(' ; ') : 'no layout problems'} | bad requests: ${bad.length ? bad.join(', ') : 'none'} | errors ${errors.length}`);
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
