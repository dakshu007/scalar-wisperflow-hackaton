// The stage demo on a bad day (review of 11 Dec): the AI hangs, the voice service hangs, a tap lands twice.
// Runs the live stage at 1366x768 against fake services and checks that the presenter is never stuck.
// Needs the built app served on :4173 (npx vite preview --port 4173). Takes about 2 minutes.
// Last line must say "bad-day: all N ok". The keys used here are fakes for the fake services.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const LINE = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.';
const MP3 = Buffer.from('fffb90640000000000000000000000000000000000000000000000000000000000000000', 'hex');
const one = (s) => (s || '').replace(/\s+/g, ' ').trim();
const results = [];
const check = (name, ok, more = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? ` | ${more}` : ''}`); };

// claude / eleven: 'hang' (never answers), a status number, 'noitems' (a valid answer with nothing in it), or a function (body, n) giving one of those.
async function stage(browser, { brain = true, voice = false, claude = 'hang', eleven = 'ok', hear } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript((v) => {
    try {
      localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true }));
      localStorage.setItem('unisay:ai', JSON.stringify({ ...(v.brain ? { brain: { provider: 'claude', key: 'sk-ant-fake-for-tests', model: 'claude-opus-5-5' } } : {}), ...(v.voice ? { voice: { key: 'fake-voice-key-for-tests', voiceId: 'v1', voiceName: 'Jessica' } } : {}) }));
    } catch {}
    // A device voice that records what it was asked to say.
    window.__spoken = [];
    const list = ['en-IN', 'hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 'kn-IN'].map((lang) => ({ lang, name: lang, default: false, localService: true, voiceURI: lang }));
    const synth = { getVoices: () => list, cancel() {}, speak(u) { window.__spoken.push({ at: Date.now(), text: u.text }); setTimeout(() => u.onend && u.onend(), 300); }, addEventListener() {}, removeEventListener() {}, speaking: false, pending: false };
    try { Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true }); } catch {}
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  }, { brain, voice, hear });
  const net = { claude: [], eleven: [] };
  await ctx.route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'WA' }));
  await ctx.route('https://api.anthropic.com/**', (route) => {
    let body = {}; try { body = JSON.parse(route.request().postData() || '{}'); } catch {}
    net.claude.push({ at: Date.now(), model: body.model });
    const mode = typeof claude === 'function' ? claude(body, net.claude.length) : claude;
    if (mode === 'hang') return; // never answered
    if (mode === 'noitems') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: '{"items":[],"clarifications":[]}' }], stop_reason: 'end_turn' }) });
    return route.fulfill({ status: mode, contentType: 'application/json', body: '{"type":"error","error":{"type":"api_error","message":"boom"}}' });
  });
  await ctx.route('https://api.elevenlabs.io/**', (route) => {
    net.eleven.push({ at: Date.now() });
    if (eleven === 'hang') return;
    return route.fulfill({ status: 200, contentType: 'audio/mpeg', body: MP3 });
  });
  await ctx.route('https://api.mymemory.translated.net/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'অনুবাদ' } }) }));
  const errors = [];
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto(BASE + '/stage'); await page.waitForTimeout(1300);
  await page.click('.st-reset'); await page.click('.st-reset'); await page.waitForTimeout(900);
  // A recogniser that "hears" one line (set after the page has loaded, so the browser's own one does not replace it).
  if (hear) for (const f of page.frames()) await f.evaluate((line) => {
    window.webkitSpeechRecognition = class {
      start() { setTimeout(() => { this.onresult && this.onresult({ results: [Object.assign([{ transcript: line }], { isFinal: true })] }); this.onend && this.onend(); }, 600); }
      stop() { this.onend && this.onend(); }
      abort() {}
    };
    delete window.SpeechRecognition;
  }, hear).catch(() => {});
  const emp = page.frameLocator('iframe[title="You"]');
  const sunita = page.frameLocator('iframe[title^="Sunita"]');
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')));
  const cards = () => emp.locator('.u-review-card').count();
  return { ctx, page, emp, sunita, net, errors, state, cards };
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });

  // 1. The AI hangs after Talk. Cancel must cancel: the backup (+ -> Examples -> Tanglish) starts at once,
  //    and the cancelled sentence never opens a sheet by itself later.
  {
    const S = await stage(browser, { hear: LINE, claude: (_b, n) => (n === 1 ? 'hang' : 500) });
    await S.emp.getByRole('button', { name: /Talk/ }).first().click();
    await S.page.waitForTimeout(2500);
    check('talk: while the AI is silent the panel says it is understanding', /Understanding/.test(one(await S.emp.locator('.u-talk-chip').innerText().catch(() => ''))));
    await S.emp.getByLabel('Cancel').click(); await S.page.waitForTimeout(500);
    const t0 = Date.now();
    await S.emp.getByLabel('Examples').click();
    await S.emp.locator('.u-quick .u-chip', { hasText: 'Tanglish' }).click();
    const opened = await S.emp.getByRole('button', { name: /Send to \d/ }).waitFor({ timeout: 6000 }).then(() => true, () => false);
    check('cancel: after Cancel the backup sentence is accepted (its sheet opens in under 6 s when its own AI call fails fast)', opened && Date.now() - t0 < 6000, `${Date.now() - t0} ms, AI calls ${S.net.claude.length}`);
    const before = await S.cards();
    await S.emp.getByLabel('Close').first().click().catch(() => {});
    await S.page.keyboard.press('Escape'); await S.page.waitForTimeout(600);
    const closed = (await S.cards()) === 0;
    await S.page.waitForTimeout(14500); // the cancelled call reaches its 15 s limit about now
    check('cancel: the cancelled sentence opens nothing by itself later', before >= 4 && closed && (await S.cards()) === 0, `cards ${before}, closed ${closed}, after 15 s ${await S.cards()}`);
    check('cancel: no script errors', S.errors.length === 0, S.errors.join(' | '));
    await S.ctx.close();
  }

  // 2. A double tap on a demo reply: one reply, one Approve button, and the helper's mic does not start.
  for (const gap of [60, 150, 300]) {
    const S = await stage(browser, { brain: false });
    await S.sunita.getByRole('button', { name: /Demo replies/ }).click(); await S.page.waitForTimeout(500);
    const box = await S.sunita.locator('.u-hp-foot .u-card').first().boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await S.page.mouse.click(x, y); await S.page.waitForTimeout(gap); await S.page.mouse.click(x, y);
    await S.page.waitForTimeout(700);
    const live = await S.sunita.locator('.u-big-mic.live').count();
    await S.page.waitForTimeout(6500);
    const st = await S.state();
    const replies = st.messages.filter((m) => m.from === 'helper' && m.helperId === 'sunita');
    const chips = await S.emp.getByRole('button', { name: /Approve ₹500 advance/ }).count();
    check(`double tap (${gap} ms apart) on a demo reply: one reply, one Approve, mic stays off`, replies.length === 1 && chips === 1 && live === 0, `replies ${replies.length}, approve buttons ${chips}, mic live ${live}`);
    await S.ctx.close();
  }

  // 3. The AI answers, but with nothing in it: the phone's own reader gets its try before "Nothing to send yet".
  {
    const S = await stage(browser, { claude: 'noitems' });
    await S.emp.getByLabel('Message your household').fill(LINE);
    await S.emp.getByLabel('Review and send').click();
    const opened = await S.emp.getByRole('button', { name: /Send to \d/ }).waitFor({ timeout: 8000 }).then(() => true, () => false);
    const via = one(await S.emp.locator('.u-via').first().innerText().catch(() => ''));
    check('empty AI answer: the phone reads the sentence, four cards, and the line says who understood', opened && (await S.cards()) === 4 && /on this phone/.test(via), `cards ${await S.cards()} | ${via}`);
    await S.ctx.close();
  }

  // 4. The AI times out on Opus: the line names the model that was asked, not the faster one the next call will use.
  //    A sentence outside the checked wording does not wait for the AI a second time to translate it.
  {
    const S = await stage(browser, { claude: 'hang' });
    const t0 = Date.now();
    await S.emp.getByLabel('Message your household').fill('Sunita, please clean the fridge today');
    await S.emp.getByLabel('Review and send').click();
    const opened = await S.emp.getByRole('button', { name: /Send to \d/ }).waitFor({ timeout: 24000 }).then(() => true, () => false);
    const ms = Date.now() - t0;
    const via = one(await S.emp.locator('.u-via').first().innerText().catch(() => ''));
    check('AI hangs on a free sentence: the sheet opens soon after the 15 s limit, with one AI call', opened && ms < 21000 && S.net.claude.length === 1, `${ms} ms, AI calls ${S.net.claude.length}`);
    check('AI hangs: the line names the model that was asked, not the faster one the next call will use', /Claude didn.t answer/.test(via) && !/Sonnet|switched/.test(via), via);
    await S.ctx.close();
  }

  // 5. Ask tab, the AI hangs: a question about the home is answered from the records in about ten seconds, and at once on Stop.
  {
    const S = await stage(browser, { claude: 'hang' });
    await S.emp.getByRole('button', { name: 'Ask', exact: true }).focus(); await S.page.keyboard.press('Enter'); await S.page.waitForTimeout(600);
    const ask = async () => { await S.emp.getByLabel('Ask Unisay').fill('How much do I owe Sunita this month?'); await S.emp.getByLabel('Send question').click(); };
    await ask();
    await S.page.waitForTimeout(1500);
    await S.emp.getByLabel('Stop').click(); await S.page.waitForTimeout(800);
    const stopped = one(await S.emp.locator('.u-ask-answer').last().innerText());
    check('ask: Stop while the AI is silent still gives the answer from the records', /₹6,000/.test(stopped) && /Answered on this phone/.test(stopped), stopped.slice(0, 140));
    await ask();
    const t0 = Date.now();
    const frame = S.page.frames().find((f) => /\/app/.test(f.url()));
    await frame.waitForFunction(() => document.querySelectorAll('.u-ask-answer:not(.live)').length >= 2, null, { timeout: 20000 }).catch(() => {});
    const ms = Date.now() - t0;
    const late = one(await S.emp.locator('.u-ask-answer').last().innerText());
    check('ask: with no tap, the records answer after about ten seconds, not a minute', ms < 14000 && /₹6,000/.test(late) && /Claude did not answer/.test(late), `${ms} ms | ${late.slice(0, 120)}`);
    await S.ctx.close();
  }

  // 6. The voice service hangs: the first Play waits its 7 seconds, the next Play uses the device voice at once.
  {
    const S = await stage(browser, { brain: false, voice: true, eleven: 'hang' });
    const ramesh = S.page.frameLocator('iframe[title^="Ramesh"]');
    const frame = S.page.frames().find((f) => /\/h\/ramesh/.test(f.url()));
    const spoken = () => frame.evaluate(() => window.__spoken.length);
    const play = async () => { const n = await spoken(); const t0 = Date.now(); await ramesh.getByRole('button', { name: 'Play' }).first().click(); await frame.waitForFunction((k) => window.__spoken.length > k, n, { timeout: 12000 }).catch(() => {}); return Date.now() - t0; };
    const first = await play();
    await S.page.waitForTimeout(800);
    const calls = S.net.eleven.length;
    const second = await play();
    check('voice service hangs: the first Play falls back to the device voice after the 7 s limit', first > 6000 && first < 9500, `${first} ms`);
    check('voice service hangs: the next Play does not wait again', second < 2000 && S.net.eleven.length === calls, `${second} ms, new calls ${S.net.eleven.length - calls}`);
    await S.ctx.close();
  }

  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(bad ? `bad-day: ${bad} FAILED of ${results.length}` : `bad-day: all ${results.length} ok`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
