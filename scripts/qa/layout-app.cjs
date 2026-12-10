// Padding / layout audit of the app: 29 screens at 320, 360, 412 (light, dark, Easy mode) and 820 wide = 203 screens.
// Flags: anything off-screen or sticking out of its card, cut or squeezed text, tap targets under 34 px,
// and content hidden under the composer / tab bar. Expect '203 screens checked, 0 findings'.
// Needs a preview server: npx vite build && npx vite preview --port 4173. ONLY=320x568 runs one size.
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
// Padding and layout audit: every screen, several phone sizes, light / dark / easy mode.
const { chromium } = require('playwright');
const fs = require('fs');
const LINE = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.';
const BASE = process.env.BASE || 'http://localhost:4173';

function auditPage() {
  const vw = innerWidth, vh = innerHeight, out = [];
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.className || el.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 44);
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.2 && r.bottom > 2 && r.top < vh - 2; };
  const scroller = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { const cs = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) return true; } return false; };
  const onTop = (el, r) => {
    const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
    const t = document.elementFromPoint(cx, cy);
    return !!t && (el === t || el.contains(t) || t.contains(el));
  };
  if (document.documentElement.scrollWidth > vw + 1) out.push({ k: 'PAGE WIDER THAN SCREEN', by: document.documentElement.scrollWidth - vw });
  // A sheet must never scroll sideways: something inside it is wider than the phone.
  for (const sh of document.querySelectorAll('.u-sheet')) if (sh.scrollWidth > sh.clientWidth + 1) out.push({ k: 'SHEET WIDER THAN SCREEN', el: name(sh.querySelector('h2, h3') || sh), by: sh.scrollWidth - sh.clientWidth });
  const seen = new Set();
  for (const el of document.querySelectorAll('button, a, input, select, textarea, .u-pill, .u-chip, h1, h2, h3, p, small, label, .u-card, .u-list, .u-bubble, .u-note, .u-review-card, .u-toast, .st-live span, figcaption, .u-notice, .u-notice-row, .u-impact span, .u-answer')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (!onTop(el, r)) continue;
    const sc = scroller(el);
    const push = (k, extra) => { const key = k + '|' + name(el); if (!seen.has(key)) { seen.add(key); out.push({ k, el: name(el), ...extra }); } };
    if (!sc && (r.left < -1 || r.right > vw + 1)) push('RUNS OFF THE SCREEN', { left: Math.round(r.left), right: Math.round(r.right) });
    else if (!sc && r.width < vw - 6 && (r.left < 7 || r.right > vw - 7) && !el.closest('.u-talk-scrim,.u-scrim,.st-frame,.st')) push('close to the screen edge', { left: Math.round(r.left), rightGap: Math.round(vw - r.right) });
    if (el.matches('button, a') && !el.closest('p, small, .u-via, .u-listen-foot, .lp-foot, footer, nav.lp-nav') && (r.width < 34 || r.height < 34) && !el.matches('.u-wa .tick')) push('small tap target', { w: Math.round(r.width), h: Math.round(r.height) });
    // A button, chip or line of text must stay inside the card or bubble it belongs to.
    const box = el.parentElement && el.parentElement.closest('.u-bubble, .u-card, .u-review-card, .u-list, .u-note, .u-hero-card, .u-bill, .u-insights, .u-sheet, .u-listen-card, .u-notice-row, .u-notice');
    if (box && !sc) { const b = box.getBoundingClientRect(); if (r.right > b.right + 1 || r.left < b.left - 1) push('STICKS OUT OF ITS CARD', { by: Math.round(Math.max(r.right - b.right, b.left - r.left)) }); }
    // Text that wraps inside a one-line pill or chip looks squeezed. Looked at one piece of text at a time.
    if (el.matches('.u-pill, .u-chip') && r.height < 50) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        const tops = [...rg.getClientRects()].filter((q) => q.width > 1).map((q) => q.top).sort((x, y) => x - y);
        if (tops.length > 1 && tops[tops.length - 1] - tops[0] > 8) { push('TEXT WRAPS INSIDE A ONE-LINE PILL', { h: Math.round(r.height) }); break; }
      }
    }
    const cs = getComputedStyle(el);
    if (el.matches('button, a, .u-pill, .u-chip, h1, h2, h3, figcaption') && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && cs.overflowX !== 'visible' && ![...el.querySelectorAll('*')].some((c) => getComputedStyle(c).textOverflow === 'ellipsis')) push('TEXT CUT OFF', { need: el.scrollWidth, have: el.clientWidth });
    if (el.matches('button, .u-pill, .u-chip, .u-btn, a.u-chip') && el.textContent.trim() && (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderTopWidth) > 0)) {
      const range = document.createRange(); range.selectNodeContents(el);
      const tr = range.getBoundingClientRect();
      if (tr.width > 0 && r.width > 30) {
        const l = tr.left - r.left, rg = r.right - tr.right, t = tr.top - r.top, b = r.bottom - tr.bottom;
        if (l < 4 || rg < 4) push('text touches the side of its own box', { left: Math.round(l), right: Math.round(rg) });
        if (t < -1 || b < -1) push('TEXT TALLER THAN ITS BOX', { top: Math.round(t), bottom: Math.round(b) });
      }
    }
  }
  return out;
}

