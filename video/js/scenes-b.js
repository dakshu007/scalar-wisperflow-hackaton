// Scenes 4 to 7: the chapter rail, the employer's phone (real captures of the app), and the demo itself:
// the sentence, the split into cards, "Unisay noticed", the receipt, and sending on WhatsApp.
(function () {
  const { h, s, P, O, A, C, TXT, DRAW, clamp, lerp, prog, E, spring, tw, mix, words, wordsIn, bez, bezD, n2, n3 } = window.U;
  const { icon, iconHTML, orb, avatar, phone, tapAt, press, bars, PEOPLE, LANGNAME, OWN, NOTE } = window.PARTS;
  const F = window.FILM, D = window.FILM_DATA, COL = window.COL, ORDER = window.ORDER;
  const R = D.rects, STR = D.strips;

  /* ---------------- The sentence, and when each word is said ---------------- */
  const TAMIL = new Set(['naanga', 'ooru', 'la', 'irukka', 'maatom', 'paal', 'vendam', 'akka', 'ku', 'mattum', 'pannunga']);
  const SENT = (() => {
    let t = 20.7; const list = [];
    D.line.split(' ').forEach((w) => { list.push({ text: w, t0: t, tamil: TAMIL.has(w.toLowerCase().replace(/[^a-z]/g, '')) }); t += 0.228 + (/\.$/.test(w) ? 0.35 : 0); });
    return { words: list, end: t };
  })();
  // How loud the voice is at t (0..1): a small bump on every word.
  SENT.level = (t) => { let v = 0; for (const w of SENT.words) { const d = Math.abs(t - (w.t0 + 0.11)); if (d < 0.27) v = Math.max(v, 1 - d / 0.27); } return E.inOutSine(v); };
  window.SENT = SENT;
  // The parts of the sentence, by word number.
  const PART = { date: [0, 2], ramesh: [9, 10], manoj: [11, 12], sunita: [13, 19], raju: [20, 25] };
  const WAT = [51.4, 52.0, 52.6, 53.2, 53.8];          // the five taps on the WhatsApp button
  window.WAT = WAT;

  /* ---------------- The chapter rail (not moved by the camera) ---------------- */
  const CH = [
    { n: 1, t: 'Speak once', a: 19.6, dock: 20.9 },
    { n: 2, t: 'Split by person', a: 29.2, dock: 30.8 },
    { n: 3, t: 'Unisay noticed', a: 39.6, dock: 41.3 },
    { n: 4, t: 'Sent on WhatsApp', a: 50.2, dock: 52.2 },
    { n: 5, t: 'Heard in her language', a: 56.2, dock: 58.2 },
    { n: 6, t: 'Answered in her voice', a: 63.0, dock: 65.0 },
    { n: 7, t: 'The books write themselves', a: 72.0, dock: 74.0 },
    { n: 8, t: 'Ask your home', a: 79.2, dock: 80.9 },
    { n: 9, t: 'Also inside', a: 85.6, dock: 87.3 },
  ];
  F.add('rail', 19.3, 92.0, (root) => {
    const o = orb(root, 48);
    const line = h('div', 'rail-line a', root); line.style.width = '300px';
    const fill = h('b', null, line);
    const labs = CH.map((c) => h('div', 'chap', root, (c.n ? '<i>' + c.n + '</i>' : '') + '<span>' + c.t + '</span>'));
    CH.forEach((c) => F.hit(c.a, 'land', 'chapter: ' + (c.n ? c.n + ' ' : '') + c.t));
    return (t) => {
      const out = 1 - tw(t, 91.3, 91.75, E.inCubic);
      P(o.el, 120, 108, 1 + 0.03 * Math.sin(t * 2.2)); o.set(t, 1.6 + 1.3 * Math.pow(Math.sin(t * 1.7), 2)); O(o.el, prog(t, 19.85, 19.95) * out);
      P(line, 164, 148); O(line, tw(t, 19.7, 20.2) * out);
      C(fill, 'transform', 'scaleX(' + n3(prog(t, 19.4, 91.3)) + ')');
      labs.forEach((el, i) => {
        const c = CH[i], next = CH[i + 1], end = next ? next.a : 91.3;
        if (t < c.a - 0.01 || t > end) { O(el, 0); return; }
        // the old title is gone before the new one comes in: two titles are never on screen together
        const inn = tw(t, c.a, c.a + 0.5), outp = next ? tw(t, end - 0.28, end - 0.03, E.inCubic) : 0;
        const big = c.dock ? 1 - tw(t, c.dock - 0.6, c.dock, E.inOutCubic) : 0;
        P(el, 164, 88 + (1 - inn) * 22 - outp * 16, lerp(1.16, 1.6, big));
        O(el, inn * (1 - outp) * out);
      });
    };
  }, 'hud');

  /* ---------------- Where the employer's phone stands ---------------- */
  const ephPos = (t) => {
    if (t < 60) {
      const up = spring(t - 19.42, 1.7, 0.78);
      const s6 = tw(t, 39.6, 40.5, E.inOutCubic), out = tw(t, 54.8, 56.1, E.inCubic);
      return [lerp(300, 262, s6) - out * 780, 585 + (1 - up) * 820, lerp(0.9, 0.8, s6), 4 * (1 - tw(t, 19.42, 20.3, E.outCubic))];
    }
    const inn = spring(t - 64.3, 1.7, 0.8), s10 = tw(t, 70.9, 71.7, E.inOutCubic), s11 = tw(t, 79.2, 80.0, E.inOutCubic), out = tw(t, 85.4, 86.2, E.inCubic);
    return [lerp(-330, 262, inn) + (s10 - s11) * 208 - out * 780, 585, 0.8 + (s10 - s11) * 0.06, 0];
  };
  // A point on its screen (390 x 844), in stage coordinates.
  const ephPt = (t, x, y) => { const [cx, cy, sc] = ephPos(t); return [cx + (x - 195) * sc, cy + (y - 422) * sc]; };
  window.EPH = { pos: ephPos, pt: ephPt };

  // How far the review sheet is scrolled.
  const SCROLL = [[29.5, 30.5, 0, 365], [32.3, 33.0, 365, 598], [34.4, 35.1, 598, 830], [36.5, 37.0, 830, 839], [39.6, 40.6, 839, 190], [46.3, 47.4, 190, 700], [48.0, 49.0, 700, STR.stripB.max]];
  const scrollAt = (t) => { let v = 0; for (const k of SCROLL) { if (t >= k[1]) v = k[3]; else if (t > k[0]) { v = lerp(k[2], k[3], E.inOutCubic(prog(t, k[0], k[1]))); break; } else break; } return v; };

  F.add('ephone', 19.3, 86.4, (root) => {
    const ph = phone(root), sc = ph.screen;
    const home = ph.img('e-home');
    const wa = [0, 1, 2, 3, 4, 5].map((k) => ph.img('e-wa' + k));
    const reply = ph.img('e-reply'), approved = ph.img('e-approved'), ledger = ph.img('e-ledger');
    const ring = h('div', 'a', sc); ring.style.cssText += 'left:31px;top:465px;width:328px;height:105px;border-radius:22px;border:4px solid #fff;box-shadow:0 0 0 3px rgba(255,255,255,.25);transform-origin:50% 50%;';
    const blur = ph.img('e-blur');
    const dim = h('div', 'scrim', sc);

    // the talk panel: real pieces, with the orb and the words alive
    const panel = h('div', 'a', sc); panel.style.cssText += 'width:390px;height:620px;background:#fff;border-radius:34px 34px 0 0;overflow:hidden;';
    const pTop = h('img', 'a', panel); pTop.src = 'assets/film/talk-top.png'; pTop.style.cssText += 'width:390px;height:82px;';
    const pHint = h('img', 'a', panel); pHint.src = 'assets/film/talk-hint.png'; pHint.style.cssText += 'width:390px;height:78px;';
    const pRow = h('img', 'a', panel); pRow.src = 'assets/film/talk-row.png'; pRow.style.cssText += 'width:390px;height:112px;';
    const pOrb = orb(panel, 170);
    const pText = h('div', 'a', panel); pText.style.cssText += 'left:18px;width:354px;font-size:21px;line-height:28.35px;font-weight:400;text-align:center;color:#1b1b1a;';
    const pW = SENT.words.map((w, i) => { const sp = h('span', null, pText); sp.textContent = w.text + (i < SENT.words.length - 1 ? ' ' : ''); return sp; });
    // which line each word falls on, and when the panel has to grow
    const lineOf = pW.map((sp) => Math.round(sp.offsetTop / 28.35));
    const GROW = [];
    lineOf.forEach((l, i) => { if (l >= 2 && (i === 0 || lineOf[i - 1] !== l)) GROW.push({ t: SENT.words[i].t0 - 0.12, by: 28.35 }); });
    if (GROW.length) GROW[0].by = 3 * 28.35 - 78 > 0 ? 3 * 28.35 - 78 : 0;
    const growAt = (t) => { let g = 0; for (const k of GROW) g += k.by * tw(t, k.t, k.t + 0.3, E.outCubic); return g; };

    // the review sheet: one long capture that scrolls, and its bottom bar
    const sheet = h('div', 'a', sc); sheet.style.cssText += 'width:390px;height:' + (844 - STR.stripA.sheetY) + 'px;border-radius:30px 30px 0 0;overflow:hidden;background:#f4f3ef;';
    const stA = h('img', 'a', sheet); stA.src = 'assets/film/stripA.png'; stA.style.cssText += 'width:390px;height:' + STR.stripA.h + 'px;';
    const stB = h('img', 'a', sheet); stB.src = 'assets/film/stripB.png'; stB.style.cssText += 'width:390px;height:' + STR.stripB.h + 'px;';
    const barA = h('img', 'a', sheet); barA.src = 'assets/film/barA.png'; barA.style.cssText += 'width:390px;height:98px;';
    const barB = h('img', 'a', sheet); barB.src = 'assets/film/barB.png'; barB.style.cssText += 'width:390px;height:98px;';

    // the answer sheet
    const ans = h('div', 'a', sc); ans.style.cssText += 'width:390px;height:' + (844 - R.answer.y) + 'px;border-radius:30px 30px 0 0;overflow:hidden;';
    const ansI = h('img', 'a', ans); ansI.src = 'assets/film/answer-sheet.png'; ansI.style.cssText += 'width:390px;';

    // taps
    const chipC = R.reply.chips[1];
    const TAPS = [
      { t: 20.2, x: R.talk.x + R.talk.w / 2, y: R.talk.y + R.talk.h / 2, light: true, what: 'tap Talk' },
      { t: 27.7, x: R.finish.x + 32, y: R.finish.y + 32, light: false, k: 0.62, what: 'tap Finish' },
      { t: 44.8, x: 164, y: 0, light: true, add: true, what: 'tap Add paid leave' },
      { t: 50.6, x: 303, y: 753, light: true, what: 'tap Send to 5' },
      ...WAT.map((tt, i) => ({ t: tt, x: 134, y: 582, light: true, what: 'tap WhatsApp ' + (i + 1) + ' of 5' })),
      { t: 71.8, x: chipC.x + chipC.w / 2, y: chipC.y + chipC.h / 2, light: true, what: 'tap Approve ₹500 advance' },
    ];
    const addR = D.reviewA.info.add;
    TAPS.forEach((k) => { k.ring = ph.tap(k.light); if (k.add) { k.x = addR.x + addR.w / 2; } F.hit(k.t, 'tap', k.what); });
    F.hit(28.2, 'land', 'the review sheet slides up'); F.hit(72.0, 'land', 'the Ledger');

    return (t) => {
      const [cx, cy, k, rot] = ephPos(t);
      if (cx < -190) { O(ph.el, 0); return; }                 // off the left edge of the frame: nothing to draw
      O(ph.el, 1); P(ph.el, cx, cy + 3 * Math.sin(t * 1.1), k, rot);

      // what is on the screen
      const sheetIn = tw(t, 28.2, 29.0) - tw(t, 50.65, 51.05, E.inCubic);
      const panelIn = tw(t, 20.3, 20.8) - tw(t, 27.8, 28.2, E.inCubic);
      const ansIn = spring(t - 79.35, 1.9, 0.85);
      O(home, t < 51.1 ? 1 : 0);
      O(blur, tw(t, 20.25, 20.6) * (1 - tw(t, 28.2, 28.7)));
      O(dim, 0.36 * Math.max(tw(t, 28.2, 28.7) * (1 - tw(t, 50.65, 51.0)), tw(t, 79.2, 79.6)));
      wa.forEach((im, i) => {
        const from = i === 0 ? 50.6 : WAT[i - 1] + 0.04, to = i < 5 ? WAT[i] + 0.3 : 65.55;
        O(im, t < from || t > to ? 0 : tw(t, from, from + (i === 0 ? 0.3 : 0.18), E.outCubic));
      });
      O(reply, t < 65.15 || t > 72.1 ? 0 : tw(t, 65.2, 65.5, E.outCubic));
      const slide = tw(t, 72.0, 72.6, E.inOutCubic), back = tw(t, 79.2, 79.5, E.inOutCubic);
      // "approved" is also the home screen that the answer sheet opens over
      if (t < 71.7 || (t > 72.65 && t < 79.15)) O(approved, 0);
      else if (t < 73) { O(approved, tw(t, 71.8, 72.02, E.outCubic)); P(approved, -390 * slide, 0); }
      else { O(approved, 1); P(approved, 0, 0); }
      if (t < 71.95 || t > 79.55) O(ledger, 0); else { O(ledger, 1 - back); P(ledger, 390 * (1 - slide), 0); }
      const rg = tw(t, 75.6, 76.1) * (1 - tw(t, 78.9, 79.2));
      O(ring, rg * (0.75 + 0.25 * Math.sin((t - 75.6) * 5))); P(ring, 0, 0, lerp(1.08, 1, tw(t, 75.6, 76.2)) + 0.012 * Math.sin((t - 75.6) * 5));

      // the talk panel
      if (panelIn <= 0.001) O(panel, 0);
      else {
        const grow = growAt(t), top = R.talkPanel.y - grow;
        O(panel, 1); P(panel, 0, top + (1 - panelIn) * (844 - top + 12));
        P(pRow, 0, 334 + grow); P(pHint, 0, 256 + grow); O(pHint, 1 - tw(t, SENT.words[0].t0 - 0.2, SENT.words[0].t0 + 0.05));
        P(pOrb.el, 195, 82 + 85, 1 + 0.03 * SENT.level(t)); pOrb.set(t * 1.15, 3 + 10 * SENT.level(t) + 1.2 * Math.sin(t * 2.4));
        P(pText, 0, 256);
        for (let i = 0; i < pW.length; i++) { const v = n3(tw(t, SENT.words[i].t0, SENT.words[i].t0 + 0.22, E.outCubic)); if (pW[i]._o !== v) { pW[i]._o = v; pW[i].style.opacity = v; } }
      }

      // the review sheet
      if (sheetIn <= 0.001) O(sheet, 0);
      else {
        const sy = scrollAt(t), ab = tw(t, 44.9, 45.2, E.inOutCubic);
        const S = ab >= 0.5 ? STR.stripB : STR.stripA;
        O(sheet, 1); P(sheet, 0, STR.stripA.sheetY + (1 - sheetIn) * 800);
        P(stA, 0, -sy); P(stB, 0, -sy); O(stA, ab < 1 ? 1 : 0); O(stB, ab);
        const by = Math.min(S.barY, S.barEndY + (S.max - sy)) - S.sheetY;
        P(barA, 0, by); P(barB, 0, by); O(barA, ab < 1 ? 1 : 0); O(barB, ab);
      }

      // the answer sheet
      if (t < 79.3) O(ans, 0); else { O(ans, 1); P(ans, 0, R.answer.y + (1 - ansIn) * 500); }

      for (const k of TAPS) tapAt(k.ring, t, k.t, k.x, k.add ? addR.y + addR.h / 2 - scrollAt(k.t) : k.y, k.k || 0.9);
    };
  });

  /* ---------------- The demo: sentence, cards, noticed, receipt, sending ---------------- */
  const CARD_W = 255;
  const CAPT = {
    ramesh: 'No milk, <mark>Friday to Sunday</mark>', manoj: 'No paper, <mark>Friday to Sunday</mark>', sunita: 'Paid leave, Friday and Saturday',
    raju: 'Iron only the school uniform', lakshmi: 'Paid leave, Friday to Sunday',
  };
  const LANDS = [30.6, 32.7, 34.8, 36.9];
  const S5X = (i) => 688 + i * 320.5, S5Y = 306, S5K = 1.1, S5N = 1.32;
  const S6X = (i) => 587.5 + i * 277, S6Y = 170, S6K = 1.03, L5X = 1650, L5K = 1.3;
  const MINI = ORDER.map((id, i) => ({ x: 896 + i * 220, y: [606, 572, 558, 572, 606][i] })), MW = 204, MH = 356;
  window.MINI = MINI; window.MINIS = MW / 414;            // a real phone picture drawn at this scale is as wide as a small one

  const makeCard = (parent, id) => {
    const n = NOTE[id];
    const el = h('div', 'card a', parent);
    el.style.marginLeft = -CARD_W / 2 + 'px';
    const top = h('div', 'top', el); top.style.background = COL[id].s;
    const who = h('div', 'who', el);
    avatar(who, id, 56, { rel: true });
    h('div', null, who, '<div class="n">' + PEOPLE[id].name + '</div><div class="l">' + LANGNAME[n.lang] + '</div>');
    h('div', 'capt', el, CAPT[id]);
    const nat = h('div', 'nat', el);
    const row = h('div', 'row', nat);
    const pl = h('div', 'pl', row); icon('play', 22, pl, { color: '#fff' });
    const br = bars(row, 22, 130, 30, COL[id].s, 3 + id.length);
    const txt = h('div', 'txt ' + n.lang, nat); txt.textContent = n.native;
    return { el, pl, br, id, nat };
  };

  F.add('demo', 20.3, 56.4, (root) => {
    const sv = s('svg', { class: 'full' }, root);

    /* the sentence: one set of words, two layouts (large, and inside the bubble) */
    const BIG = { x: 610, w: 1180, fs: 70, lh: 92 }, BUB = { x: 660, y: 84, w: 1164, pad: 30, fs: 34, lh: 46 };
    const measure = (fs, lh, w) => {
      const box = h('div', 'a', root); box.style.cssText += 'width:' + w + 'px;font-size:' + fs + 'px;line-height:' + lh + 'px;font-weight:500;letter-spacing:-0.012em;visibility:hidden;';
      const sp = SENT.words.map((wd, i) => { const e = h('span', 'w', box); e.textContent = wd.text; if (i < SENT.words.length - 1) box.appendChild(document.createTextNode(' ')); return e; });
      const out = sp.map((e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth })); out.h = box.offsetHeight;
      box.remove();
      return out;
    };
    const mBig = measure(BIG.fs, BIG.lh, BIG.w), mBub = measure(BUB.fs, BUB.lh, BUB.w - BUB.pad * 2);
    const bigY = Math.round(520 - mBig.h / 2);
    const bubH = mBub.h + 44;
    const bubble = h('div', 'bubble a', root); bubble.style.cssText += 'width:' + BUB.w + 'px;height:' + bubH + 'px;transform-origin:50% 50%;';
    const inB = (i) => [BUB.x + BUB.pad + mBub[i].x, BUB.y + 22 + mBub[i].y];
    // where the large sentence shrinks to, as one block, before it re-sets inside the bubble
    const SHR = { k: 0.4 }; SHR.x = BUB.x + (BUB.w - BIG.w * SHR.k) / 2; SHR.y = BUB.y + (bubH - mBig.h * SHR.k) / 2;
    // highlights and underlines sit under the words
    const seg = (a, b) => { const out = []; for (let i = a; i <= b; i++) { const last = out[out.length - 1]; if (last && last.y === mBub[i].y) last.x1 = mBub[i].x + mBub[i].w; else out.push({ y: mBub[i].y, x0: mBub[i].x, x1: mBub[i].x + mBub[i].w }); } return out.map((g) => ({ x: BUB.x + BUB.pad + g.x0, y: BUB.y + 22 + g.y, w: g.x1 - g.x0 })); };
    const dateSeg = seg(...PART.date)[0];
    const hl = h('div', 'hl a o0', root);
    const uls = ORDER.slice(0, 4).map((id) => seg(...PART[id]).map((g) => { const e = h('div', 'ul a', root); e.style.background = COL[id].s; e.style.width = g.w + 'px'; return { e, g }; }));
    const anchor = ORDER.slice(0, 4).map((id) => { const g = seg(...PART[id])[0]; return [g.x + g.w / 2, g.y + BUB.lh + 2]; });
    const sw = SENT.words.map((wd, i) => { const e = h('div', 'sw', root); e.textContent = wd.text; e.style.fontSize = BIG.fs + 'px'; e.style.lineHeight = BIG.lh + 'px'; return e; });
    const pill = h('div', 'pill a', root, '<i style="background:#5a60d8"></i><span style="color:#5a60d8">Tamil</span><span class="mut">+</span><i style="background:#1b1b1a"></i><span>English</span>');

    /* threads from each part of the sentence to its card */
    const cth = ORDER.slice(0, 4).map((id) => s('path', { fill: 'none', stroke: COL[id].s, 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1 }, sv));

    /* sending: the WhatsApp mark, the threads to the five phones */
    const WAP = [640, 410], EDGE = [432, 520];
    const trunkP = [EDGE, [520, 520], [560, WAP[1]], WAP];
    const trunkU = s('path', { d: bezD(...trunkP), fill: 'none', stroke: '#bfe8cf', 'stroke-width': 11, 'stroke-linecap': 'round', pathLength: 1 }, sv);
    const trunkO = s('path', { d: bezD(...trunkP), fill: 'none', stroke: '#1fa855', 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1 }, sv);
    const branch = ORDER.map((id, i) => {
      const m = MINI[i], end = [m.x, m.y - MH / 2 - 48];
      const p = [WAP, [WAP[0] + 150, WAP[1] - 30], [end[0] - 60 - i * 24, 236 - i * 6], end];
      const d = bezD(...p);
      return { p, under: s('path', { d, fill: 'none', stroke: COL[id].p, 'stroke-width': 11, 'stroke-linecap': 'round', pathLength: 1 }, sv), over: s('path', { d, fill: 'none', stroke: COL[id].s, 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1 }, sv),
        halo: s('circle', { r: 22, fill: COL[id].s, opacity: 0.28 }, sv), dot: s('circle', { r: 11, fill: COL[id].s, stroke: '#fff', 'stroke-width': 4 }, sv), trail: s('path', { fill: 'none', stroke: COL[id].s, 'stroke-width': 7, 'stroke-linecap': 'round' }, sv) };
    });
    const sparks = ['ramesh', 'manoj'].map((id) => ({ halo: s('circle', { r: 20, fill: COL[id].s, opacity: 0.3 }, sv), dot: s('circle', { r: 9, fill: COL[id].s, stroke: '#fff', 'stroke-width': 3 }, sv) }));

    /* cards */
    const slot = h('div', 'slot a', root); slot.style.cssText += 'width:' + CARD_W + 'px;margin-left:' + -CARD_W / 2 + 'px;transform-origin:50% 50%;';
    const glow = h('div', 'a', root); glow.style.cssText += 'width:' + CARD_W + 'px;margin-left:' + -CARD_W / 2 + 'px;border-radius:34px;background:#FFD1C2;transform-origin:50% 50%;';
    const cards = ORDER.map((id) => makeCard(root, id));
    cards[4].el.style.zIndex = '2';   // Lakshmi's card flies in over the "Unisay noticed" card, never under it
    // every card is as tall as the one with the longest note, so the row stays level
    const natH = Math.max(...cards.map((c) => c.nat.offsetHeight));
    cards.forEach((c) => { c.nat.style.minHeight = natH + 'px'; });
    const cardH = cards.map((c) => c.el.offsetHeight);
    // "Friday to Sunday" is said once and belongs to two notes: a copy of its highlight flies from the sentence into each card
    const hlCopies = [0, 1].map((i) => {
      const c = cards[i], m = c.el.querySelector('mark'), cr = c.el.getBoundingClientRect(), r = m.getClientRects()[0], k = cr.width / CARD_W;
      const el = h('div', 'hl a o0', root); el.style.mixBlendMode = 'multiply';
      return { el, mark: m, x: (r.left - cr.left) / k, y: (r.top - cr.top) / k, w: r.width / k, h: r.height / k };
    });
    slot.style.height = cardH[0] + 'px'; glow.style.height = cardH[4] + 'px';

    /* "Unisay noticed", enlarged: the words are the app's own */
    const nt = D.review.notice.split('\n').filter(Boolean);            // [title, initial, sentence, button, no]
    const noticed = h('div', 'noticed a', root);
    h('div', 't', noticed, iconHTML('spark', 34) + '<span>' + nt[0] + '</span>');
    const nin = h('div', 'in', noticed);
    const say = h('div', 'say', nin); avatar(say, 'lakshmi', 76, { rel: true }); h('div', null, say, nt[2].replace('. ', '.<br>'));
    const btns = h('div', 'btns', nin);
    const addB = h('div', 'btn ink', btns); addB.style.cssText += 'position:relative;flex:1;';
    const addT = h('span', null, addB, nt[3]);
    const addOk = h('div', 'a', addB, iconHTML('check', 44, { color: '#fff', sw: 2.6 })); addOk.style.cssText += 'left:50%;top:50%;margin:-22px 0 0 -22px;';
    const addRing = h('div', 'a', addB); addRing.style.cssText += 'inset:-9px;border-radius:50px;border:4px solid #5a60d8;';
    h('div', 'btn ghost', btns, nt[4]);
    const nTap = h('div', 'tap a light', root);
    const NX = Math.round((S6X(0) - CARD_W / 2 + S6X(4) + CARD_W / 2) / 2), NY = S6Y + Math.round(cardH[0] * S6K) + 24;
    noticed.style.marginLeft = '-430px';
    const NH = noticed.offsetHeight, ABW = addB.offsetWidth;

    /* the receipt */
    const imp = D.reviewAfter.impact.split('\n');                       // 1, sentence, 5, people, 5, languages, ₹204, off the bills
    const rc = [0, 2, 4, 6].map((k, i) => { const e = h('div', 'rc a' + (i === 3 ? ' money' : ''), root, '<b>' + imp[k] + '</b><span>' + imp[k + 1] + '</span>'); return { e, b: e.firstChild, w: 0, to: imp[k] }; });
    rc.forEach((r) => { r.w = r.e.offsetWidth; });
    // the amount counts up inside a slot as wide as the final number, so the pill never changes size
    rc[3].b.style.cssText += 'display:inline-block;text-align:right;width:' + (rc[3].b.getBoundingClientRect().width / (rc[3].e.getBoundingClientRect().width / rc[3].w)) + 'px;';
    const rcTot = rc.reduce((a, r) => a + r.w, 0) + 3 * 20; let rx = NX - rcTot / 2; rc.forEach((r) => { r.x = rx; rx += r.w + 20; });
    const RCY = S6Y + Math.round(Math.max(...cardH) * S6K) + 26;
    const money = Number(imp[6].replace(/[^\d]/g, ''));

    /* sending */
    const waMark = h('div', 'a', root); waMark.style.cssText += 'width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 1px 2px rgba(20,20,18,.06),0 10px 26px rgba(20,20,18,.12);';
    icon('wa', 62, waMark, { color: '#1fa855' });
    const count = h('div', 'a h3', root); count.style.cssText += 'width:300px;margin-left:-150px;text-align:center;transform-origin:50% 50%;';
    const cap1 = words(root, 'One tap per helper.', 'h2'), cap2 = words(root, 'You press send.', 'h2 acc');
    const minis = ORDER.map((id, i) => {
      const n = NOTE[id];
      const el = h('div', 'mini a', root);
      const scr = h('div', 'scr', el);
      h('div', 'ear', scr);
      const note = h('div', 'note', scr);
      const txt = h('div', 'txt ' + n.lang, note); txt.textContent = n.native;
      const go = h('div', 'go', note, iconHTML('play', 17, { color: '#fff' }) + '<span>Tap to listen</span>');
      const av = avatar(root, id, 72, { badge: false });
      const ring = h('div', 'a', root); ring.style.cssText += 'width:' + MW + 'px;height:' + MH + 'px;margin:' + -MH / 2 + 'px 0 0 ' + -MW / 2 + 'px;border-radius:30px;border:4px solid ' + COL[id].s + ';transform-origin:50% 50%;';
      return { el, av, ring, note, goY: 5 + 28 + go.offsetTop + 19 - MH / 2 };
    });
    const mTap = h('div', 'tap a light', root);
    const LISTEN = 54.5;                                    // Sunita taps the link: her phone grows into scene 8

    [[30.6, 'land', 'card: Ramesh'], [32.7, 'land', 'card: Manoj'], [34.8, 'land', 'card: Sunita'], [36.9, 'land', 'card: Raju'], [40.2, 'swell', 'Unisay noticed rises'], [45.2, 'land', 'card: Lakshmi'],
      [46.7, 'tick', 'the receipt prints'], [48.2, 'land', '₹204 off the bills'], [LISTEN, 'tap', 'Sunita taps to listen'], ...WAT.map((x, i) => [x + 0.38, 'land', 'note ' + (i + 1) + ' of 5 arrives'])].forEach((x) => F.hit(...x));
    SENT.words.forEach((w, i) => { if (i % 2 === 0) F.hit(w.t0, 'tick', 'word: ' + w.text); });

    return (t) => {
      /* ---- the sentence ---- */
      // big -> bubble: the whole sentence shrinks as one block, then re-sets itself line by line inside the bubble
      // (each word changes layout only while it is invisible, so words never cross each other)
      const shrink = E.inOutCubic(prog(t, 28.2, 28.72));
      const ink = tw(t, 29.0, 29.5, E.inOutCubic), gone = tw(t, 39.6, 40.05, E.inCubic);
      const ghost = tw(t, 20.4, 20.9);
      if (gone >= 1) { for (const e of sw) O(e, 0); O(bubble, 0); }
      else {
        for (let i = 0; i < sw.length; i++) {
          const w = SENT.words[i], said = tw(t, w.t0, w.t0 + 0.42), b = inB(i);
          const q0 = 28.5 + Math.round(mBub[i].y / BUB.lh) * 0.06, q = prog(t, q0, q0 + 0.44);
          let fade;
          if (q < 0.5) {
            fade = 1 - E.inOutCubic(q * 2);
            P(sw[i], lerp(BIG.x + mBig[i].x, SHR.x + mBig[i].x * SHR.k, shrink), lerp(bigY + mBig[i].y + (1 - said) * 14, SHR.y + mBig[i].y * SHR.k, shrink), lerp(1, SHR.k, shrink));
          } else {
            fade = E.outCubic(q * 2 - 1);
            P(sw[i], b[0], b[1] + (BUB.lh - BIG.lh * (BUB.fs / BIG.fs)) / 2 + (1 - fade) * 10 - gone * 14, BUB.fs / BIG.fs);
          }
          O(sw[i], ghost * lerp(0.26, 1, said) * (1 - gone) * fade);
          C(sw[i], 'color', w.tamil ? (ink > 0 ? mix('5a60d8', '1b1b1a', ink) : '#5a60d8') : '#1b1b1a');
        }
        const bp = tw(t, 28.45, 29.0);
        P(bubble, BUB.x, BUB.y - gone * 14, lerp(0.97, 1, bp)); O(bubble, bp * (1 - gone));
      }
      const pin = spring(t - 21.2, 2.2, 0.7), pout = tw(t, 28.1, 28.4, E.inCubic);
      P(pill, BIG.x, bigY + mBig.h + 40 + (1 - pin) * 20 + pout * 14); O(pill, clamp(pin * 2.5) * (1 - pout));

      /* ---- the split ---- */
      const hp = tw(t, 29.3, 29.7);
      P(hl, dateSeg.x - 7, dateSeg.y + 3 - gone * 14, hp, 0, 1); C(hl, 'width', (dateSeg.w + 14) + 'px'); C(hl, 'height', '40px'); O(hl, (hp > 0 ? 1 : 0) * (1 - gone));
      uls.forEach((list, k) => list.forEach((u) => {
        const p = tw(t, 29.4 + k * 0.25, 29.9 + k * 0.25);
        P(u.e, u.g.x, u.g.y + BUB.lh - 5 - gone * 14, p, 0, 1); O(u.e, (p > 0 ? 1 : 0) * (1 - gone));
      }));

      /* ---- the cards ---- */
      const reflow = spring(t - 39.6, 1.6, 0.82), fold = (i) => E.inCubic(prog(t, 50.62 + i * 0.04, 51.02 + i * 0.04));
      const eph = window.EPH.pos(t);
      const cardAt = [];
      cards.forEach((c, i) => {
        let x, y, k, rot = 0, op;
        if (i < 4) {
          const L = LANDS[i], p = spring(t - (L - 0.26), 2.1, 0.7);
          if (t < L - 0.27) { O(c.el, 0); cardAt.push(null); return; }
          const next = i < 3 ? tw(t, LANDS[i + 1] - 0.34, LANDS[i + 1] + 0.2, E.inOutCubic) : 0;
          const a = anchor[i];
          x = lerp(a[0], S5X(i), p); y = lerp(a[1] + 6, S5Y, p); k = lerp(0.12, lerp(S5N, S5K, next), clamp(p)) * (p > 1 ? 1 + (p - 1) * 0.5 : 1); rot = 4 * (1 - clamp(p)); op = clamp(p * 4);
          if (t > 39.6) { x = lerp(S5X(i), S6X(i), reflow); y = lerp(S5Y, S6Y, reflow); k = lerp(i === 3 ? S5N : S5K, S6K, clamp(reflow)); rot = 0; }
        } else {
          // Lakshmi's card, the one Unisay thought of: it lands large, is held, then takes its place in the row
          const p = spring(t - 44.86, 2.0, 0.66), set = tw(t, 46.2, 46.8, E.inOutCubic);
          if (t < 44.85) { O(c.el, 0); cardAt.push(null); return; }
          x = lerp(NX - 330, lerp(L5X, S6X(4), set), p); y = lerp(NY + 40, S6Y, p) - Math.sin(Math.PI * clamp(p)) * 70; k = lerp(0.2, lerp(L5K, S6K, set), clamp(p)) * (p > 1 ? 1 + (p - 1) * 0.5 : 1); rot = -5 * (1 - clamp(p)); op = clamp(p * 4);
        }
        const f = fold(i);
        if (f > 0) { x = lerp(x, eph[0], f); y = lerp(y, eph[1] - 60, f); k = lerp(k, 0.1, f); op = 1 - f * f; }
        P(c.el, x, y, k, rot); O(c.el, op); cardAt.push([x, y, k]);
        // the play button pulses once and the short waveform draws as the card lands
        const L = i < 4 ? LANDS[i] : 45.2, pu = prog(t, L + 0.05, L + 0.6);
        C(c.pl, 'transform', 'scale(' + n3(1 + 0.22 * Math.sin(Math.PI * pu)) + ')');
        const drawn = tw(t, L + 0.05, L + 0.75, E.outCubic) * c.br.list.length;
        c.br.list.forEach((b, j) => A(b, 'opacity', n2(clamp(drawn - j))));
      });
      hlCopies.forEach((c, i) => {
        const L = LANDS[i], at = cardAt[i], p = tw(t, L - 0.16, L + 0.42, E.inOutCubic), st = Math.sin(Math.PI * p);
        C(c.mark, 'background', 'rgba(251, 233, 166, ' + n2(tw(t, L + 0.3, L + 0.5)) + ')');
        if (p <= 0 || !at || t > L + 0.56) { O(c.el, 0); return; }
        P(c.el, lerp(dateSeg.x - 7, at[0] + (c.x - CARD_W / 2) * at[2], p), lerp(dateSeg.y + 3, at[1] + c.y * at[2], p) - st * 16);
        C(c.el, 'width', n2(lerp(dateSeg.w + 14, c.w * at[2], p)) + 'px'); C(c.el, 'height', n2(lerp(40, c.h * at[2], p)) + 'px'); O(c.el, 0.95 * (1 - tw(t, L + 0.36, L + 0.56)));
      });
      cth.forEach((p, i) => {
        const c = cardAt[i];
        if (!c || t > 40.1) { O(p, 0); return; }
        const a = anchor[i];
        A(p, 'd', bezD(a, [a[0], a[1] + 50], [c[0], c[1] - 70], [c[0], c[1] - 2])); DRAW(p, 1); O(p, 0.8 * (1 - gone) * clamp((t - (LANDS[i] - 0.27)) * 5));
      });

      /* ---- the empty slot, the noticed card, Lakshmi's card ---- */
      const sl = tw(t, 39.9, 40.4), slOut = tw(t, 44.95, 45.25);
      P(slot, S6X(4), S6Y, lerp(0.92, 1, sl)); O(slot, sl * (1 - slOut) * (0.72 + 0.28 * Math.sin((t - 39.9) * 3.2)));
      const gl = prog(t, 45.12, 45.85), c5 = cardAt[4];
      if (c5) P(glow, c5[0], c5[1], c5[2] * (1 + 0.16 * E.outCubic(gl))); O(glow, !c5 || gl <= 0 || gl >= 1 ? 0 : 0.85 * (1 - gl));
      const rise = spring(t - 40.2, 1.9, 0.72), away = tw(t, 45.4, 45.8, E.inCubic);
      if (t < 40.2 || away >= 1) { O(noticed, 0); O(nTap, 0); }
      else {
        const pr = press(t, 44.8, 0.96), push = 1 + 0.006 * Math.sin((t - 40.2) * 2.2);
        P(noticed, NX, NY + (1 - rise) * 80 + away * 30, push * lerp(1, 0.94, away), 0, push * (1 - away * 0.5)); O(noticed, clamp(rise * 3) * (1 - away));
        const done = tw(t, 44.8, 45.05);
        C(addB, 'background', done > 0 ? mix('1b1b1a', '1fa855', done) : '#1b1b1a'); C(addB, 'transform', 'scale(' + n3(pr) + ')');
        O(addT, 1 - done); O(addOk, done); C(addOk, 'transform', 'scale(' + n3(lerp(0.4, 1, spring(t - 44.82, 3, 0.55))) + ')');
        const br = tw(t, 43.6, 44.0) * (1 - tw(t, 44.8, 44.95));
        O(addRing, br * (0.55 + 0.45 * Math.sin((t - 43.6) * 9)));
        const bx = NX - 430 + 28 + 26 + ABW / 2, by = NY + NH - 28 - 26 - 38;
        tapAt(nTap, t, 44.8, bx, by, 1.1);
      }

      /* ---- the receipt ---- */
      const rcOut = tw(t, 50.7, 51.0, E.inCubic);
      rc.forEach((r, i) => {
        // "1 sentence", "5 people" and "5 languages" are facts: they are shown as they are. Only the money counts up.
        const r0 = i < 3 ? 46.7 + i * 0.16 : 47.4, p = spring(t - r0, 2.4, 0.72);
        if (t < r0 || rcOut >= 1) { O(r.e, 0); return; }
        let k = 1;
        if (i === 3) { TXT(r.b, '₹' + Math.round(money * tw(t, 47.45, 48.2, E.outCubic))); k = 1 + 0.07 * Math.sin(Math.PI * prog(t, 48.15, 48.6)); }
        P(r.e, r.x, RCY + rcOut * 18, lerp(0.7, 1, p) * k); O(r.e, clamp(p * 3) * (1 - rcOut));
      });
      sparks.forEach((sp, i) => {
        const p = prog(t, 47.3 + i * 0.07, 47.8 + i * 0.07);
        if (p <= 0 || p >= 1) { O(sp.dot, 0); O(sp.halo, 0); return; }
        const u = E.inOutCubic(p), to = [rc[3].x + 70, RCY + 42], from = [S6X(i), S6Y + cardH[i] * S6K];
        const q = bez(from, [from[0], from[1] + 90], [to[0] - 160, to[1] - 90], to, u);
        A(sp.dot, 'cx', n2(q[0])); A(sp.dot, 'cy', n2(q[1])); A(sp.halo, 'cx', n2(q[0])); A(sp.halo, 'cy', n2(q[1])); O(sp.dot, 1); O(sp.halo, 0.3);
      });

      /* ---- sending ---- */
      if (t < 50.7) { O(waMark, 0); O(count, 0); O(trunkU, 0); O(trunkO, 0); branch.forEach((b) => { O(b.under, 0); O(b.over, 0); O(b.dot, 0); O(b.halo, 0); O(b.trail, 0); }); minis.forEach((m) => { O(m.el, 0); O(m.av, 0); O(m.ring, 0); }); O(cap1.el, 0); O(cap2.el, 0); O(mTap, 0); return; }
      const leave = tw(t, 54.9, 55.6, E.inCubic);
      const wp = spring(t - 50.95, 2.6, 0.6);
      let pulse = 0; for (const x of WAT) pulse += Math.sin(Math.PI * prog(t, x + 0.1, x + 0.42)) * 0.14;
      P(waMark, WAP[0], WAP[1], wp * (1 + pulse)); O(waMark, clamp(wp * 3) * (1 - leave));
      const td = tw(t, 51.0, 51.35, E.outCubic);
      DRAW(trunkU, td); DRAW(trunkO, td); if (td > 0.001) { O(trunkU, 1 - leave); O(trunkO, 1 - leave); }
      let n = 0; for (const x of WAT) if (t >= x) n++;
      // the count fades in once, then gives a small, smooth bump on every tap (it never jumps in size)
      if (n === 0) O(count, 0); else { TXT(count, n + ' of 5'); P(count, WAP[0], WAP[1] + 74, 1 + 0.13 * Math.sin(Math.PI * prog(t, WAT[n - 1], WAT[n - 1] + 0.36))); O(count, tw(t, WAT[0], WAT[0] + 0.22) * (1 - leave)); }
      branch.forEach((b, i) => {
        const dr = tw(t, 51.05 + i * 0.05, 51.45 + i * 0.05, E.outCubic), away = i === 2 ? leave : tw(t, 55.0, 55.5, E.inCubic);
        DRAW(b.under, dr); DRAW(b.over, dr); if (dr > 0.001) { O(b.under, 1 - away); O(b.over, 1 - away); }
        // the note travels: along the trunk, through the mark, along the branch
        const p = prog(t, WAT[i] + 0.03, WAT[i] + 0.38);
        if (p <= 0 || p >= 1) { O(b.dot, 0); O(b.halo, 0); O(b.trail, 0); return; }
        const at = (u) => (u < 0.3 ? bez(...trunkP, u / 0.3) : bez(...b.p, (u - 0.3) / 0.7));
        const u = E.inOutCubic(p), q = at(u), pts = [];
        for (let j = 0; j <= 8; j++) pts.push(at(Math.max(0, u - 0.14 * (1 - j / 8))));
        A(b.trail, 'd', 'M' + pts.map((z) => n2(z[0]) + ',' + n2(z[1])).join(' L')); O(b.trail, 0.55);
        A(b.dot, 'cx', n2(q[0])); A(b.dot, 'cy', n2(q[1])); A(b.halo, 'cx', n2(q[0])); A(b.halo, 'cy', n2(q[1])); O(b.dot, 1); O(b.halo, 0.28);
      });
      minis.forEach((m, i) => {
        const inn = spring(t - (50.9 + i * 0.07), 1.9, 0.74), lit = WAT[i] + 0.38;
        const buzz = t > lit && t < lit + 0.36 ? Math.sin((t - lit) * 70) * 3 * (1 - (t - lit) / 0.36) : 0;
        const away = i === 2 ? tw(t, 54.6, 55.0) : 0, drop = i === 2 ? 0 : tw(t, 55.0 + Math.abs(i - 2) * 0.08, 55.75 + Math.abs(i - 2) * 0.08, E.inCubic);
        const x = MINI[i].x + (1 - inn) * 620 + buzz, y = MINI[i].y + 4 * Math.sin(t * 1.2 + i * 1.3) + drop * 820;
        P(m.el, x, y); O(m.el, clamp(inn * 3) * (1 - away));
        P(m.av, x, y - MH / 2 - 4, lerp(0.6, 1, clamp(inn))); O(m.av, clamp(inn * 3) * (1 - away));
        const here = tw(t, lit, lit + 0.4);
        O(m.note, tw(t, lit, lit + 0.25)); P(m.note, 0, (1 - here) * 14);
        const rp = prog(t, lit, lit + 0.6);
        if (rp <= 0 || rp >= 1) O(m.ring, 0); else { P(m.ring, x, y, 1 + 0.1 * E.outCubic(rp)); O(m.ring, 0.8 * (1 - rp)); }
        if (i === 2) tapAt(mTap, t, LISTEN, x, y + m.goY, 0.7);
      });
      // the caption is gone before her phone grows over this corner
      const co = tw(t, 55.0, 55.3, E.inCubic);
      P(cap1.el, 480, 818 - co * 20); wordsIn(cap1, t, 51.55, { gap: 0.08 }); O(cap1.el, (t > 51.5 ? 1 : 0) * (1 - co));
      P(cap2.el, 480, 894 - co * 20); wordsIn(cap2, t, 51.95, { gap: 0.08 }); O(cap2.el, (t > 51.9 ? 1 : 0) * (1 - co));
    };
  });
})();
