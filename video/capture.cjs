// Captures the real Unisay screens for the film from the build served on http://localhost:4173.
// Sample household only, light theme, no keys, no employer name, browser clock on Monday 7 Dec 2026
// (so the notes say "Friday to Sunday"). Phone size 390 x 844 at 4x device scale.
// Pictures go to video/assets/shots/, the app's own words and the tap positions to video/assets/data.json.
// Run: node video/capture.cjs   then   python3 video/prep.py
// The preview server must be running; nothing in the app is changed.
const path = require('path'); const fs = require('fs');
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const SITE = 'https://dakshu007.github.io/scalar-wisperflow-hackaton/';
const OUT = path.join(__dirname, 'assets', 'shots') + '/';
fs.mkdirSync(OUT, { recursive: true });
const LINE = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.';
const W = 390, H = 844, DSF = Number(process.env.DSF || 4);

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const data = { line: LINE, dsf: DSF, rects: {} };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DSF, hasTouch: true, permissions: ['microphone'] });
  await ctx.clock.install({ time: new Date('2026-12-07T10:00:00') });
  await ctx.addInitScript(() => {
    try {
      if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, haptics: false, theme: 'light' }));
      window.confirm = () => true;
      // A recogniser the capture script drives by hand: window.__hear('words so far', final)
      delete window.SpeechRecognition;
      window.webkitSpeechRecognition = class {
        start() { window.__rec = this; }
        stop() { this.onend && this.onend(); }
        abort() {}
      };
      window.__hear = (text, final) => { const r = window.__rec; if (r && r.onresult) r.onresult({ results: [Object.assign([{ transcript: text }], { isFinal: !!final })] }); };
      // A phone that has a voice for every language, and stays silent during the capture.
      if (window.speechSynthesis) {
        const voices = ['en-IN', 'hi-IN', 'bn-IN', 'or-IN', 'ta-IN', 'te-IN', 'kn-IN'].map((lang) => ({ lang, name: lang, voiceURI: lang, localService: true, default: lang === 'en-IN' }));
        window.speechSynthesis.getVoices = () => voices;
        window.speechSynthesis.speak = () => {};
        window.speechSynthesis.cancel = () => {};
        try { Object.defineProperty(SpeechSynthesisUtterance.prototype, 'voice', { set() {}, get() { return null; } }); } catch {}
      }
    } catch {}
  });
  await ctx.route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'WA' }));
  await ctx.route('https://api.mymemory.translated.net/**', (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 200)));
  const shot = async (name, p = page, opts = {}) => { await p.screenshot({ path: OUT + name + '.png', animations: 'disabled', ...opts }); console.log('shot', name); };
  const wait = (ms) => page.waitForTimeout(ms);
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')));
  const rect = (sel, p = page) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
  const rectOfText = (sel, re, p = page) => p.evaluate(([s, re]) => { const e = [...document.querySelectorAll(s)].filter((e) => new RegExp(re).test(e.innerText || e.getAttribute('aria-label') || '')).pop(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, text: e.innerText }; }, [sel, re]);
  // A very wide, soft shadow under a round button comes out as a hard block when the page is drawn at 4x without a graphics card.
  // Those shadows are left out of the pictures of the helper's pages (nothing else on the page is touched).
  const flat = (p) => p.evaluate(() => { for (const e of document.querySelectorAll('button')) { const sh = getComputedStyle(e).boxShadow; if (sh && sh !== 'none' && sh.split(/,(?![^(]*\))/).some((x) => { const m = /(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px/.exec(x); return m && Number(m[3]) >= 30; })) e.style.setProperty('box-shadow', 'none', 'important'); } });
  const noToast = async (p = page) => { for (let i = 0; i < 40; i++) { const n = await p.evaluate(() => [...document.querySelectorAll('.u-toast, [role=status]')].filter((e) => !e.closest('.u-talk-panel') && e.getBoundingClientRect().height > 20 && /Undo|Pick |Sent to|Added|Approved|WhatsApp\./.test(e.innerText || '')).length); if (!n) return; await p.waitForTimeout(500); } };

  // 1. Home with the sample household. The sample's employer name is cleared: the film shows no name.
  await page.goto(BASE + '/app'); await wait(900);
  await page.getByRole('button', { name: 'Try a sample household' }).click(); await wait(700);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('unisay:v2')); s.settings.employerName = ''; localStorage.setItem('unisay:v2', JSON.stringify(s)); });
  await page.reload(); await wait(1500);
  await shot('home');
  data.rects.talk = await rect('.u-composer .u-talk');

  // 2. The talk panel: empty, then with the whole sentence (the film writes the words itself, in step with the big type).
  await page.locator('.u-composer .u-talk').click(); await wait(1600);
  await shot('talk-0');
  data.rects.finish = await rect('.u-talk-round.live');
  data.rects.talkOrb = await rect('.u-talk-orb svg');
  data.rects.talkText = await rect('.u-talk-text');
  data.rects.talkPanel = await rect('.u-talk-panel');
  data.talkTextStyle = await page.evaluate(() => { const cs = getComputedStyle(document.querySelector('.u-talk-text')); return { fontSize: cs.fontSize, lineHeight: cs.lineHeight, fontWeight: cs.fontWeight, color: cs.color, textAlign: cs.textAlign, letterSpacing: cs.letterSpacing, padding: cs.padding, minHeight: cs.minHeight }; });
  await page.evaluate(([t]) => window.__hear(t, false), [LINE]); await wait(500);
  await shot('talk-full');
  data.rects.talkTextFull = await rect('.u-talk-text');
  data.rects.talkPanelFull = await rect('.u-talk-panel');
  data.rects.finishFull = await rect('.u-talk-round.live');
  data.rects.talkOrbFull = await rect('.u-talk-orb svg');

  // 3. Finish -> the review sheet.
  await page.evaluate(([t]) => window.__hear(t, true), [LINE]); await wait(200);
  await page.getByLabel('Finish speaking').click();
  const sendBtn = page.locator('.u-sticky-actions .u-btn.primary');
  await sendBtn.waitFor({ timeout: 25000 }); await wait(3500);
  const reviewInfo = () => page.evaluate(() => {
    const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
    const sheet = document.querySelector('.u-sheet');
    const sc = [sheet, ...sheet.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) || sheet;
    return { sheet: r(sheet), scroller: r(sc), scrollTop: sc.scrollTop, scrollH: sc.scrollHeight, clientH: sc.clientHeight, radius: getComputedStyle(sheet).borderTopLeftRadius, sticky: r(document.querySelector('.u-sticky-actions')), notice: r(document.querySelector('.u-notice')), impact: r(document.querySelector('.u-impact')),
      cards: [...document.querySelectorAll('.u-review-card')].map(r), send: r(document.querySelector('.u-sticky-actions .u-btn.primary')), add: r([...document.querySelectorAll('.u-notice button')].find((b) => /Add paid leave/.test((b.innerText || '') + (b.getAttribute('aria-label') || '')))) };
  });
  const scrollSheet = (y) => page.evaluate((y) => { const sheet = document.querySelector('.u-sheet'); const sc = [sheet, ...sheet.querySelectorAll('*')].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) || sheet; sc.scrollTo(0, y); return sc.scrollTop; }, y);
  // The sheet from top to bottom in steps: prep.py joins them into one long strip the film can scroll.
  const strip = async (tag) => {
    await scrollSheet(0); await wait(250);
    const info = await reviewInfo(); const max = info.scrollH - info.clientH; const tops = [];
    for (let i = 0, y = 0; ; i++) { const at = await scrollSheet(y); await wait(220); await shot(`${tag}-${i}`); tops.push(at); if (y >= max) break; y = Math.min(max, y + 300); }
    data[tag] = { tops, info: { ...info, scrollTop: 0 }, end: await reviewInfo() };
    await scrollSheet(0); await wait(200);
  };
  data.review = await page.evaluate(() => ({
    notice: (document.querySelector('.u-notice') || {}).innerText,
    impact: (document.querySelector('.u-impact') || {}).innerText,
    send: document.querySelector('.u-sticky-actions .u-btn.primary').innerText,
    cards: [...document.querySelectorAll('.u-review-card')].map((c) => c.innerText),
  }));
  await strip('reviewA');
  await page.getByRole('button', { name: 'Add paid leave for Lakshmi' }).click(); await wait(1200);
  data.reviewAfter = await page.evaluate(() => ({
    impact: (document.querySelector('.u-impact') || {}).innerText,
    send: document.querySelector('.u-sticky-actions .u-btn.primary').innerText,
    cards: [...document.querySelectorAll('.u-review-card')].map((c) => c.innerText),
  }));
  await strip('reviewB');

  // 4. Send to 5. The notes' own words are read from the app's state: the film never retypes them.
  await sendBtn.click(); await wait(1500);
  await noToast(); await wait(800);
  await page.evaluate(() => { const e = [...document.querySelectorAll('.u-wa-next')].pop(); e && e.scrollIntoView({ block: 'center' }); }); await wait(400);
  await page.evaluate(() => window.scrollBy(0, 60)); await wait(300);
  await shot('wa-0');
  const waInfo = () => page.evaluate(() => { const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, text: e.innerText }; }; return { next: r([...document.querySelectorAll('.u-wa-next')].pop()), rows: [...document.querySelectorAll('.u-wa')].slice(-5).map(r) }; });
  data.rects.wa0 = await waInfo();
  const st = await state();
  const byId = Object.fromEntries(st.helpers.map((h) => [h.id, h]));
  data.helpers = st.helpers.map((h) => ({ id: h.id, name: h.name, role: h.role, lang: h.lang, color: h.color }));
  data.notes = st.messages.filter((m) => m.batchId && !m.id.startsWith('seed')).map((m) => ({ helperId: m.helperId, name: byId[m.helperId].name, lang: m.nativeLang, en: m.en, native: m.native }));

  // 5. The WhatsApp stepper: one tap per helper.
  data.wa = [await page.evaluate(() => [...document.querySelectorAll('.u-wa-next')].pop().innerText)];
  for (let i = 1; i <= 5; i++) {
    await page.locator('.u-wa-next').last().click(); await wait(900);
    for (const p of ctx.pages()) if (p !== page) await p.close();
    await page.bringToFront(); await noToast(); await wait(600);
    data.wa.push(await page.evaluate(() => { const e = [...document.querySelectorAll('.u-wa-next, .u-wa-done')].pop(); return e ? e.innerText : null; }));
    await shot('wa-' + i);
    data.rects['wa' + i] = await waInfo();
  }

  // 6. The helpers' side: the helper-phone view of each person (the note with its play button).
  const hp = await ctx.newPage();
  for (const h of data.helpers) { await hp.goto(BASE + '/h/' + h.id); await hp.waitForTimeout(1100); await shot('helper-' + h.id, hp); }
  // The page Sunita opens from WhatsApp (no employer name on it).
  const sunitaNote = data.notes.find((n) => n.helperId === 'sunita');
  const lp = await ctx.newPage();
  await lp.goto(BASE + '/app'); await lp.waitForTimeout(300);
  const enc = (o) => lp.evaluate((o) => { const bytes = new TextEncoder().encode(JSON.stringify(o)); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b) }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, o);
  const nHash = await enc({ t: sunitaNote.native, l: 'bn', n: 'Sunita', r: '919000012345' });
  await lp.goto(BASE + '/n/#' + nHash); await lp.waitForTimeout(1500);
  await flat(lp); await shot('listen', lp);
  const listenInfo = () => lp.evaluate(() => { const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, text: e.innerText }; }; return { from: r(document.querySelector('.u-listen-from')), play: r(document.querySelector('.u-listen-play')), cta: r(document.querySelector('.u-listen-cta')), card: r(document.querySelector('.u-listen-card')), cardText: r(document.querySelector('.u-listen-card p')), wave: r(document.querySelector('.u-listen-card svg, .u-listen-card .u-wave, .u-listen-card > :first-child')), ok: r(document.querySelector('.u-listen-reply .ok')), mic: r(document.querySelector('.u-listen-reply button')), said: r(document.querySelector('.u-listen-said')), go: r(document.querySelector('.u-listen-said .go')) }; });
  data.listen = await listenInfo();
  await lp.locator('.u-listen-play').click(); await lp.waitForTimeout(900);
  await flat(lp); await shot('listen-playing', lp);
  data.listenPlaying = await listenInfo();
  await lp.locator('.u-listen-play').click().catch(() => {}); await lp.waitForTimeout(600);
  await flat(lp); await shot('listen-played', lp);

  // 7. Her reply (the app's demo reply) on the helper-phone view, and what the employer sees.
  await hp.goto(BASE + '/h/sunita'); await hp.waitForTimeout(1000);
  await hp.getByRole('button', { name: /Demo replies/ }).click(); await hp.waitForTimeout(600);
  await hp.locator('.u-hp-foot .u-card').first().click(); await hp.waitForTimeout(1500);
  await page.bringToFront(); await wait(1500); await noToast(); await wait(800);
  const st2 = await state();
  data.reply = st2.messages.filter((m) => m.from === 'helper' && m.helperId === 'sunita').map((m) => ({ en: m.en, native: m.native, chips: (m.chips || []).map((c) => c.label) })).pop();
  // Now the same words on the page she opened from WhatsApp: tap the mic, the words appear, the green button sends them.
  await lp.bringToFront();
  await lp.locator('.u-listen-reply button').first().click(); await lp.waitForTimeout(700);
  await flat(lp); await shot('listen-hearing', lp);
  await lp.evaluate(([t]) => window.__hear(t, true), [data.reply.native]); await lp.waitForTimeout(300);
  await lp.evaluate(() => window.__rec && window.__rec.onend && window.__rec.onend()); await lp.waitForTimeout(900);
  await lp.evaluate(() => { const e = document.querySelector('.u-listen-said'); e && e.scrollIntoView({ block: 'end' }); window.scrollBy(0, 40); }); await lp.waitForTimeout(400);
  await flat(lp); await shot('listen-said', lp);
  data.listenSaid = await listenInfo();
  data.listenSaid.scrollY = await lp.evaluate(() => scrollY);

  await page.bringToFront();
  await page.evaluate(() => { const c = [...document.querySelectorAll('.u-chip')].find((c) => /Approve ₹500/.test(c.textContent)); c && c.scrollIntoView({ block: 'center' }); }); await wait(500);
  await shot('home-reply');
  const chipInfo = () => page.evaluate(() => { const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, text: e.innerText }; }; const chips = [...document.querySelectorAll('.u-chip')]; const card = chips.length ? chips[0].closest('.u-card, .u-bubble, article, .u-reply') : null; return { chips: chips.map(r), card: r(card), scrollY }; });
  data.rects.reply = await chipInfo();
  await page.getByRole('button', { name: /Approve ₹500/ }).click(); await wait(1200); await noToast(); await wait(800);
  await shot('home-approved');
  data.rects.approved = await chipInfo();

  // 8. The Ledger: Sunita's bill.
  await page.goto(BASE + '/app/ledger'); await wait(1500);
  await shot('ledger');
  data.ledger = await page.evaluate(() => document.body.innerText.slice(0, 900));
  data.rects.ledger = { hears: await rectOfText('div, p, section', '^Sunita hears, in Bengali'), play: await rectOfText('button', '^Play$'), total: await rectOfText('div, p, strong, b, span', '^₹5,500$') };
  // The slip page shows its "It is correct" button only when the home has a WhatsApp number: a made-up one, never shown.
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('unisay:v2')); s.settings.phone = '9000012345'; localStorage.setItem('unisay:v2', JSON.stringify(s)); });
  await page.reload(); await wait(1500);
  const slipHref = await page.getByText(/^See what .* gets$/).getAttribute('href');
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('unisay:v2')); s.settings.phone = ''; localStorage.setItem('unisay:v2', JSON.stringify(s)); });
  await page.reload(); await wait(1200);

  // 9. Ask your home.
  await page.goto(BASE + '/app'); await wait(1200);
  await page.getByLabel('Message your household').fill('How much do I owe Sunita this month?');
  await page.getByLabel('Review and send').click();
  await page.getByRole('dialog', { name: 'Answer' }).waitFor(); await wait(1500);
  await shot('answer');
  data.answer = await page.getByRole('dialog', { name: 'Answer' }).innerText();
  data.rects.answer = await rect('.u-sheet');
  await page.getByRole('button', { name: 'Done' }).click(); await wait(600);

  // 10. Also inside: her pay slip, her door, her page in the app (a word a day, the next festival), today at home.
  await lp.bringToFront();
  await lp.goto(BASE + '/p/' + slipHref.slice(slipHref.indexOf('#'))); await lp.waitForTimeout(1500);
  await shot('slip', lp);
  await lp.setViewportSize({ width: W, height: 1120 }); await lp.waitForTimeout(700);
  await shot('slip-tall', lp);
  await lp.setViewportSize({ width: W, height: H }); await lp.waitForTimeout(500);
  data.rects.slip = { buttons: await lp.evaluate(() => [...document.querySelectorAll('button, a')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, w: b.width, h: b.height, text: e.innerText, label: e.getAttribute('aria-label') }; })), doc: await lp.evaluate(() => ({ h: document.documentElement.scrollHeight })) };
  data.slip = await lp.evaluate(() => document.body.innerText.slice(0, 900));
  const dHash = await enc({ n: 'Sunita', l: 'bn', r: '919000012345' });
  await lp.goto(BASE + '/d/#' + dHash); await lp.waitForTimeout(1500);
  await flat(lp); await shot('door', lp);
  data.rects.door = await lp.evaluate(() => [...document.querySelectorAll('.u-door-grid button')].map((e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }));
  await page.bringToFront();
  await page.goto(BASE + '/app/people'); await wait(1000);
  await page.locator('.u-item', { hasText: 'Sunita' }).first().click(); await page.waitForSelector('.u-person-more'); await wait(800);
  await shot('person');
  data.person = await page.evaluate(() => (document.querySelector('.u-sheet') || document.body).innerText.slice(0, 700));
  data.rects.person = { sheet: await rect('.u-sheet'), more: await rect('.u-person-more') };
  await page.getByRole('button', { name: 'Talk together' }).click(); await wait(1200);
  await shot('talk-together');
  data.rects.together = { panel: await rect('.u-together'), empty: await rectOfText('p, div', '^Nothing said yet') };
  await page.goto(BASE + '/app/ask'); await wait(1000);
  await page.getByLabel('Ask Unisay').fill('What is happening at home today?');
  await page.getByLabel('Send question').first().click(); await wait(2800);
  await shot('ask-today');
  data.today = await page.evaluate(() => document.body.innerText.slice(0, 600));

  fs.writeFileSync(path.join(__dirname, 'assets', 'data.json'), JSON.stringify(data, null, 1));

  // The QR code for the end card: the web app itself (it opens in the browser, nothing to install), made here with the repo's own package.
  const QR = require(path.join(__dirname, '..', 'node_modules', 'qrcode'));
  const qr = QR.create(SITE + 'app', { errorCorrectionLevel: 'M' });
  fs.writeFileSync(path.join(__dirname, 'assets', 'qr.json'), JSON.stringify({ size: qr.modules.size, url: SITE + 'app', data: Array.from(qr.modules.data) }));
  await browser.close();
  console.log('done');
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