// After scrolling to the very end, the last piece of content must sit above the fixed bars (composer, tab bar).
function auditBottom() {
  const page = document.getElementById('u-page') || document.scrollingElement;
  page.scrollTo(0, page.scrollHeight); document.scrollingElement.scrollTo(0, document.scrollingElement.scrollHeight);
  const main = document.querySelector('main.u-screen, .u-hp, .u-listen');
  if (!main) return [];
  const bars = [...document.querySelectorAll('.u-composer-wrap, .u-dock, .u-hp-foot, .u-fab')].filter((b) => b.getBoundingClientRect().height > 0);
  if (!bars.length) return [];
  const barTop = Math.min(...bars.map((b) => b.getBoundingClientRect().top));
  let last = null;
  for (const el of main.querySelectorAll('button, a, p, h2, h3, li, .u-item, .u-card, .u-bubble, .u-note, .u-recipient, .u-chip, .u-heard, .u-wa-next, .u-mine')) {
    const cs = getComputedStyle(el);
    if (el.closest('.u-composer-wrap, .u-dock, .u-hp-foot, .u-fab, .u-fan') || cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.height < 2 || r.width < 2) continue;
    if (!last || r.bottom > last.bottom) last = { bottom: r.bottom, el: (el.textContent || el.className).toString().trim().replace(/\s+/g, ' ').slice(0, 40) };
  }
  return last && last.bottom > barTop + 1 ? [{ k: 'LAST CONTENT HIDDEN UNDER THE BOTTOM BAR', el: last.el, hiddenBy: Math.round(last.bottom - barTop) }] : [];
}

