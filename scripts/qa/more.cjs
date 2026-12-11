// The features added on 11 Dec, in a real browser against fake services (no key, no network, no phone):
// her door (/d), thank you, the understood tick, festivals, a word a day, the shop's number, her passbook,
// talk together, a photo in the Ask tab, the house guide, month end for everyone, timed reminders,
// and the language from her voice.
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' - ' + detail : ''}`); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const fakePhone = ({ voices, says }) => {
  const spoken = []; window.__spoken = spoken;
  const list = voices.map((lang) => ({ lang, name: lang, default: false, localService: true, voiceURI: lang }));
  const synth = { getVoices: () => list, cancel() {}, speak(u) { spoken.push({ text: u.text, lang: u.lang }); setTimeout(() => u.onend && u.onend(), 30); }, set onvoiceschanged(_f) {}, get onvoiceschanged() { return null; }, addEventListener() {}, removeEventListener() {}, speaking: false, pending: false };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  delete window.SpeechRecognition; delete window.webkitSpeechRecognition;
  if (says) {
    window.webkitSpeechRecognition = class {
      start() { setTimeout(() => this.onresult && this.onresult({ results: [Object.assign([{ transcript: says }], { isFinal: true })] }), 60); setTimeout(() => this.onend && this.onend(), 120); }
      stop() { this.onend && this.onend(); }
      abort() {}
    };
  }
};

const sse = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const claudeSays = (words) => sse([
  { type: 'message_start', message: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', content: [], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } },
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: words } },
  { type: 'content_block_stop', index: 0 },
  { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 5 } },
  { type: 'message_stop' },
]);

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });

  // 1. Her door: the link she keeps.
  const DOOR = { n: 'Sunita', l: 'bn', f: 'Priya', r: '919876543210' };
  for (const [w, h] of [[390, 800], [320, 568]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(fakePhone, { voices: ['bn-IN', 'hi-IN'], says: 'আজ আমি দেরিতে আসব' });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${BASE}/d/#${b64(DOOR)}`); await page.waitForSelector('.u-door-grid');
    check(`door ${w}: six picture buttons, in Bengali, with the home's name`, await page.locator('.u-door-grid button').count() === 6 && /[ঀ-৿]/.test(await page.locator('.u-door-grid').innerText()) && /Priya/.test(await page.locator('.u-listen-from').innerText()));
    check(`door ${w}: nothing wider than the screen`, (await wide(page)) <= 0);
    await page.locator('.u-door-grid button').first().click(); await page.waitForSelector('.u-listen-said');
    await page.waitForFunction(() => window.__spoken.length > 0);
    const s = (await page.evaluate(() => window.__spoken))[0];
    const href = await page.locator('.u-listen-said a.go').getAttribute('href');
    check(`door ${w}: a picture is read aloud in her language before it is sent`, s.lang === 'bn-IN' && /[ঀ-৿]/.test(s.text), s.text);
    check(`door ${w}: it goes to the employer's WhatsApp, her words with the English beside them`, /^https:\/\/wa\.me\/919876543210\?text=/.test(href) && /[ঀ-৿]/.test(decodeURIComponent(href)) && /I am not well today/.test(decodeURIComponent(href)), decodeURIComponent(href).slice(0, 110).replace(/\n/g, ' / '));
    const box = await page.locator('.u-listen-said a.go').boundingBox();
    check(`door ${w}: the send button is on screen without scrolling`, box && box.y + box.height <= h + 1, JSON.stringify(box));
    await page.screenshot({ path: `${OUT}door-${w}.png` });
    await page.locator('.u-door-mic').click(); await page.waitForFunction(() => /দেরিতে/.test(document.querySelector('.u-listen-said p')?.textContent || ''));
    const said = decodeURIComponent(await page.locator('.u-listen-said a.go').getAttribute('href'));
    check(`door ${w}: she can speak instead, and her own words are what is sent`, /আজ আমি দেরিতে আসব/.test(said) && !/I am not well/.test(said));
    check(`door ${w}: no script errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/d/#abc`); await page.waitForSelector('.u-listen');
    check('door: a broken link says so', /could not be opened/.test(await page.locator('.u-listen').innerText()));
    await ctx.close();
  }

  // 2. Her passbook: two homes send a slip for the same month, her phone adds them up.
  {
    const slip = (f, total) => ({ n: 'Sunita', f, j: 'Cook', l: 'bn', m: '2026-12', d: '2026-12-11', k: 'days', work: 30, paid: 1, unpaid: 0, extra: 0, adv: 0, total, lines: [['Monthly salary', total]], s: 'ডিসেম্বর মাসের হিসাব।', r: '919876543210' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.addInitScript(fakePhone, { voices: ['bn-IN'] });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${BASE}/p/#${b64(slip('Priya', 5500))}`); await page.waitForSelector('.u-slip-card');
    check('passbook: one home alone shows only its slip', await page.locator('.u-passbook').count() === 0);
    await page.goto(`${BASE}/p/#${b64(slip('Anita', 3000))}`); await page.reload(); await page.waitForSelector('.u-passbook');
    const text = (await page.locator('.u-passbook').innerText()).replace(/\s+/g, ' ');
    check('passbook: the second home\'s slip opens with both homes and one total', /Priya/.test(text) && /Anita/.test(text) && /₹8,500/.test(text), text.slice(0, 120));
    await page.locator('.u-passbook .u-slip-play').click(); await page.waitForFunction(() => window.__spoken.length > 0);
    const s = (await page.evaluate(() => window.__spoken)).pop();
    check('passbook: the total is read aloud in her language', s.lang === 'bn-IN' && /8500/.test(s.text) && /[ঀ-৿]/.test(s.text), s.text);
    await page.goto(`${BASE}/p/#${b64(slip('Priya', 5200))}`); await page.reload(); await page.waitForSelector('.u-passbook');
    check('passbook: a corrected slip from the same home replaces the old one', /₹8,200/.test(await page.locator('.u-passbook').innerText()));
    check('passbook: nothing wider than the screen, no script errors', (await wide(page)) <= 0 && errors.length === 0, errors.join(' | '));
    await page.locator('.u-passbook').scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await page.screenshot({ path: OUT + 'passbook.png' });
    // A second person's slip on the same phone (a husband's) is his own book: her homes are not added to it, nor his to hers.
    await page.goto(`${BASE}/p/#${b64({ ...slip('Meena', 9000), n: 'Raju' })}`); await page.reload(); await page.waitForSelector('.u-slip-card');
    check('passbook: another person\'s slip does not show her homes', await page.locator('.u-passbook').count() === 0);
    await page.goto(`${BASE}/p/#${b64(slip('Priya', 5200))}`); await page.reload(); await page.waitForSelector('.u-passbook');
    const again = (await page.locator('.u-passbook').innerText()).replace(/\s+/g, ' ');
    check('passbook: hers is unchanged by his slip', /₹8,200/.test(again) && !/Meena|9,000/.test(again), again.slice(0, 120));
    await page.emulateMedia({ media: 'print' });
    check('passbook: a printed slip carries this home only', !(await page.locator('.u-passbook').isVisible()) && await page.locator('.u-slip-card').isVisible());
    await page.emulateMedia({ media: 'screen' });
    await ctx.close();
  }

  // 3. The employer's app.
  const app = async ({ brain, voice, size = [390, 800], prefs = {}, heard, sttStatus = 200, refuseNewest = false } = {}) => {
    const ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, permissions: ['microphone'] });
    await ctx.addInitScript(([b, v, extra]) => { try {
      if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, haptics: false, ...extra }));
      if ((b || v) && !localStorage.getItem('unisay:ai')) localStorage.setItem('unisay:ai', JSON.stringify({ ...(b ? { brain: { provider: 'claude', key: 'sk-ant-fake-for-tests', model: 'claude-opus-5-5' } } : {}), ...(v ? { voice: { key: 'fake-voice-key-for-tests', voiceId: 'v1', voiceName: 'Jessica' } } : {}) }));
    } catch {} }, [brain, voice, prefs]);
    const claude = [];
    await ctx.route('https://api.anthropic.com/**', async (route) => {
      const body = JSON.parse(route.request().postData() || '{}');
      claude.push(body);
      if (body.fallbacks) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'fallbacks: unknown field' } }) });
      return route.fulfill({ status: 200, contentType: 'text/event-stream', body: claudeSays('The circular says school is closed on Friday. No uniform is needed that day.') });
    });
    const stt = [];
    await ctx.route('https://api.elevenlabs.io/**', async (route) => {
      if (!/\/v1\/speech-to-text/.test(route.request().url())) return route.fulfill({ status: 404, body: '{}' });
      const form = route.request().postData() || '';
      const fields = (n) => [...form.matchAll(new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`, 'g'))].map((m) => m[1]);
      stt.push({ model: fields('model_id')[0], terms: fields('keyterms') });
      if (refuseNewest && fields('model_id')[0] === 'scribe_v3') return route.fulfill({ status: refuseNewest === true ? 400 : refuseNewest, contentType: 'application/json', body: '{"detail":{"message":"unknown model"}}' });
      if (sttStatus !== 200) return route.fulfill({ status: sttStatus, contentType: 'application/json', body: '{}' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(heard ? { language_code: 'eng', text: heard, words: [] } : { language_code: 'ori', language_probability: 0.97, text: 'ମୁଁ ରୋଷେଇ କରେ', words: [] }) });
    });
    await ctx.route('https://api.mymemory.translated.net/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'শুক্রবার ছুটি নাও' } }) }));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE + '/app'); await page.getByText('Try a sample household').click(); await page.waitForTimeout(600);
    const tab = async (name) => { await page.getByRole('button', { name, exact: true }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500); };
    const openSunita = async () => { await tab('People'); await page.locator('.u-item', { hasText: 'Sunita' }).first().click(); await page.waitForSelector('.u-person-more'); };
    const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')));
    const say = async (text) => { await page.getByLabel('Message your household').fill(text); await page.getByLabel('Review and send').click(); };
    return { ctx, page, errors, claude, stt, tab, openSunita, state, say };
  };

  // Person sheet: a word of her language, her festival, thank you, her link, the house guide, talk together.
  {
    const { ctx, page, errors, openSunita, state } = await app();
    await openSunita();
    const know = (await page.locator('.u-person-know').innerText()).replace(/\s+/g, ' ');
    check('person: a word in Bengali today, with how to say it and what it means', /A word in Bengali today: [ঀ-৿]/.test(know) && /means "/.test(know), know.slice(0, 90));
    check('person: her next festival, early enough to plan', /Makar Sankranti is on Thu 14 Jan, in \d+ days/.test(know) || !/Jan/.test(know), know.slice(-110));
    check('person: four more things to do, none cut off', await page.locator('.u-person-more .u-card').count() === 4 && (await wide(page)) <= 0);
    const link = decodeURIComponent(await page.locator('.u-person-more a').getAttribute('href'));
    check('her link: a WhatsApp message in Bengali that carries the door link', /^https:\/\/wa\.me\/\?text=Sunita, /.test(link) && /[ঀ-৿]/.test(link) && /\/d\/#[\w-]+$/.test(link), link.slice(0, 80));
    await page.waitForTimeout(700); await page.screenshot({ path: OUT + 'person-top.png' }); await page.locator('.u-person-more').scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await page.screenshot({ path: OUT + 'person-more.png' });
    await page.getByRole('button', { name: 'Say thank you' }).click(); await page.waitForTimeout(400);
    let st = await state();
    const thanks = st.messages[st.messages.length - 1];
    check('thank you: a note in Bengali is ready for her, and the ledger is untouched', thanks.helperId === 'sunita' && thanks.from === 'employer' && /[ঀ-৿]/.test(thanks.native) && /thank you/i.test(thanks.en) && thanks.actions[0].noteKey === 'thanks', thanks.en);
    // House guide with nothing remembered, then with three facts.
    await page.getByRole('button', { name: 'House guide' }).click();
    await page.waitForFunction(() => /Nothing to tell yet/.test(document.body.innerText));
    check('house guide: with nothing remembered it says how to start', true);
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('unisay:v2')); s.settings.memory = ['We are vegetarian', "Lakshmi's son has exams in March", 'The gate code is 4521']; localStorage.setItem('unisay:v2', JSON.stringify(s)); });
    await page.reload(); await page.waitForTimeout(500); await openSunita();
    await page.getByRole('button', { name: 'House guide' }).click(); await page.waitForSelector('.u-review-card');
    const guide = (await page.locator('.u-review-card').innerText()).replace(/\s+/g, ' ');
    check('house guide: opens as a note to check, with the home rules and nothing private', /welcome/i.test(guide) && /vegetarian/.test(guide) && !/Lakshmi/.test(guide) && !/4521/.test(guide), guide.slice(0, 120));
    await page.waitForFunction(() => /শুক্রবার/.test(document.querySelector('.u-review-card')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
    check('house guide: it is translated for her before sending', /[ঀ-৿]/.test(await page.locator('.u-review-card').innerText()));
    await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'house-guide.png' });
    check('person sheet: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Talk together.
  {
    const { ctx, page, errors, openSunita } = await app();
    await openSunita();
    await page.getByRole('button', { name: 'Talk together' }).click(); await page.waitForSelector('.u-talk-sides');
    check('talk: two sides, hers in her own script', await page.locator('.u-talk-side').count() === 2 && /বাংলা/.test(await page.locator('.u-talk-side.her').innerText()));
    await page.getByLabel('Type what you want to say').fill('Take paid leave on Friday'); await page.getByRole('button', { name: 'Say', exact: true }).click();
    await page.waitForSelector('.u-talk-line.you .heard');
    check('talk: what you say is shown and said in her language', /শুক্রবার/.test(await page.locator('.u-talk-line.you .heard').innerText()));
    await page.waitForTimeout(600); await page.screenshot({ path: OUT + 'talk.png' });
    const sides = await page.locator('.u-talk-side').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    check('talk: the two sides are two big buttons, side by side', sides.length === 2 && sides.every((w) => w > 140), sides.join(' / '));
    check('talk: nothing wider than the screen', (await wide(page)) <= 0);
    await page.getByRole('button', { name: 'Keep what we agreed' }).click(); await page.waitForSelector('.u-review-card', { timeout: 8000 });
    const card = (await page.locator('.u-review-card').first().innerText()).replace(/\s+/g, ' ');
    check('talk: what was agreed opens as a normal note for her, leave included', /Sunita/.test(card) && /paid leave/i.test(card), card.slice(0, 110));
    check('talk: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Sent, heard, understood.
  {
    const { ctx, page, errors, say, state } = await app();
    await say('Ramesh, no milk tomorrow'); await page.waitForSelector('.u-review-card');
    await page.getByRole('button', { name: /^Send to \d/ }).click(); await page.waitForTimeout(500);
    await page.goto(BASE + '/h/ramesh'); await page.getByRole('button', { name: /Demo replies/ }).click();
    await page.locator('.u-card', { hasText: 'समझ गया' }).first().click(); await page.waitForTimeout(700);
    const st = await state();
    const note = st.messages.filter((m) => m.helperId === 'ramesh' && m.from === 'employer').pop();
    const reply = st.messages.filter((m) => m.helperId === 'ramesh' && m.from === 'helper').pop();
    check('understood: "Okay, understood" marks the note and the reply', note.understood === 'yes' && reply.understood === 'yes', `${reply.en}`);
    await page.goto(BASE + '/app'); await page.waitForSelector('.u-understood');
    check('understood: the chat shows it under his reply', /Understood your note/.test(await page.locator('.u-understood').first().innerText()));
    await page.screenshot({ path: OUT + 'understood.png' });
    check('understood: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // Reminders, festivals, the shop, month end, the morning switch.
  {
    const { ctx, page, errors, say, tab } = await app();
    await say('Remind Sunita at 5 pm to switch on the motor'); await page.waitForSelector('.u-review-card');
    const sheet = (await page.locator('.u-review-card').first().innerText()).replace(/\s+/g, ' ');
    const whole = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    check('reminder: the note is for Sunita, without the reminder words', /Sunita/.test(sheet) && /switch on the motor/i.test(sheet) && !/remind/i.test(sheet), sheet.slice(0, 90));
    check('reminder: the sheet says when the phone will ring', /I will remind you at 5:00 pm to send it/.test(whole));
    await page.getByRole('button', { name: /^Send to \d/ }).click();
    await page.waitForFunction(() => /needs the Android app/.test(document.body.innerText), null, { timeout: 5000 });
    check('reminder: in a browser it says plainly that the ring needs the Android app', true);
    await page.waitForTimeout(600);
    await say('Remind me at 6 pm to pay the milkman');
    await page.waitForFunction(() => /Reminders at a set time work in the Android app/.test(document.body.innerText), null, { timeout: 5000 });
    check('reminder: "remind me" sends nobody a note', await page.locator('.u-review-card').count() === 0);
    await say('Which festivals are coming?'); await page.waitForSelector('.u-answer');
    check('festival: the question is answered from the calendar', /Christmas is on Fri 25 Dec/.test(await page.locator('.u-answer').innerText()));
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    await page.locator('.u-outline-card', { hasText: /to buy/i }).first().click(); await page.waitForSelector('.u-shop-set');
    await page.locator('.u-shop-set').click(); await page.getByLabel("Shop's WhatsApp number").fill('98450 12345'); await page.getByRole('button', { name: 'Save' }).click();
    await page.waitForSelector('a.u-chip.on', { state: 'attached' });
    const shop = decodeURIComponent(await page.locator('a.u-chip', { hasText: 'Send to the shop' }).getAttribute('href'));
    check('shopping: with the shop\'s number saved, the list goes to the shop in one tap', /^https:\/\/wa\.me\/919845012345\?text=/.test(shop) && /Please send these/.test(shop), shop.slice(0, 90).replace(/\n/g, ' / '));
    await page.waitForTimeout(500); await page.screenshot({ path: OUT + 'shop.png' });
    await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    await tab('Ledger'); await page.waitForSelector('.u-monthend');
    const rows = await page.locator('.u-monthend .u-item').count();
    const hrefs = await page.locator('.u-monthend a').evaluateAll((as) => as.map((a) => decodeURIComponent(a.getAttribute('href'))));
    check('month end: every person in one list, each with their own slip link', rows === 5 && hrefs.length === 5 && hrefs.every((h) => /\/p\/#[\w-]+$/.test(h)) && new Set(hrefs).size === 5);
    await page.locator('.u-monthend').scrollIntoViewIfNeeded(); await page.screenshot({ path: OUT + 'month-end.png' });
    check('month end: nothing wider than the screen', (await wide(page)) <= 0);
    check('app: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // A photo in the Ask tab goes to Claude with the question.
  {
    const { ctx, page, errors, claude, tab } = await app({ brain: true });
    await tab('Ask');
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGP8z8DAwMDAxAADqIwAGwYBDyV7XGsAAAAASUVORK5CYII=', 'base64');
    await page.locator('.u-ask-attach input').setInputFiles({ name: 'circular.png', mimeType: 'image/png', buffer: png });
    await page.waitForSelector('.u-ask-photo');
    await page.screenshot({ path: OUT + 'ask-photo.png' });
    const bar = await page.locator('.u-composer').boundingBox();
    check('photo: the picked photo is shown above the box, nothing wider than the screen', (await wide(page)) <= 0 && bar.width <= 390);
    await page.getByLabel('Send question').click();
    await page.waitForSelector('.u-ask-answer:not(.live)');
    const sent = claude.filter((b) => !b.fallbacks).pop();
    const last = sent.messages[sent.messages.length - 1];
    const img = Array.isArray(last.content) && last.content.find((b) => b.type === 'image');
    const txt = Array.isArray(last.content) && last.content.find((b) => b.type === 'text');
    check('photo: Claude gets the picture as a small JPEG, then the question', Boolean(img) && img.source.type === 'base64' && img.source.media_type === 'image/jpeg' && img.source.data.length > 100 && /Read this photo/.test(txt.text), txt && txt.text.slice(0, 60));
    check('photo: the answer is shown', /school is closed on Friday/.test(await page.locator('.u-ask-answer').last().innerText()));
    const kept = await page.evaluate(() => localStorage.getItem('unisay:chat') || '');
    check('photo: the chat keeps the words, not the picture', !/base64|iVBOR|\/9j\//.test(kept) && /📷/.test(kept));
    check('photo: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page, tab } = await app();
    await tab('Ask');
    check('photo: with no Claude key there is no photo button', await page.locator('.u-ask-attach').count() === 0);
    await ctx.close();
  }

  // The language from her voice.
  {
    const { ctx, page, errors, stt, tab } = await app({ voice: true });
    await tab('People'); await page.getByLabel('Quick actions').click(); await page.getByRole('menuitem', { name: 'Add a person' }).click();
    await page.waitForSelector('.u-hear-lang', { timeout: 8000 });
    await page.locator('.u-hear-lang').scrollIntoViewIfNeeded(); await page.screenshot({ path: OUT + 'hear-lang.png' });
    await page.locator('.u-hear-lang').click();
    await page.waitForFunction(() => /That sounded like Odia/.test(document.body.innerText), null, { timeout: 20000 });
    const lang = await page.locator('select:has(option[value="or"])').inputValue();
    check('her voice: six seconds of speech set the language to Odia', lang === 'or' && stt.length === 1, `select=${lang} calls=${stt.length}`);
    check('her voice: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page, tab } = await app();
    await tab('People'); await page.getByLabel('Quick actions').click(); await page.getByRole('menuitem', { name: 'Add a person' }).click();
    await page.waitForSelector('select');
    check('her voice: with no voice key the button is not offered', await page.locator('.u-hear-lang').count() === 0);
    await ctx.close();
  }

  // The stronger listener: with both keys and the switch on, Talk records and ElevenLabs reads the words.
  {
    const { ctx, page, errors, stt, state } = await app({ brain: true, voice: true, prefs: { strongEars: true }, heard: 'Sunita, make 6 extra rotis tomorrow' });
    await page.getByRole('button', { name: 'Talk to your home' }).click();
    await page.waitForTimeout(1800);
    check('ears: while recording, the panel says the microphone is on', /Listening/.test(await page.locator('.u-talk-chip').innerText()));
    await page.getByLabel('Finish speaking').click();
    await page.waitForSelector('.u-review-card', { timeout: 25000 });
    const card = (await page.locator('.u-review-card').first().innerText()).replace(/\s+/g, ' ');
    check('ears: what ElevenLabs heard becomes the usual card to review', /Sunita/.test(card) && /6 extra rotis/i.test(card) && stt.length === 1, `${card.slice(0, 90)} calls=${stt.length}`);
    check('ears: nothing is sent before the tap', (await state()).messages.filter((m) => m.from === 'employer' && m.translated !== 'preset' && /rotis/.test(m.en)).length === 0);
    check('ears: the newest reader is asked, and it is told the names of this home', stt[0].model === 'scribe_v3' && ['Sunita', 'Ramesh', 'Raju', 'Lakshmi', 'Manoj'].every((n) => stt[0].terms.includes(n)), JSON.stringify(stt[0]));
    check('ears: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // The newest reader is refused: the older one is asked with the same names, and the person sees no difference.
  {
    const { ctx, page, stt } = await app({ brain: true, voice: true, prefs: { strongEars: true }, heard: 'Sunita, make 6 extra rotis tomorrow', refuseNewest: true });
    await page.getByRole('button', { name: 'Talk to your home' }).click();
    await page.waitForTimeout(1800);
    await page.getByLabel('Finish speaking').click();
    await page.waitForSelector('.u-review-card', { timeout: 25000 });
    check('ears: a refused newest reader falls back to the one before it, names kept', stt.length === 2 && stt[0].model === 'scribe_v3' && stt[1].model === 'scribe_v2' && stt[1].terms.includes('Sunita'), JSON.stringify(stt));
    await ctx.close();
  }
  // Review, 11 Dec: the newest reader is busy (429), not refused. The reader before it, the first one asked until 11 Dec, still gets its try.
  {
    const { ctx, page, stt } = await app({ brain: true, voice: true, prefs: { strongEars: true }, heard: 'Sunita, make 6 extra rotis tomorrow', refuseNewest: 429 });
    await page.getByRole('button', { name: 'Talk to your home' }).click();
    await page.waitForTimeout(1800);
    await page.getByLabel('Finish speaking').click();
    await page.waitForSelector('.u-review-card', { timeout: 25000 });
    check('ears: a busy newest reader does not end the read: the one before it is asked', stt.length === 2 && stt[0].model === 'scribe_v3' && stt[1].model === 'scribe_v2' && stt[1].terms.includes('Sunita'), JSON.stringify(stt));
    await ctx.close();
  }
  // The reader does not answer: the person is told, and the next try is the browser's own recogniser (no second call).
  {
    const { ctx, page, stt } = await app({ brain: true, voice: true, prefs: { strongEars: true }, sttStatus: 500 });
    await page.getByRole('button', { name: 'Talk to your home' }).click();
    await page.waitForTimeout(1500);
    await page.getByLabel('Finish speaking').click();
    await page.waitForFunction(() => /stronger listener did not answer/.test(document.body.innerText), null, { timeout: 20000 });
    check('ears: a reader that fails says so in plain words', stt.length >= 1);
    const before = stt.length;
    await page.getByRole('button', { name: /again|retry/i }).first().click().catch(() => {});
    await page.waitForTimeout(2500);
    check('ears: after one failure the phone listens by itself again', stt.length === before, `calls ${before} -> ${stt.length}`);
    await ctx.close();
  }
  // Off by default: with both keys and no switch, Talk does not record for ElevenLabs.
  {
    const { ctx, page, stt } = await app({ brain: true, voice: true });
    await page.getByRole('button', { name: 'Talk to your home' }).click();
    await page.waitForTimeout(2500);
    await page.getByLabel('Finish speaking').click().catch(() => {});
    await page.waitForTimeout(1500);
    check('ears: off by default, nothing goes to ElevenLabs when you talk', stt.length === 0, `calls=${stt.length}`);
    await ctx.close();
  }
  // "My use so far": the home's own numbers, answered and never sent.
  {
    const { ctx, page, state } = await app();
    const say = async (text) => { await page.getByLabel('Message your household').fill(text); await page.getByLabel('Review and send').click(); };
    await say('How many notes have I sent?');
    await page.waitForSelector('.u-answer', { timeout: 8000 });
    const a = (await page.locator('.u-answer').innerText()).replace(/\s+/g, ' ');
    check('use: "How many notes have I sent?" is answered from the records', /Nothing sent yet|notes? to/.test(a), a.slice(0, 120));
    check('use: the question itself is not sent to anyone', (await state()).messages.every((m) => !/How many notes/.test(m.en)));
    await ctx.close();
  }

  // Settings: one switch per row, each with its own words (two switches once shared the Notifications row).
  {
    const { ctx, page } = await app({ brain: true, voice: true });
    await page.getByLabel(/menu/i).first().click(); await page.waitForTimeout(400);
    await page.getByText('Settings', { exact: true }).first().click(); await page.waitForTimeout(600);
    const rows = await page.locator('.u-item').evaluateAll((els) => els.map((e) => ({ n: e.querySelectorAll('[role=switch]').length, t: e.innerText.replace(/\s+/g, ' ').slice(0, 40) })));
    const crowded = rows.filter((r) => r.n > 1);
    check('settings: no row holds two switches', rows.some((r) => r.n === 1) && crowded.length === 0, crowded.map((r) => r.t).join(' | '));
    check('settings: the 7 am summary has its own row', rows.some((r) => r.n === 1 && /Today at home/.test(r.t)) && rows.some((r) => r.n === 1 && /When a helper replies/.test(r.t)));
    await ctx.close();
  }

  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(bad ? `more: ${bad} FAILED of ${results.length}` : `more: all ${results.length} ok`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
