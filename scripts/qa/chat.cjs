// The Ask tab against a fake Claude (no key, no network): answers on this phone with no key, a streamed answer,
// stepping down when the API refuses a setting, a plan that becomes notes -> review -> send, shopping, memory,
// web sources, a refusal, a server error, and what is sent back as history.
const OUT = require('path').resolve(__dirname, '../../.qa-out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const sse = (events) => events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
const start = { type: 'message_start', message: { id: 'msg_1', model: 'claude-opus-5-5', role: 'assistant', content: [] } };
const end = (stop) => [{ type: 'message_delta', delta: { stop_reason: stop }, usage: { output_tokens: 5 } }, { type: 'message_stop' }];
const text = (i, t) => [{ type: 'content_block_start', index: i, content_block: { type: 'text', text: '' } }, ...t.match(/.{1,9}/gs).map((p) => ({ type: 'content_block_delta', index: i, delta: { type: 'text_delta', text: p } })), { type: 'content_block_stop', index: i }];
const think = (i) => [{ type: 'content_block_start', index: i, content_block: { type: 'thinking', thinking: '' } }, { type: 'content_block_delta', index: i, delta: { type: 'signature_delta', signature: 'SIG123' } }, { type: 'content_block_stop', index: i }];
const tool = (i, id, name, input) => { const j = JSON.stringify(input); return [{ type: 'content_block_start', index: i, content_block: { type: 'tool_use', id, name, input: {} } }, ...j.match(/.{1,17}/gs).map((p) => ({ type: 'content_block_delta', index: i, delta: { type: 'input_json_delta', partial_json: p } })), { type: 'content_block_stop', index: i }]; };

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ' - ' + detail : ''}`); };

(async () => {
  const browser = await chromium.launch();
  const saturday = (() => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return d.toISOString().slice(0, 10); })();

  // 1. No key: the home's questions are answered on this phone.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true })) } catch {} });
    const page = await ctx.newPage();
    await page.goto(BASE + '/app'); await page.getByText('Try a sample household').click(); await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Ask', exact: true }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(500);
    await page.screenshot({ path: OUT + 'chat-empty-nokey.png' });
    await page.getByLabel('Ask Unisay').fill('How much do I owe Sunita this month?'); await page.getByLabel('Send question').click();
    await page.waitForSelector('.u-ask-answer:not(.live)');
    const a = await page.locator('.u-ask-answer').last().innerText();
    check('no key: bill answered on this phone', /₹/.test(a) && /this phone/.test(a), a.replace(/\s+/g, ' ').slice(0, 90));
    await page.getByLabel('Ask Unisay').fill('What is a fair salary for a cook?'); await page.getByLabel('Send question').click();
    await page.waitForFunction(() => document.querySelectorAll('.u-ask-answer:not(.live)').length === 2);
    check('no key: other questions say to connect Claude', /connect Claude/i.test(await page.locator('.u-ask-answer').last().innerText()));
    await page.screenshot({ path: OUT + 'chat-nokey.png' });
    await ctx.close();
  }

  // 2. With a (fake) Claude key.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.addInitScript(() => { try {
    if (!localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true }));
    if (!localStorage.getItem('unisay:ai')) localStorage.setItem('unisay:ai', JSON.stringify({ brain: { provider: 'claude', key: 'sk-ant-fake-for-tests', model: 'claude-opus-5-5' } }));
  } catch {} });
  const calls = [];
  await ctx.route('https://api.anthropic.com/**', async (route) => {
    const req = route.request();
    const body = JSON.parse(req.postData() || '{}');
    calls.push({ body, beta: req.headers()['anthropic-beta'] });
    const ok = (events) => route.fulfill({ status: 200, contentType: 'text/event-stream', body: sse(events) });
    const last = body.messages[body.messages.length - 1];
    const asked = typeof last.content === 'string' ? last.content : '';
    const afterTool = Array.isArray(last.content) && last.content.some((b) => b.type === 'tool_result');
    if (body.fallbacks) return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'fallbacks: unknown field' } }) });
    if (afterTool) return ok([start, ...text(0, 'I prepared a note for Sunita and one for Lakshmi, and added paneer to the shopping list.'), ...end('end_turn')]);
    if (/guests/i.test(asked)) return ok([start, ...think(0),
      ...tool(1, 'toolu_1', 'draft_notes', { about: 'Guests on Saturday', items: [
        { helperId: 'sunita', actions: [{ type: 'note', dates: [], noteText: 'Cook lunch for 10 people on Saturday.' }], en: 'Sunita, please cook lunch for 10 people on Saturday.', native: 'সুনীতা, শনিবার ১০ জনের জন্য দুপুরের খাবার রান্না করো।' },
        { helperId: 'Lakshmi', actions: [{ type: 'note', dates: [], noteText: 'Come an hour early on Saturday.' }], en: 'Lakshmi, please come an hour early on Saturday.', native: 'ಲಕ್ಷ್ಮಿ, ಶನಿವಾರ ಒಂದು ಗಂಟೆ ಮುಂಚೆ ಬನ್ನಿ.' },
        { helperId: 'nobody', actions: [], en: 'x', native: 'x' }] }),
      ...tool(2, 'toolu_2', 'add_shopping', { items: ['Paneer 1 kg'] }),
      ...tool(3, 'toolu_3', 'remember', { fact: 'Guests come for lunch on Saturday' }), ...end('tool_use')]);
    if (/minimum wage/i.test(asked)) return ok([start,
      { type: 'content_block_start', index: 0, content_block: { type: 'server_tool_use', id: 'srv_1', name: 'web_search', input: {} } }, { type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json: '{"query":"minimum wage"}' } }, { type: 'content_block_stop', index: 0 },
      { type: 'content_block_start', index: 1, content_block: { type: 'web_search_tool_result', tool_use_id: 'srv_1', content: [{ type: 'web_search_result', url: 'https://labour.example.gov.in/wages', title: 'Minimum wages notification' }] } }, { type: 'content_block_stop', index: 1 },
      { type: 'content_block_start', index: 2, content_block: { type: 'text', text: '' } }, { type: 'content_block_delta', index: 2, delta: { type: 'text_delta', text: 'The notified wage is listed by the state labour department.\n- Check the latest notification\n- It changes every six months' } },
      { type: 'content_block_delta', index: 2, delta: { type: 'citations_delta', citation: { type: 'web_search_result_location', url: 'https://labour.example.gov.in/wages', title: 'Minimum wages notification' } } }, { type: 'content_block_stop', index: 2 }, ...end('end_turn')]);
    if (/refuse/i.test(asked)) return ok([start, ...end('refusal')]);
    if (/owe everyone/i.test(asked)) return route.fulfill({ status: 500, contentType: 'application/json', body: '{"type":"error","error":{"type":"api_error","message":"boom"}}' });
    return ok([start, ...think(0), ...text(1, 'Hello! I can help with **your home** and anything else.'), ...end('end_turn')]);
  });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + '/app'); await page.getByText('Try a sample household').click(); await page.waitForTimeout(600);
  await page.goto(BASE + '/app/ask'); await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + 'chat-empty.png' });
  const send = async (q) => {
    const n = await page.locator('.u-ask-answer:not(.live)').count();
    await page.getByLabel('Ask Unisay').fill(q); await page.getByLabel('Send question').click();
    await page.waitForFunction((k) => document.querySelectorAll('.u-ask-answer:not(.live)').length === k + 1, n, { timeout: 20000 });
    return (await page.locator('.u-ask-answer').last().innerText()).replace(/\s+/g, ' ');
  };

  let a = await send('hello');
  check('streamed answer shown, markdown marks dropped', /I can help with your home and anything else/.test(a), a.slice(0, 80));
  check('steps down when the API refuses a setting', calls.length === 2 && calls[0].body.fallbacks === 'default' && calls[0].beta && !calls[1].body.fallbacks && calls[1].body.speed === 'fast', `${calls.length} calls`);
  check('answer is credited to the model', /Answered by Claude Opus 5\.5/.test(a));
  const c1 = calls[1].body;
  check('request: streaming, cached system with the home in it, 3 tools + web search', c1.stream === true && c1.system[0].cache_control && /Sunita/.test(c1.system[0].text) && c1.tools.length === 4 && c1.tools[3].type === 'web_search_20260318' && c1.tools[0].eager_input_streaming === true && !('thinking' in c1) && !('temperature' in c1));

  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')));
  a = await send('10 guests are coming for lunch on Saturday. Plan it.');
  check('plan: notes card, shopping card, memory card', /Guests on Saturday · 2 notes ready/.test(a) && /Added to shopping Paneer 1 kg/.test(a) && /Remembered Guests come for lunch/.test(a), a.slice(0, 140));
  const loop = calls[calls.length - 1].body.messages;
  const echoed = loop[loop.length - 2];
  check('tool loop: the assistant turn goes back unchanged (thinking + signature + 3 tool calls), then 3 results', echoed.role === 'assistant' && echoed.content[0].type === 'thinking' && echoed.content[0].signature === 'SIG123' && echoed.content.filter((b) => b.type === 'tool_use').length === 3 && loop[loop.length - 1].content.length === 3 && loop[loop.length - 1].content.every((b) => b.type === 'tool_result'));
  check('earlier turns go back as plain text only', loop.slice(0, -2).every((m) => typeof m.content === 'string') && loop[0].role === 'user');
  let st = await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')));
  check('nothing is sent by the chat itself', st.messages.length === before.messages.length);
  check('shopping and memory were saved', st.shopping.some((x) => x.name === 'Paneer 1 kg') && (st.settings.memory || []).includes('Guests come for lunch on Saturday'));
  await page.screenshot({ path: OUT + 'chat-plan.png', fullPage: true });
  await page.getByRole('button', { name: 'Review and send' }).click();
  const sendBtn = page.getByRole('button', { name: /Send to 2/ });
  await sendBtn.waitFor({ timeout: 8000 }); await page.waitForTimeout(500);
  await page.screenshot({ path: OUT + 'chat-review.png' });
  await sendBtn.click(); await page.waitForTimeout(1200);
  st = await page.evaluate(() => JSON.parse(localStorage.getItem('unisay:v2')));
  check('review sheet sends the 2 notes', st.messages.length === before.messages.length + 2, `${st.messages.length - before.messages.length} new`);
  check('card shows Sent', /Sent/.test(await page.locator('.u-ask-card').first().innerText()));

  a = await send('What is the minimum wage for domestic workers in Karnataka?');
  check('web answer shows its source', /From the web: Minimum wages notification/.test(a) && (await page.locator('.u-ask-text li').count()) >= 2, a.slice(0, 100));
  const hist = calls[calls.length - 1].body.messages;
  check('history: prepared notes are described in text, marked as sent', hist.some((m) => typeof m.content === 'string' && /Prepared 2 notes \(Guests on Saturday\)/.test(m.content) && /sent by the employer/.test(m.content)));

  a = await send('please refuse this');
  check('a refusal is shown plainly', /can’t help with that one/.test(a), a.slice(0, 60));
  a = await send('How much do I owe everyone this month?');
  check('Claude fails: the home answer still comes from this phone', /₹/.test(a) && /this phone/.test(a), a.slice(0, 90));
  a = await send('hello again');
  check('a failed turn does not break the next one', /I can help/.test(a) && calls[calls.length - 1].body.messages.every((m, i, all) => i === 0 || m.role !== all[i - 1].role));
  await page.screenshot({ path: OUT + 'chat-thread.png' });
  await page.getByRole('button', { name: 'New chat' }).click(); await page.waitForTimeout(300);
  check('New chat clears the thread', (await page.locator('.u-ask-answer').count()) === 0);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
  const bad = results.filter((r) => !r).length;
  console.log(bad ? `${bad} FAILED` : `chat: all ${results.length} ok`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