(async () => {
  const browser = await chromium.launch();
  const report = [];
  const only = process.env.ONLY;
  const configs = [
    { w: 320, h: 568, theme: 'light' }, { w: 360, h: 740, theme: 'light' }, { w: 412, h: 915, theme: 'light' },
    { w: 412, h: 915, theme: 'dark' }, { w: 412, h: 915, theme: 'light', easy: true }, { w: 360, h: 740, theme: 'dark', easy: true }, { w: 820, h: 1180, theme: 'light' },
  ];
  for (const c of configs) {
    const tag = `${c.w}x${c.h}-${c.theme}${c.easy ? '-easy' : ''}`;
    if (only && !tag.includes(only)) continue;
    const ctx = await browser.newContext({ viewport: { width: c.w, height: c.h }, deviceScaleFactor: 2, hasTouch: true });
    await ctx.addInitScript((c) => { if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, theme: c.theme, easy: !!c.easy, haptics: false })) }, c);
    await ctx.route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'WA' }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const check = async (screen, opts = {}) => {
      await page.waitForTimeout(opts.wait ?? 650);
      const issues = await page.evaluate(auditPage);
      if (opts.bottom) { issues.push(...await page.evaluate(auditBottom)); await page.waitForTimeout(250); }
      await page.screenshot({ path: OUT + `${tag}--${screen}.png` });
      report.push({ tag, screen, issues });
    };
    const understand = async (text) => {
      if (c.easy) { await page.getByRole('button', { name: 'Talk to your home' }).click(); await page.getByLabel('Type instead').fill(text); await page.getByRole('button', { name: 'Review' }).click(); }
      else { await page.getByLabel('Message your household').fill(text); await page.getByLabel('Review and send').click(); }
    };
    try {
      await page.goto(BASE + '/app');
      await check('01-home-empty', { bottom: true });
      // talk panel
      await page.getByRole('button', { name: 'Talk to your home' }).click();
      await check('02-talk-panel', { wait: 900 });
      await page.getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(400);
      // add people by voice (typed)
      await understand('Kamala is my maid she speaks Kannada 4500 a month and my driver is Arjun');
      await page.getByRole('dialog', { name: 'Add people' }).waitFor();
      await check('03-add-people', { wait: 1000 });
      await page.keyboard.press('Escape'); await page.waitForTimeout(400);
      // sample household
      await page.getByRole('button', { name: 'Try a sample household' }).click();
      await page.evaluate(() => (document.getElementById('u-page') || document.scrollingElement).scrollTo(0, 0));
      await check('04-home-top');
      await understand(LINE);
      await page.getByRole('button', { name: /Send to \d/ }).waitFor();
      await check('05-review', { wait: 1100 });
      await page.evaluate(() => { const s = document.querySelector('.u-sheet'); s && s.scrollTo(0, s.scrollHeight); });
      await check('06-review-end', { wait: 400 });
      await page.getByRole('button', { name: /Send to \d/ }).click();
      await check('07-home-sent-with-toast', { wait: 900 });
      await page.waitForTimeout(7200);
      await check('08-home-sent', { bottom: true });
      // ask your home: a question is answered, never sent
      await understand('How much do I owe Sunita this month?');
      await page.getByRole('dialog', { name: 'Answer' }).waitFor();
      await check('08b-ask-answer', { wait: 900 });
      await page.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(500);
      await page.locator('.u-wa-next').last().click();
      await check('09-home-whatsapp-toast', { wait: 700 });
      await page.waitForTimeout(4300);
      // a reply with chips
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('unisay:v2')); s.messages.push({ id: 'r1', helperId: 'sunita', from: 'helper', kind: 'reply', createdAt: Date.now(), en: 'Didi, the gas is almost finished, and I need a ₹500 advance.', native: 'দিদি, গ্যাস প্রায় শেষ, আর আমার ৫০০ টাকা অ্যাডভান্স লাগবে।', nativeLang: 'bn', translated: 'preset', chips: [{ id: 'c1', kind: 'shopping', label: 'Add gas cylinder to shopping list', item: 'Gas cylinder' }, { id: 'c2', kind: 'advance', label: 'Approve ₹500 advance', amount: 500 }] }); localStorage.setItem('unisay:v2', JSON.stringify(s)); });
      await page.reload(); await page.waitForTimeout(900);
      await check('10-home-reply', { bottom: true });
      // person sheet + edit form
      await page.evaluate(() => (document.getElementById('u-page') || document.scrollingElement).scrollTo(0, 0));
      await page.waitForTimeout(300);
      await page.locator('.u-person').first().click();
      await check('11-person', { wait: 900 });
      await page.getByRole('button', { name: /Add WhatsApp number/ }).click();
      await check('12-person-edit', { wait: 700 });
      await page.getByLabel('WhatsApp number').fill('98765');
      await page.evaluate(() => { const s = document.querySelector('.u-sheet'); s && s.scrollTo(0, s.scrollHeight); });
      await check('13-person-edit-end', { wait: 400 });
      await page.keyboard.press('Escape'); await page.waitForTimeout(450);
      // People, fan menu
      await page.goto(BASE + '/app/people');
      await check('14-people', { bottom: true });
      await page.getByRole('button', { name: 'Quick actions' }).click();
      await check('15-people-menu', { wait: 800 });
      await page.getByRole('button', { name: 'Close' }).click(); await page.waitForTimeout(400);
      // Ledger
      await page.goto(BASE + '/app/ledger');
      await check('16-ledger-top');
      await check('17-ledger-end', { bottom: true });
      // Settings
      await page.goto(BASE + '/app');
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: 'Settings' }).click();
      await check('18-settings', { wait: 900 });
      await page.evaluate(() => { const s = document.querySelector('.u-sheet'); s && s.scrollTo(0, s.scrollHeight); });
      await check('19-settings-end', { wait: 400 });
      await page.keyboard.press('Escape'); await page.waitForTimeout(450);
      // drawer
      await page.getByRole('button', { name: 'Menu' }).click();
      await check('20-drawer', { wait: 800 });
      await page.mouse.click(c.w - 6, c.h / 2); await page.waitForTimeout(450);
      // helper phone
      await page.goto(BASE + '/h/sunita');
      await check('21-helper-phone', { bottom: true });
      await page.getByRole('button', { name: /Demo replies/ }).click();
      await check('22-helper-demo-replies', { wait: 700 });
      // listen page with reply buttons
      const link = await page.evaluate(() => {
        const note = { t: 'Sunita, শুক্রবার থেকে শনিবার পর্যন্ত আপনার ছুটি, টাকা কাটা হবে না।', l: 'bn', n: 'Sunita', f: 'Dakshesh', r: '919000012345' };
        const bytes = new TextEncoder().encode(JSON.stringify(note)); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b) });
        return '/n/#' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      });
      await page.goto(BASE + link);
      await check('23-listen', { bottom: true });
      // Ask tab: empty, then an answer worked out on this phone
      await page.goto(BASE + '/app/ask');
      await check('24-ask-empty', { bottom: true });
      await page.getByLabel('Ask Unisay').fill('How much do I owe everyone this month?'); await page.getByLabel('Send question').click();
      await page.waitForSelector('.u-ask-answer:not(.live)');
      await check('25-ask-answer', { bottom: true });
      // The pay slip, as the helper sees it
      await page.goto(BASE + '/app/ledger'); await page.waitForTimeout(500);
      const slip = await page.getByText(/^See what .* gets$/).getAttribute('href');
      await page.goto(BASE + '/p/' + slip.slice(slip.indexOf('#')));
      await check('26-slip');
      await check('27-slip-end', { bottom: true });
      // A custom job with its own emoji
      await page.goto(BASE + '/app'); await page.waitForTimeout(500);
      await page.getByRole('button', { name: 'Add a person' }).click(); await page.waitForTimeout(600);
      await page.locator('label.u-field', { hasText: /^Job/ }).locator('select').first().selectOption('__new');
      await page.getByLabel('Job name').fill('Gardener');
      await page.getByRole('button', { name: /Emoji for this job/ }).click();
      await check('28-custom-job', { wait: 500 });
    } catch (e) {
      report.push({ tag, screen: 'SCRIPT STOPPED', issues: [{ k: String(e).slice(0, 300) }] });
      await page.screenshot({ path: OUT + `${tag}--ERROR.png` }).catch(() => {});
    }
    if (errors.length) report.push({ tag, screen: 'PAGE ERRORS', issues: errors.map((k) => ({ k })) });
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(OUT + 'report.json', JSON.stringify(report, null, 1));
  let n = 0;
  for (const r of report) for (const i of r.issues) { n++; console.log(`${r.tag} | ${r.screen} | ${i.k} | ${i.el ?? ''} | ${JSON.stringify({ ...i, k: undefined, el: undefined })}`); }
  console.log(`\n${report.length} screens checked, ${n} findings`);
})();
