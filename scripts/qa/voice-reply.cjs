// The helper's side of the conversation, against fake services (no key, no network, no phone):
// 1. the listen page on a phone with no voice for the note's language (a Hindi voice reads it in Devanagari; no voice at all offers
//    "ask for a voice message"), 2. her spoken reply becomes words that go back on WhatsApp, 3. the employer hands Unisay her voice
//    note (person sheet, or shared in from WhatsApp) and gets it in English.
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' - ' + detail : ''}`); };
const hash = (note) => Buffer.from(JSON.stringify(note)).toString('base64url');
const ODIA = { t: 'ରାଜୁ, କେବଳ ସ୍କୁଲ ୟୁନିଫର୍ମ ଇସ୍ତ୍ରି କରନ୍ତୁ।', l: 'or', n: 'Raju', f: 'Priya', r: '919876543210' };
const BENGALI = { t: 'সুনীতা, আগামীকাল দুধ লাগবে না।', l: 'bn', n: 'Sunita', f: 'Priya', r: '919876543210' };

// A phone's voices and its speech recognition, as the page sees them.
const fakePhone = ({ voices, recognition }) => {
  const spoken = [];
  window.__spoken = spoken;
  const list = voices.map((lang) => ({ lang, name: lang, default: false, localService: true, voiceURI: lang }));
  const synth = { getVoices: () => list, cancel() {}, speak(u) { spoken.push({ text: u.text, lang: u.lang, voice: u.voice && u.voice.lang }); setTimeout(() => u.onend && u.onend(), 30); }, set onvoiceschanged(_f) {}, get onvoiceschanged() { return null; } };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  delete window.SpeechRecognition; delete window.webkitSpeechRecognition;
  if (recognition) {
    window.__rec = [];
    window.webkitSpeechRecognition = class {
      start() {
        window.__rec.push(this.lang);
        if (recognition.dead) return;
        if (recognition.error) { setTimeout(() => { this.onerror && this.onerror({ error: recognition.error }); this.onend && this.onend(); }, 40); return; }
        setTimeout(() => this.onresult && this.onresult({ results: [Object.assign([{ transcript: recognition.says }], { isFinal: true })] }), 60);
        setTimeout(() => this.onend && this.onend(), 120);
      }
      stop() { if (!recognition.dead) this.onend && this.onend(); }
      abort() {}
    };
  }
};

(async () => {
  const browser = await chromium.launch();
  const listen = async (phone, note) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.addInitScript(fakePhone, phone);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${BASE}/n/#${hash(note)}`); await page.waitForSelector('.u-listen-play');
    return { ctx, page, errors };
  };

  // 1. A phone with a Hindi voice but no Odia voice.
  {
    const { ctx, page, errors } = await listen({ voices: ['hi-IN', 'en-US'] }, ODIA);
    await page.locator('.u-listen-play').click(); await page.waitForFunction(() => window.__spoken.length > 0);
    const s = (await page.evaluate(() => window.__spoken))[0];
    check('no Odia voice: the Hindi voice gets the note in Devanagari', s.voice === 'hi-IN' && /^[ऀ-ॿ\s,।]+$/.test(s.text.replace('राजु', '')) && !/[଀-୿]/.test(s.text), s.text);
    check('the note on screen stays in Odia', /[଀-୿]/.test(await page.locator('.u-listen-card p').innerText()));
    check('no "ask for a voice message" button when a voice can read it', await page.locator('.u-listen-reply .wide').count() === 0);
    check('listen page: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // A phone that has the Odia voice reads the note as it is.
  {
    const { ctx, page } = await listen({ voices: ['or-IN', 'hi-IN'] }, ODIA);
    await page.locator('.u-listen-play').click(); await page.waitForFunction(() => window.__spoken.length > 0);
    const s = (await page.evaluate(() => window.__spoken))[0];
    check('an Odia voice reads the Odia note unchanged', s.voice === 'or-IN' && s.text === ODIA.t);
    await ctx.close();
  }
  // A phone with no voice that can read it at all.
  {
    const { ctx, page } = await listen({ voices: ['en-US'] }, ODIA);
    await page.locator('.u-listen-play').click();
    await page.waitForSelector('.u-listen-reply .wide');
    const href = await page.locator('.u-listen-reply .wide').getAttribute('href');
    check('no voice at all: one tap asks the sender for a voice message', /wa\.me\/919876543210\?text=/.test(href) && /voice%20message/.test(href));
    await page.screenshot({ path: OUT + 'listen-no-voice.png', fullPage: true });
    await ctx.close();
  }

  // 2. Her spoken reply becomes words on WhatsApp.
  {
    const { ctx, page, errors } = await listen({ voices: ['bn-IN'], recognition: { says: 'গ্যাস শেষ হয়ে গেছে' } }, BENGALI);
    await page.locator('.u-listen-reply button').first().click();
    await page.waitForSelector('.u-listen-said');
    const said = await page.locator('.u-listen-said p').innerText();
    const go = await page.locator('.u-listen-said a.go').getAttribute('href');
    check('spoken reply: heard in her language', (await page.evaluate(() => window.__rec))[0] === 'bn-IN' && said === 'গ্যাস শেষ হয়ে গেছে', said);
    check('spoken reply: the green button opens WhatsApp to the employer with her words', go === `https://wa.me/919876543210?text=${encodeURIComponent('গ্যাস শেষ হয়ে গেছে')}`);
    await page.locator('.u-listen-said .again').click(); await page.waitForFunction(() => window.__spoken.length > 0);
    check('spoken reply: she can hear her words back before sending', (await page.evaluate(() => window.__spoken))[0].text === 'গ্যাস শেষ হয়ে গেছে');
    const box = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, v: innerWidth }));
    check('spoken reply: nothing wider than the phone', box.w <= box.v, `${box.w} / ${box.v}`);
    check('spoken reply: no script errors', errors.length === 0, errors.join(' | '));
    await page.screenshot({ path: OUT + 'listen-spoken-reply.png', fullPage: true });
    await ctx.close();
  }
  // The phone cannot hear her language: the button goes back to a WhatsApp voice note.
  {
    const { ctx, page } = await listen({ voices: ['hi-IN'], recognition: { error: 'language-not-supported' } }, ODIA);
    await page.locator('.u-listen-reply button').first().click();
    await page.waitForSelector('.u-listen-reply a:not(.ok):not(.wide)');
    check('recognition fails: the mic button opens WhatsApp for a voice note', (await page.locator('.u-listen-reply a:not(.ok):not(.wide)').getAttribute('href')) === 'https://wa.me/919876543210?text=' && await page.locator('.u-listen-reply button').count() === 0);
    await ctx.close();
  }
  // A browser that has the recogniser but never starts it.
  {
    const { ctx, page } = await listen({ voices: ['hi-IN'], recognition: { dead: true } }, ODIA);
    await page.locator('.u-listen-reply button').first().dblclick();
    await page.waitForSelector('.u-listen-reply a:not(.ok):not(.wide)', { timeout: 15000 });
    check('recogniser never starts: after 10 seconds the button is the WhatsApp voice note link again', await page.locator('.u-listen-reply button').count() === 0 && (await page.evaluate(() => window.__rec.length)) === 1);
    await ctx.close();
  }
  {
    const { ctx, page } = await listen({ voices: ['hi-IN'] }, ODIA);
    check('no speech recognition in the browser: voice note link, as before', await page.locator('.u-listen-reply button').count() === 0 && await page.locator('.u-listen-reply a').count() === 2);
    await ctx.close();
  }

  // 3. The employer's side: her voice note becomes an English reply.
  const app = async ({ voiceKey, prefs = {} }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.addInitScript(([key, extra]) => { try {
      if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, ...extra }));
      if (key && !localStorage.getItem('unisay:ai')) localStorage.setItem('unisay:ai', JSON.stringify({ voice: { key: 'fake-voice-key-for-tests', voiceId: 'v1', voiceName: 'Jessica' } }));
    } catch {} }, [voiceKey, prefs]);
    const stt = [];
    let refuseFirst = false;
    await ctx.route('https://api.elevenlabs.io/**', async (route) => {
      const req = route.request();
      if (!/\/v1\/speech-to-text/.test(req.url())) return route.fulfill({ status: 404, body: '{}' });
      const body = req.postData() || '';
      const field = (n) => (body.match(new RegExp(`name="${n}"\\r\\n\\r\\n([^\\r]*)`)) || [])[1];
      stt.push({ key: req.headers()['xi-api-key'], model: field('model_id'), lang: field('language_code'), file: /name="file"/.test(body), type: req.headers()['content-type'] });
      if (refuseFirst && field('language_code')) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"detail":{"message":"unsupported language_code"}}' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ language_code: 'ben', language_probability: 0.98, text: 'গ্যাস শেষ হয়ে গেছে, ৫০০ টাকা অগ্রিম লাগবে', words: [] }) });
    });
    await ctx.route('https://api.mymemory.translated.net/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'The gas is finished, I need 500 rupees advance' } }) }));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(BASE + '/app'); await page.getByText('Try a sample household').click(); await page.waitForTimeout(600);
    const openSunita = async () => {
      await page.getByRole('button', { name: 'People', exact: true }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      await page.locator('.u-item', { hasText: 'Sunita' }).first().click(); await page.waitForSelector('.u-voicenote');
    };
    return { ctx, page, errors, stt, openSunita, refuse: () => { refuseFirst = true; } };
  };
  const note = { name: 'PTT-20261210-WA0003.opus', mimeType: '', buffer: Buffer.from('OggS fake voice note bytes for the test, not real audio') };

  {
    const { ctx, page, errors, stt, openSunita } = await app({ voiceKey: true });
    await openSunita();
    await page.locator('.u-voicenote input').setInputFiles(note);
    await page.waitForFunction(() => /The gas is finished/.test(document.body.innerText));
    check('voice note: sent to ElevenLabs speech-to-text with the key, the newest model and her language', stt.length === 1 && stt[0].key === 'fake-voice-key-for-tests' && stt[0].model === 'scribe_v3' && stt[0].lang === 'bn' && stt[0].file && /multipart\/form-data; boundary=/.test(stt[0].type), JSON.stringify(stt[0]));
    const st = (await page.waitForTimeout(150), await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2'))));
    const m = st.messages[st.messages.length - 1];
    check('voice note: stored as her reply, in her words and in English, with her own voice kept', m.from === 'helper' && m.helperId === 'sunita' && /গ্যাস/.test(m.native) && /gas is finished/.test(m.en) && /^data:audio\/ogg;base64,/.test(m.audio || ''), `${m.en} | ${(m.audio || '').slice(0, 28)}`);
    check('voice note: one-tap actions are offered (advance ₹500)', (m.chips || []).some((c) => c.kind === 'advance' && c.amount === 500), JSON.stringify(m.chips));
    check('voice note: no script errors', errors.length === 0, errors.join(' | '));
    await page.screenshot({ path: OUT + 'voice-note-reply.png' });
    await ctx.close();
  }
  {
    const { ctx, page, stt, openSunita, refuse } = await app({ voiceKey: true });
    refuse(); await openSunita();
    await page.locator('.u-voicenote input').setInputFiles(note);
    await page.waitForFunction(() => /The gas is finished/.test(document.body.innerText));
    check('voice note: a refused language is tried with the older reader, then without the language', stt.length === 3 && stt[0].model === 'scribe_v3' && stt[0].lang === 'bn' && stt[1].model === 'scribe_v2' && stt[1].lang === 'bn' && stt[2].lang === undefined && stt[2].model === 'scribe_v2', JSON.stringify(stt.map((x) => [x.model, x.lang])));
    await ctx.close();
  }
  {
    const { ctx, page, stt, openSunita } = await app({ voiceKey: false });
    await openSunita();
    await page.locator('.u-voicenote input').setInputFiles(note);
    await page.waitForSelector('.u-hint.bad[role="alert"]');
    check('voice note with no voice key: says what is needed, sends nothing', /voice key/.test(await page.locator('.u-hint.bad[role="alert"]').innerText()) && stt.length === 0);
    await ctx.close();
  }
  {
    const { ctx, page, stt, openSunita } = await app({ voiceKey: true, prefs: { localOnly: true } });
    await openSunita();
    await page.locator('.u-voicenote input').setInputFiles(note);
    await page.waitForSelector('.u-hint.bad[role="alert"]');
    check('"Keep everything on this phone" is on: the voice note is not sent anywhere', /Keep everything on this phone/.test(await page.locator('.u-hint.bad[role="alert"]').innerText()) && stt.length === 0);
    await ctx.close();
  }

  // Shared in from WhatsApp (the Android share button delivers through the same door).
  {
    const { ctx, page, errors, stt } = await app({ voiceKey: true });
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('unisay:share', { detail: { text: 'gas khatam ho gaya' } })));
    await page.waitForSelector('[aria-label="A reply shared from WhatsApp"]');
    check('shared text: asks who it is from', /gas khatam ho gaya/.test(await page.locator('.u-incoming').innerText()) && await page.locator('[aria-label="A reply shared from WhatsApp"] .u-item').count() >= 5);
    await page.screenshot({ path: OUT + 'shared-reply.png' });
    await page.locator('[aria-label="A reply shared from WhatsApp"] .u-item', { hasText: 'Lakshmi' }).click();
    await page.waitForFunction(() => !document.querySelector('[aria-label="A reply shared from WhatsApp"]'));
    let st = (await page.waitForTimeout(150), await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2'))));
    let m = st.messages[st.messages.length - 1];
    check('shared text: filed as that person\'s reply', m.from === 'helper' && m.helperId === 'lakshmi' && m.native === 'gas khatam ho gaya', `${m.helperId}: ${m.en}`);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('unisay:share', { detail: { audio: new Blob(['OggS fake'], { type: 'audio/ogg' }) } })));
    await page.waitForSelector('[aria-label="A reply shared from WhatsApp"]');
    await page.locator('[aria-label="A reply shared from WhatsApp"] .u-item', { hasText: 'Sunita' }).click();
    await page.waitForFunction(() => !document.querySelector('[aria-label="A reply shared from WhatsApp"]'));
    st = (await page.waitForTimeout(150), await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2'))));
    m = st.messages[st.messages.length - 1];
    check('shared voice note: turned into words and English for the person picked', stt.length === 1 && stt[0].lang === 'bn' && m.helperId === 'sunita' && /gas is finished/.test(m.en));
    check('shared reply: no script errors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // Two replies shared one after the other: the second waits for the first.
  {
    const { ctx, page } = await app({ voiceKey: true });
    await page.evaluate(() => { for (const text of ['first reply', 'second reply']) window.dispatchEvent(new CustomEvent('unisay:share', { detail: { text } })); });
    await page.waitForSelector('[aria-label="A reply shared from WhatsApp"]');
    const first = await page.locator('.u-incoming').innerText();
    await page.locator('[aria-label="A reply shared from WhatsApp"] .u-item', { hasText: 'Raju' }).click();
    await page.waitForFunction(() => /second reply/.test(document.querySelector('.u-incoming')?.textContent || ''));
    await page.locator('[aria-label="A reply shared from WhatsApp"] .u-item', { hasText: 'Manoj' }).click();
    await page.waitForFunction(() => !document.querySelector('[aria-label="A reply shared from WhatsApp"]'));
    const st = (await page.waitForTimeout(150), await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2'))));
    const [a, b] = st.messages.slice(-2);
    check('two shared replies: each is asked about in turn and filed once', /first reply/.test(first) && a.helperId === 'raju' && a.native === 'first reply' && b.helperId === 'manoj' && b.native === 'second reply');
    await ctx.close();
  }
  {
    const { ctx, page } = await app({ voiceKey: false });
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('unisay:share', { detail: { audio: new Blob(['OggS fake'], { type: 'audio/ogg' }) } })));
    await page.waitForSelector('[aria-label="A reply shared from WhatsApp"]');
    await page.locator('[aria-label="A reply shared from WhatsApp"] .u-item', { hasText: 'Sunita' }).click();
    await page.waitForSelector('[aria-label="A reply shared from WhatsApp"] .u-hint.bad');
    check('shared voice note with no voice key: the sheet stays open and says why', /voice key/.test(await page.locator('[aria-label="A reply shared from WhatsApp"] .u-hint.bad').innerText()));
    await ctx.close();
  }

  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(bad ? `voice-reply: ${bad} FAILED of ${results.length}` : `voice-reply: all ${results.length} ok`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
