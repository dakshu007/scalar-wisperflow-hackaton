// "Eyes": every screen and sheet, scrolled from top to bottom, photographed, and scanned for the kind of mistake
// a layout audit does not see: two switches in one row, a switch whose words do not match its row, a control with
// no name, "undefined" / "NaN" in the text, "1 notes", an empty card, text cut off, one control lying on another.
// Needs a preview server: npm run build && npx vite preview --port 4173. Pictures go to .qa-out/eyes/.
// Expect the last line: "eyes: 0 findings" (lines marked "look" are only for the person reading the pictures).
const path = require('path'); const fs = require('fs');
const OUT = path.resolve(__dirname, '../../.qa-out/eyes') + '/'; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const ONLY = process.env.ONLY || '';
const LINE = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.';

// Runs inside the page. Looks only at what is on screen now, inside the top sheet when one is open.
function scan() {
  const out = []; const vw = innerWidth, vh = innerHeight;
  const dialogs = [...document.querySelectorAll('[role=dialog], .u-sheet')].filter((d) => { const r = d.getBoundingClientRect(); return r.height > 40 && getComputedStyle(d).visibility !== 'hidden'; });
  const root = dialogs.length ? dialogs[dialogs.length - 1] : document.body;
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.15 && r.bottom > 1 && r.top < vh - 1 && r.right > 1 && r.left < vw - 1; };
  const text = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const short = (s) => s.replace(/\s+/g, ' ').trim().slice(0, 70);
  const push = (k, what, level = 'BUG') => out.push({ k, what: short(what), level });
  const labelOf = (el) => {
    const by = el.getAttribute('aria-labelledby');
    return (el.getAttribute('aria-label') || (by && by.split(/\s+/).map((id) => text(document.getElementById(id) || el)).join(' ')) || text(el) || el.getAttribute('title') || el.getAttribute('placeholder')
      || [...el.querySelectorAll('img[alt], svg[aria-label]')].map((i) => i.getAttribute('alt') || i.getAttribute('aria-label')).join(' ')
      || (el.id && text(document.querySelector(`label[for="${el.id}"]`) || document.createElement('i'))) || (el.closest('label') ? text(el.closest('label')) : '') || '').trim();
  };

  // 1. One switch per row, and its words must be the row's words.
  const SW = '[role=switch], input[type=checkbox]:not([hidden])';
  for (const row of root.querySelectorAll('.u-item, .u-row, label')) {
    if (!vis(row)) continue;
    const n = [...row.querySelectorAll(SW)].filter(vis).length;
    if (n > 1) push('ROW WITH ' + n + ' SWITCHES', text(row));
  }
  for (const sw of root.querySelectorAll(SW)) {
    if (!vis(sw)) continue;
    const row = sw.closest('.u-item, label, .u-row') || sw.parentElement;
    const words = (sw.getAttribute('aria-label') || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);
    const rt = text(row).toLowerCase();
    if (words.length && !words.some((w) => rt.includes(w))) push('SWITCH WORDS DO NOT MATCH ITS ROW', `"${sw.getAttribute('aria-label')}" in row "${text(row)}"`);
    if (!text(row)) push('SWITCH WITH NO WORDS BESIDE IT', sw.getAttribute('aria-label') || '');
  }

  // 2. Every control has a name.
  const CTL = 'button, a[href], select, textarea, input:not([type=hidden]):not([hidden]), [role=button], [role=switch], [role=tab]';
  const controls = [...root.querySelectorAll(CTL)].filter(vis);
  for (const el of controls) if (!labelOf(el)) push('CONTROL WITH NO NAME', el.outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>'));

  // 3. Words that should never reach a person.
  const all = root.innerText || '';
  for (const [k, re] of [
    ['"undefined" / "NaN" / "null" IN THE TEXT', /[^.\n]{0,30}\b(undefined|NaN|null|Invalid Date|\[object [A-Za-z]+\])(?![a-z])[^.\n]{0,20}/g],
    ['CODE LEFT IN THE TEXT', /[^\n]{0,24}(\$\{|\{\{|\}\}|&nbsp;|&amp;|&#\d+;|\\n)[^\n]{0,20}/g],
    ['ONE OF SOMETHING WRITTEN AS MANY', /(?:^|[^\d.,:])(1 (?:notes|people|days|replies|languages|entries|helpers|voice notes|items|things|packets|persons|weeks|mornings|slips|cards|questions|searches|photos|words)\b)[^\n]{0,20}/g],
    ['DOUBLED MARK', /[^\n]{0,24}(,,|\.\.\.\.|,\s*\.|· ·|··|₹\s*₹|\(\s*\)|:\s*:|- -|\s[.,](?=\s))[^\n]{0,18}/g],
    ['MONEY THAT IS NOT A NUMBER', /[^\n]{0,20}₹\s*(?![\d-]|\s*a\b|\s*each|\s*per|\s*off|\)|\s*\d)[^\n]{0,14}/g],
  ]) for (const m of all.matchAll(re)) push(k, m[0]);
  for (const el of root.querySelectorAll('small, p, h2, h3, li')) {
    if (!vis(el)) continue;
    const t = text(el);
    if (/^[·,\-:;]|[·,:;]$/.test(t) && t.length > 1 && !/[:]$/.test(t)) push('TEXT STARTS OR ENDS WITH A LOOSE MARK', t);
  }

  // 4. Nothing empty, nothing broken.
  for (const el of root.querySelectorAll('.u-card, .u-list, .u-item, .u-pill, .u-chip, .u-btn, .u-bubble, .u-note, .u-answer, .u-hint, h1, h2, h3')) {
    if (!vis(el)) continue;
    if (!text(el) && !el.querySelector('svg, img, input, canvas')) push('EMPTY BOX', el.className + ' ' + el.tagName);
  }
  for (const img of root.querySelectorAll('img')) if (vis(img) && img.complete && !img.naturalWidth) push('PICTURE DID NOT LOAD', img.src);

  // 5. One control lying on another (not the fixed bars: a page scrolls under those).
  const fixedUp = (el) => { for (let p = el; p && p !== document.body && p !== root; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') return true; } return false; };
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 1 || cy < 1 || cx > vw - 1 || cy > vh - 1) continue;
    const t = document.elementFromPoint(cx, cy);
    if (!t || t === el || el.contains(t) || t.contains(el)) continue;
    if (fixedUp(t) && !fixedUp(el)) continue;
    if (!root.contains(t) || /scrim/.test(String(t.className))) continue;
    // A layer that is meant to cover the page (welcome tour, tips, the quick-actions menu, the side menu) is not a mistake.
    const OVER = '.u-welcome, .u-tip-layer, .u-fan, .u-fan-close, .u-drawer';
    if (t.closest(OVER) && !el.closest(OVER)) continue;
    const other = t.closest(CTL) || t;
    if (other === el) continue;
    push('ONE CONTROL LIES ON ANOTHER', `"${labelOf(el)}" is under "${labelOf(other) || text(other) || other.className}"`);
  }

  // 6. Two controls with the same name side by side (a person cannot tell them apart).
  const names = new Map();
  for (const el of controls) {
    if (el.closest('.u-conversation, .u-quick, .u-list, .u-ask-list, .u-review-card, .u-bubble, table, .u-day, .st-row, .lp')) continue;
    const n = labelOf(el); if (!n || n.length < 3) continue;
    names.set(n, (names.get(n) || 0) + 1);
  }
  for (const [n, c] of names) if (c > 1) push('TWO CONTROLS WITH THE SAME NAME', `${c} x "${n}"`, 'look');

  // 7. For the reader: text that is cut, and very small text.
  for (const el of root.querySelectorAll('*')) {
    if (!vis(el) || !text(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) push('cut with "..."', text(el), 'look');
    else if (!el.children.length && /hidden|clip/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 3 && el.clientHeight > 0) push('TEXT CUT AT THE BOTTOM', text(el));
    if (!el.children.length && parseFloat(cs.fontSize) < 11) push('very small text ' + cs.fontSize, text(el), 'look');
  }
  // 7a. Nothing sticks out of its card, or off the side of the screen (the calendar's Saturday did, on a 320 phone).
  const scrolls = (el, stop) => { for (let p = el.parentElement; p && p !== stop.parentElement; p = p.parentElement) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; } return false; };
  const stuck = new Set();
  for (const el of root.querySelectorAll('.u-card *, .u-list *, .u-cal *, .u-bubble *')) {
    if (!vis(el) || getComputedStyle(el).position === 'absolute') continue;
    const box = el.closest('.u-card, .u-list, .u-bubble'); if (!box || box === el) continue;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    if ((r.right > b.right + 6 || r.left < b.left - 6) && !scrolls(el, box) && ![...stuck].some((s) => s.contains(el))) { stuck.add(el); push('STICKS OUT OF ITS CARD', `${text(el) || el.className} (${Math.round(Math.max(r.right - b.right, b.left - r.left))}px)`); }
  }
  for (const el of root.querySelectorAll('button, a, input, select, textarea, h1, h2, h3, p, .u-card, .u-list, .u-item')) {
    if (!vis(el) || /fixed/.test(getComputedStyle(el).position)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < vw && (r.right > vw + 4 || r.left < -4) && !scrolls(el, document.body)) push('GOES OFF THE SIDE OF THE SCREEN', text(el) || labelOf(el) || el.className, 'look');
  }
  // 7b. The grey hint in a box must fit in the box (a browser cuts it without "...").
  for (const el of root.querySelectorAll('textarea[placeholder], input[placeholder]')) {
    if (!vis(el) || el.value || !el.placeholder) continue;
    const cs = getComputedStyle(el); const c = document.createElement('canvas').getContext('2d');
    c.font = `${cs.fontStyle} ${cs.fontWeight} ${el.style.getPropertyValue('--hint') || cs.fontSize} ${cs.fontFamily}`;
    const need = c.measureText(el.placeholder).width, have = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    // In a tall box (a textarea of two lines or more) the hint wraps to the next line: that is not a cut.
    const lines = el.tagName === 'TEXTAREA' && !/nowrap|pre$/.test(getComputedStyle(el, '::placeholder').whiteSpace || '') ? Math.max(1, Math.round((el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3))) : 1;
    if (lines > 1 && need <= have * lines * 0.85) continue;
    if (need > have + 1) push('THE GREY HINT IS CUT', `"${el.placeholder}" needs ${Math.ceil(need)}px, has ${Math.floor(have)}px`);
  }
  // 7c. The choice shown in a list box must fit in the box ("House help" was shown as "House he").
  for (const el of root.querySelectorAll('select')) {
    if (!vis(el) || el.selectedIndex < 0) continue;
    const cs = getComputedStyle(el); const c = document.createElement('canvas').getContext('2d');
    c.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const said = el.options[el.selectedIndex].text;
    const need = c.measureText(said).width, have = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 18;
    if (need > have + 1) push('THE CHOICE IN A LIST BOX IS CUT', `"${said}" needs ${Math.ceil(need)}px, has ${Math.floor(have)}px`);
  }
  // 7d. Words must stand out from the box they sit in (in dark mode "today" was black on dark gold).
  const rgb = (v) => { const m = /rgba?\(([^)]+)\)/.exec(v); if (!m) return null; const p = m[1].split(/[ ,/]+/).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 && !Number.isNaN(p[3]) ? p[3] : 1 }; };
  const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  for (const el of root.querySelectorAll('*')) {
    if (!vis(el) || el.disabled || el.closest('[disabled], [aria-disabled=true]')) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
    // An emoji is drawn in its own colours: the text colour does not apply to it.
    if (/^[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}\u200d\ufe0f\s]+$/u.test(el.textContent)) continue;
    const cs = getComputedStyle(el); const bg = rgb(cs.backgroundColor), fg = rgb(cs.color);
    if (!bg || !fg || bg.a < 0.9 || fg.a < 0.9 || cs.backgroundImage !== 'none') continue;
    const a = lum(bg), b = lum(fg); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 2.2) push('WORDS HARD TO SEE ON THEIR BOX', `${text(el)} (contrast ${ratio.toFixed(1)})`);
  }
  // 7e. An icon keeps the size it was given (beside long words or a text box it was squeezed to a dot).
  for (const el of root.querySelectorAll('svg[width]')) {
    const want = parseFloat(el.getAttribute('width')); const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (!want || cs.display === 'none' || cs.visibility === 'hidden' || r.bottom < 1 || r.top > vh - 1) continue;
    if (el.closest('[style*="scale"], .u-orb, .u-art, .u-welcome-art') || /px/.test(el.style.width)) continue;
    const box = el.parentElement.getBoundingClientRect(); if (box.width < 2 || box.height < 2) continue;
    // A big picture made smaller to fit a narrow phone, with its shape kept, is not squeezed.
    const tall = parseFloat(el.getAttribute('height')) || want;
    if (want > 64 && Math.abs(r.width / r.height - want / tall) < 0.1 * (want / tall)) continue;
    if (r.width < want * 0.7) push('AN ICON IS SQUEEZED', `${labelOf(el.closest(CTL) || el.parentElement) || el.parentElement.className}: ${want}px drawn at ${Math.round(r.width)}px`);
  }
  // 8. The same sentence twice in a row.
  for (const el of root.querySelectorAll('p, small, li, .u-hint, .u-item')) {
    const nx = el.nextElementSibling;
    if (nx && vis(el) && vis(nx) && text(el).length > 24 && text(el) === text(nx)) push('THE SAME SENTENCE TWICE', text(el));
  }
  return out;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const findings = []; const seen = new Set(); let shots = 0; const stopped = [];

  const variants = [
    { tag: 'en-390', w: 390, h: 800 },
    { tag: 'keys-390', w: 390, h: 800, brain: true, voice: true },
    { tag: 'ta-320', w: 320, h: 640, prefs: { appLang: 'ta' } },
    { tag: 'hi-360-easy-dark', w: 360, h: 740, prefs: { appLang: 'hi', easy: true, theme: 'dark' } },
    { tag: 'first-run-360', w: 360, h: 740, fresh: true },
  ].filter((v) => !ONLY || v.tag.includes(ONLY));

  for (const v of variants) {
    const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: 1, hasTouch: true, permissions: ['microphone'] });
    await ctx.addInitScript(([v]) => { try {
      if (!v.fresh && !localStorage.getItem('unisay:prefs')) localStorage.setItem('unisay:prefs', JSON.stringify({ onboarded: true, tipsSeen: true, haptics: false, theme: 'light', ...(v.prefs || {}) }));
      if ((v.brain || v.voice) && !localStorage.getItem('unisay:ai')) localStorage.setItem('unisay:ai', JSON.stringify({ ...(v.brain ? { brain: { provider: 'claude', key: 'sk-ant-fake-for-tests', model: 'claude-opus-5-5' } } : {}), ...(v.voice ? { voice: { key: 'fake-voice-key-for-tests', voiceId: 'v1', voiceName: 'Jessica' } } : {}) }));
      window.confirm = () => true;
    } catch {} }, [v]);
    await ctx.route('https://wa.me/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'WA' }));
    await ctx.route('https://api.anthropic.com/**', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"type":"error","error":{"type":"api_error","message":"test"}}' }));
    await ctx.route('https://api.elevenlabs.io/**', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }));
    await ctx.route('https://api.mymemory.translated.net/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ responseStatus: 200, responseData: { translatedText: 'অনুবাদ করা বার্তা' /* a stand-in that means "translated message": the real service is not called */ } }) }));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => findings.push({ where: v.tag, k: 'SCRIPT ERROR', what: String(e).slice(0, 160), level: 'BUG' }));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|api\.(anthropic|elevenlabs)/.test(m.text())) findings.push({ where: v.tag, k: 'CONSOLE ERROR', what: m.text().slice(0, 160), level: 'BUG' }); });

    // Photograph and scan what is open now, from its top to its bottom.
    const look = async (name, { wait = 500 } = {}) => {
      await page.waitForTimeout(wait);
      const steps = await page.evaluate(() => {
        const ds = [...document.querySelectorAll('.u-sheet')].filter((d) => d.getBoundingClientRect().height > 40);
        const sc = ds.length ? ds[ds.length - 1] : (document.getElementById('u-page') && document.getElementById('u-page').scrollHeight > document.getElementById('u-page').clientHeight + 4 ? document.getElementById('u-page') : document.scrollingElement);
        window.__sc = sc; sc.scrollTo(0, 0);
        return Math.min(9, Math.max(1, Math.ceil((sc.scrollHeight - sc.clientHeight) / Math.max(200, sc.clientHeight - 140)) + 1));
      });
      for (let i = 0; i < steps; i++) {
        if (i) { await page.evaluate((i) => { const sc = window.__sc; sc.scrollTo(0, i * Math.max(200, sc.clientHeight - 140)); }, i); await page.waitForTimeout(180); }
        for (const f of await page.evaluate(scan)) {
          const key = f.level === 'look' ? `${f.k}|${f.what}` : `${v.tag}|${name}|${f.k}|${f.what}`; if (seen.has(key)) continue; seen.add(key);
          findings.push({ where: `${v.tag} ${name}`, ...f });
        }
        await page.screenshot({ path: `${OUT}${v.tag}--${name}-${i + 1}.png` }); shots++;
      }
      await page.evaluate(() => window.__sc && window.__sc.scrollTo(0, 0));
    };
    const step = async (name, fn) => { try { await fn(); } catch (e) { stopped.push(`${v.tag} ${name}: ${String(e).split('\n')[0].slice(0, 200)}`); await page.screenshot({ path: `${OUT}${v.tag}--STOPPED-${name}.png` }).catch(() => {}); await page.keyboard.press('Escape').catch(() => {}); } };
    const esc = async () => { await page.keyboard.press('Escape'); await page.waitForTimeout(450); };
    const easy = Boolean(v.prefs && v.prefs.easy);
    const understand = async (text) => {
      if (easy) { await page.locator('.u-talk-big').click(); await page.getByLabel('Type instead').fill(text); await page.getByRole('button', { name: 'Review' }).click(); }
      else { await page.getByLabel('Message your household').fill(text); await page.getByLabel('Review and send').click(); }
    };
    const go = async (p) => { await page.goto(BASE + p); await page.waitForTimeout(600); };

    if (v.fresh) {
      // The very first minutes: the welcome tour, then the tips.
      await go('/app');
      for (let i = 1; i <= 11; i++) {
        await step('welcome-' + String(i).padStart(2, '0'), async () => {
          await look('welcome-' + String(i).padStart(2, '0'), { wait: 900 });
          // The big button of the tour (never "Skip": every step must be seen), then the tips' own Next / Got it.
          const big = page.locator('.u-welcome-foot .u-btn');
          const next = (await big.count()) ? big.first() : page.getByRole('button', { name: /^(Next|Got it)$/ }).last();
          if (await next.count()) await next.click({ timeout: 2000 });
        });
      }
      await ctx.close(); continue;
    }

    await step('home-empty', async () => { await go('/app'); await look('home-empty'); });
    await step('talk-panel', async () => { if (easy) await page.locator('.u-talk-big').click(); else await page.locator('.u-composer .u-talk').click(); await look('talk-panel', { wait: 900 }); await page.getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(400); });
    await step('add-people-by-voice', async () => { await understand('Kamala is my maid she speaks Kannada 4500 a month and my driver is Arjun'); await page.getByRole('dialog', { name: 'Add people' }).waitFor(); await look('add-people'); await esc(); });
    await step('add-person-form', async () => { await page.getByRole('button', { name: 'Fill a form instead' }).click(); await look('add-person-form'); await esc(); });
    await step('sample', async () => { await page.getByRole('button', { name: 'Try a sample household' }).click(); await page.waitForTimeout(500); await look('home-sample'); });
    if (!easy) await step('examples', async () => { await page.getByLabel('Examples').click(); await look('examples'); await page.getByLabel('Close examples').click(); });
    await step('insights', async () => { await page.getByRole('button', { name: /Summarise insights/ }).click(); await page.waitForTimeout(v.brain ? 2500 : 900); await look('insights'); });
    await step('review', async () => { await understand(LINE); await page.locator('.u-sticky-actions .u-btn.primary').waitFor({ timeout: 25000 }); await look('review', { wait: 1000 }); });
    await step('review-edit', async () => { await page.getByLabel(/^Edit message to/).first().click(); await look('review-edit'); await page.getByLabel(/^Edit message to/).first().click().catch(() => {}); });
    await step('review-noticed', async () => { await page.getByRole('button', { name: /Add paid leave/ }).click(); await look('review-noticed-added'); });
    await step('sent', async () => { await page.locator('.u-sticky-actions .u-btn.primary').click(); await look('sent-toast', { wait: 900 }); await page.waitForTimeout(7000); await look('home-sent'); });
    await step('answer', async () => { await understand('How much do I owe Sunita this month?'); await page.getByRole('dialog', { name: 'Answer' }).waitFor(); await look('answer'); await page.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(400); });
    await step('answer-today', async () => { await understand('What is happening at home today?'); await page.getByRole('dialog', { name: 'Answer' }).waitFor(); await look('answer-today'); await page.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(400); });
    await step('answer-use', async () => { await understand('How many notes have I sent?'); await page.getByRole('dialog', { name: 'Answer' }).waitFor(); await look('answer-use'); await page.getByRole('button', { name: 'Done' }).click(); await page.waitForTimeout(400); });
    await step('reminder', async () => { await understand('Remind Sunita at 5 pm to switch on the motor'); await page.locator('.u-sticky-actions .u-btn.primary').waitFor({ timeout: 25000 }); await look('review-reminder'); await esc(); });
    await step('remember', async () => { await understand('Remember that we are vegetarian and Appa is diabetic'); await look('remember', { wait: 1500 }); await esc(); });
    await step('whatsapp-step', async () => { await page.locator('.u-wa-next').last().click(); await look('whatsapp-step', { wait: 700 }); await page.waitForTimeout(4000); });
    await step('reply', async () => {
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('unisay:v2')); s.messages.push({ id: 'r1', helperId: 'sunita', from: 'helper', kind: 'reply', createdAt: Date.now(), en: 'Didi, the gas is almost finished, and I need a ₹500 advance.', native: 'দিদি, গ্যাস প্রায় শেষ, আর আমার ৫০০ টাকা অ্যাডভান্স লাগবে।', nativeLang: 'bn', translated: 'preset', chips: [{ id: 'c1', kind: 'shopping', label: 'Add gas cylinder to shopping list', item: 'Gas cylinder' }, { id: 'c2', kind: 'advance', label: 'Approve ₹500 advance', amount: 500 }] }); localStorage.setItem('unisay:v2', JSON.stringify(s)); });
      await page.reload(); await page.waitForTimeout(900); await look('home-reply');
      await page.getByRole('button', { name: /Add gas cylinder/ }).click(); await page.getByRole('button', { name: /Approve ₹500/ }).click(); await page.waitForTimeout(600); await look('home-reply-done');
    });
    await step('shopping', async () => { await page.locator('.u-outline-card', { hasText: 'to buy' }).click(); await look('shopping'); await esc(); });

    // Every person: the sheet, the edit form, talk together.
    for (const who of ['Sunita', 'Raju', 'Ramesh']) {
      await step('person-' + who, async () => {
        await go('/app/people'); await page.locator('.u-item', { hasText: who }).first().click(); await page.waitForSelector('.u-person-more');
        await look('person-' + who);
        if (who !== 'Sunita') { await esc(); return; }
        await page.getByRole('button', { name: 'Say thank you' }).click(); await look('person-thanked', { wait: 900 });
        await page.getByRole('button', { name: /^Introduce Unisay/ }).click().catch(() => {}); await page.waitForTimeout(600);
        await page.getByLabel(/^Reply from/).fill('ঠিক আছে দিদি'); await look('person-reply-typed');
        await page.getByRole('button', { name: 'Talk together' }).click(); await look('talk-together', { wait: 800 });
        await page.getByRole('button', { name: 'Back' }).click(); await page.waitForTimeout(300);
        await page.getByRole('button', { name: 'Edit', exact: true }).click(); await look('person-edit');
        await page.getByLabel('WhatsApp number').fill('98765'); await look('person-edit-bad-number');
        await page.getByLabel('WhatsApp number').fill('9876543210');
        await page.getByRole('radio', { name: 'Daily' }).or(page.getByRole('button', { name: 'Daily' })).first().click(); await look('person-edit-daily');
        await page.getByRole('radio', { name: 'Per item' }).or(page.getByRole('button', { name: 'Per item' })).first().click(); await look('person-edit-per-item');
        await esc();
      });
    }
    await step('people', async () => { await go('/app/people'); await look('people'); await page.getByRole('button', { name: 'Quick actions' }).click(); await look('people-menu', { wait: 800 }); await page.getByRole('button', { name: 'Close' }).click(); });
    await step('custom-job', async () => {
      await go('/app'); await page.getByRole('button', { name: 'Add a person' }).click(); await page.waitForTimeout(600);
      await page.locator('label.u-field', { hasText: /^Job/ }).locator('select').first().selectOption('__new');
      await page.getByLabel('Job name').fill('Gardener'); await page.getByRole('button', { name: /Emoji for this job/ }).click(); await look('custom-job'); await esc(); await esc();
    });
    await step('ledger', async () => { await go('/app/ledger'); await look('ledger'); });
    await step('ledger-people', async () => { for (const who of ['Raju', 'Ramesh', 'Manoj']) { await page.getByRole('tab', { name: who }).click(); await look('ledger-' + who); } });
    await step('ledger-month-end', async () => { const b = page.getByRole('button', { name: /month end|everyone/i }).first(); if (await b.count()) { await b.click(); await look('ledger-month-end', { wait: 900 }); } });
    await step('ask', async () => { await go('/app/ask'); await look('ask-empty'); await page.getByLabel('Ask Unisay').fill('How much do I owe everyone this month?'); await page.getByLabel('Send question').first().click(); await page.waitForTimeout(v.brain ? 4000 : 1500); await look('ask-answer'); });
    await step('ask-plan', async () => { await page.getByLabel('Ask Unisay').fill('We have six guests on Saturday, plan it'); await page.getByLabel('Send question').first().click(); await page.waitForTimeout(v.brain ? 4000 : 1500); await look('ask-plan'); });
    await step('settings', async () => { await go('/app'); await page.getByRole('button', { name: 'Settings' }).click(); await look('settings', { wait: 900 }); });
    await step('connect', async () => { const row = page.locator('.u-sheet .u-item', { hasText: /Claude|Connect|AI|brain/i }).first(); await row.click(); await look('connect-ai', { wait: 800 }); await esc(); });
    await step('settings-close', async () => { await esc(); await esc(); });
    await step('drawer', async () => { await go('/app'); await page.getByRole('button', { name: 'Menu' }).click(); await look('drawer', { wait: 800 }); await page.mouse.click(v.w - 6, v.h / 2); await page.waitForTimeout(450); });
    await step('phones', async () => { await page.getByRole('button', { name: 'Menu' }).click(); await page.waitForTimeout(450); await page.getByRole('button', { name: /^Helper phones/ }).click(); await look('phones', { wait: 800 }); await esc(); });
    await step('incoming', async () => { await page.evaluate(() => window.dispatchEvent(new CustomEvent('unisay:share', { detail: { text: 'ঠিক আছে দিদি, কাল আসব' } }))); await page.waitForTimeout(500); if (await page.getByText('Who is this reply from?').count()) { await look('incoming'); await esc(); } });
    for (const who of ['sunita', 'raju']) await step('helper-phone-' + who, async () => { await go('/h/' + who); await look('helper-phone-' + who); const d = page.getByRole('button', { name: /Demo replies/ }); if (await d.count()) { await d.click(); await look('helper-demo-replies-' + who, { wait: 700 }); } });
    await step('listen', async () => {
      const link = await page.evaluate(() => { const note = { t: 'Sunita, শুক্রবার থেকে শনিবার পর্যন্ত আপনার ছুটি, টাকা কাটা হবে না।', l: 'bn', n: 'Sunita', f: 'Priya', r: '919000012345' }; const bytes = new TextEncoder().encode(JSON.stringify(note)); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b) }); return '/n/#' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); });
      await go(link); await look('listen');
      await go('/n/#broken'); await look('listen-broken');
    });
    await step('slip', async () => {
      await go('/app/ledger'); const slip = await page.getByText(/^See what .* gets$/).getAttribute('href');
      await go('/p/' + slip.slice(slip.indexOf('#'))); await look('slip');
      await go('/p/#broken'); await look('slip-broken');
    });
    await step('door', async () => {
      const b64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      void b64;
      const hash = await page.evaluate(() => { const o = { n: 'Raju', l: 'or', f: 'Priya', r: '919876543210' }; const bytes = new TextEncoder().encode(JSON.stringify(o)); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b) }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); });
      await go('/d/#' + hash); await look('door');
      await page.locator('.u-door-grid button').nth(2).click(); await look('door-picked', { wait: 700 });
      await go('/d/#broken'); await look('door-broken');
    });
    await ctx.close();
  }

  // The stage and the landing page, once each.
  if (!ONLY || 'stage'.includes(ONLY)) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    await page.goto(BASE + '/stage'); await page.waitForTimeout(2500);
    for (const f of await page.evaluate(scan)) findings.push({ where: 'stage', ...f });
    await page.screenshot({ path: OUT + 'stage-1366.png' }); shots++;
    await page.goto(BASE + '/'); await page.waitForTimeout(1500);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0, i = 1; y < h && i <= 14; y += 700, i++) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(250); for (const f of await page.evaluate(scan)) { const key = 'landing|' + f.k + f.what; if (!seen.has(key)) { seen.add(key); findings.push({ where: 'landing', ...f }); } } await page.screenshot({ path: `${OUT}landing-${String(i).padStart(2, '0')}.png` }); shots++; }
    await ctx.close();
  }

  await browser.close();
  const bugs = findings.filter((f) => f.level === 'BUG');
  for (const f of findings) console.log(`${f.level === 'BUG' ? 'BUG ' : 'look'} | ${f.where} | ${f.k} | ${f.what}`);
  for (const s of stopped) console.log('STOPPED | ' + s);
  fs.writeFileSync(OUT + 'findings.json', JSON.stringify({ findings, stopped }, null, 1));
  console.log(`\neyes: ${shots} pictures, ${bugs.length} findings, ${findings.length - bugs.length} to look at, ${stopped.length} steps stopped`);
  process.exit(bugs.length || stopped.length ? 1 : 0);
})();
