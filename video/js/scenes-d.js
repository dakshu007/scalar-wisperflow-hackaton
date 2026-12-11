// Scenes 13 to 15: why it is different, proof, and the end card.
(function () {
  const { h, s, P, O, A, C, TXT, DRAW, clamp, lerp, prog, E, spring, tw, mix, rng, words, wordsIn, bez, bezD, smooth, JIT, n2, n3 } = window.U;
  const { icon, iconHTML, orb, avatar, wordmark, PEOPLE, IC } = window.PARTS;
  const F = window.FILM, D = window.FILM_DATA, COL = window.COL, ORDER = window.ORDER;
  const CORAL = '#e5775c', LILAC_INK = '#7b3fb0';

  // Where the loop of scene 13 ends: the dots of scene 14 start here.
  const LOOP_END = [1248, 650];
  // Where the orb of the end card sits: the dots gather here.
  const END_ORB = [286, 452];

  /* ---------------- Scene 13: why it is different ---------------- */
  F.add('different', 91.7, 103.8, (root) => {
    const grey = h('div', 'a', root); grey.style.cssText += 'left:-120px;top:-120px;height:1320px;background:#e9e9e5;';
    const sv = s('svg', { class: 'full' }, root);
    const div = s('path', { fill: 'none', stroke: '#1b1b1a', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.22 }, sv);

    /* the left side: the two lines and a still, grey ledger */
    const blk = h('div', 'a o0', root);
    const mkLine = (txt, y) => { const w = words(blk, txt, 'h2'); w.el.style.cssText += 'font-size:58px;line-height:70px;top:' + y + 'px;'; return w; };
    const l1 = [mkLine('Household tracker apps keep', 0), mkLine('the employer’s books.', 70)];
    const l2 = [mkLine('None we found lets the', 180), mkLine('helper hear or reply', 250), mkLine('in her own language.', 320)];
    const GX = 0, GY = 436, CW = 76, CHh = 58, COLS = 7, ROWS = 4;
    const gsv = s('svg', { width: 700, height: 260, style: 'position:absolute;left:0;top:' + GY + 'px' }, blk);
    const glines = [];
    for (let r = 0; r <= ROWS; r++) glines.push(s('path', { d: `M2 ${2 + r * CHh + JIT[r] * 1.2} L${2 + COLS * CW} ${2 + r * CHh + JIT[r + 5] * 1.2}`, fill: 'none', stroke: '#8f8e88', 'stroke-width': 3, 'stroke-linecap': 'round', pathLength: 1 }, gsv));
    for (let c = 0; c <= COLS; c++) glines.push(s('path', { d: `M${2 + c * CW + JIT[c + 11] * 1.2} 2 L${2 + c * CW + JIT[c + 17] * 1.2} ${2 + ROWS * CHh}`, fill: 'none', stroke: '#8f8e88', 'stroke-width': 3, 'stroke-linecap': 'round', pathLength: 1 }, gsv));
    const ticks = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const x = 2 + c * CW + CW / 2, y = 2 + r * CHh + CHh / 2; ticks.push({ r, c, el: s('path', { d: `M${x - 13} ${y + 1} l9 9 l17 -19`, fill: 'none', stroke: '#8f8e88', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1 }, gsv) }); }
    const gi = ['calendar', 'rupee'].map((n, i) => { const e = h('div', 'a', blk); e.style.cssText += 'left:' + (COLS * CW + 44) + 'px;top:' + (GY + 14 + i * 110) + 'px;width:84px;height:84px;border-radius:24px;background:#f4f3ef;color:#6a6964;display:grid;place-items:center;'; const ic = icon(n, 48, e, { sw: 2 }); return { e, ic }; });

    /* the right side: You and Sunita, first with nothing between them, then the loop */
    const dash = s('path', { fill: 'none', stroke: '#b5b4ae', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '2 16' }, sv);
    const thread = s('path', { fill: 'none', stroke: '#5a60d8', 'stroke-width': 3.4, 'stroke-linecap': 'round', pathLength: 1 }, sv);
    const tdot = s('circle', { r: 8, fill: '#5a60d8', stroke: '#fff', 'stroke-width': 3 }, sv);
    const topA = s('path', { fill: 'none', stroke: '#1b1b1a', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    const botA = s('path', { fill: 'none', stroke: CORAL, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    const halo = s('circle', { r: 24, fill: '#5a60d8', opacity: 0.25 }, sv), dot = s('circle', { r: 11, fill: '#fff', stroke: '#5a60d8', 'stroke-width': 5 }, sv);
    const you = h('div', 'a', root); you.style.cssText += 'width:116px;height:116px;margin:-58px 0 0 -58px;border-radius:50%;background:#1b1b1a;color:#fff;display:grid;place-items:center;font-size:32px;font-weight:500;'; you.textContent = 'You';
    const su = avatar(root, 'sunita', 116);
    const suN = h('div', 'a lbl', root, 'Sunita');
    // a message that sets out from "You" and never arrives
    const lost = s('circle', { r: 9, fill: '#8f8e88' }, sv);
    const badge = (name, col, bg) => { const e = h('div', 'a', root); e.style.cssText += 'width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;display:grid;place-items:center;box-shadow:0 6px 18px rgba(20,20,18,.1);'; e.ic = icon(name, 42, e, { sw: 2 }); e.col = col; e.bg = bg; return e; };
    const bEar = badge('ear', LILAC_INK, 'f0d7ff'), bMic = badge('mic', '#b4472b', 'fbe6dd');
    const theOrb = orb(root, 150);
    const l3 = [words(root, 'Unisay is the conversation.', 'h1 acc'), words(root, 'The books follow.', 'h1 acc')];
    l3.forEach((w) => { w.el.style.fontSize = '84px'; });

    [[91.8, 'land', 'the frame splits in two'], [92.1, 'land', 'Household tracker apps keep the employer’s books.'], [94.0, 'land', 'None we found lets the helper hear or reply in her own language.'],
      [99.6, 'swell', 'the loop comes alive'], [100.0, 'land', 'Unisay is the conversation. The books follow.'], [101.4, 'tick', 'a row fills'], [101.9, 'tick', 'a row fills'], [102.4, 'tick', 'a row fills'], [102.9, 'tick', 'a row fills']].forEach((x) => F.hit(...x));

    const arc = (cx, cy, rx, ry, a0, a1, upTo, t, amp) => {
      const pts = [], n = Math.max(2, Math.round(44 * upTo));
      for (let i = 0; i <= n; i++) {
        const u = (i / 44), a = lerp(a0, a1, u), env = Math.sin(Math.PI * clamp(u * 1.0));
        const wob = amp * env * Math.sin(i * 0.9 - t * 5) + JIT[i] * 1.6;
        pts.push([cx + (rx + wob) * Math.cos(a), cy + (ry + wob) * Math.sin(a)]);
      }
      return smooth(pts);
    };

    return (t) => {
      const out = tw(t, 103.15, 103.6, E.inCubic), out3 = tw(t, 103.4, 103.75, E.inCubic);
      const sl = tw(t, 99.6, 100.25, E.inOutCubic);                    // the grey half slides back
      const dx = lerp(960, 576, sl);
      const dp = tw(t, 91.8, 92.4, E.inOutCubic);
      A(div, 'd', 'M' + n2(dx) + ' ' + n2(lerp(214, 40, dp)) + ' L' + n2(dx) + ' ' + n2(lerp(214, 1040, dp))); O(div, (dp > 0 ? 0.22 : 0) * (1 - out));
      C(grey, 'width', n2(dx + 120) + 'px'); O(grey, tw(t, 91.9, 92.6) * (1 - out));

      /* left */
      // by now both lines have been read (7.5 s); they step back but stay readable
      const dim = lerp(1, 0.72, sl);
      P(blk, 96, lerp(196, 214, sl), lerp(1, 0.58, sl)); O(blk, 1 - out);
      l1.forEach((w, i) => { wordsIn(w, t, 92.1 + i * 0.32, { gap: 0.08 }); O(w.el, (t > 92.05 + i * 0.32 ? 1 : 0) * dim); });
      l2.forEach((w, i) => { wordsIn(w, t, 94.0 + i * 0.36, { gap: 0.08 }); O(w.el, (t > 93.95 + i * 0.36 ? 1 : 0) * dim); });
      glines.forEach((g, i) => { const p = tw(t, 92.0 + i * 0.05, 92.7 + i * 0.05, E.outCubic); DRAW(g, p); if (p > 0.001) O(g, 1); });
      ticks.forEach((k, i) => {
        const p = tw(t, 92.9 + i * 0.2, 93.25 + i * 0.2, E.outCubic);
        const fill = tw(t, 101.4 + k.r * 0.5 + k.c * 0.04, 101.75 + k.r * 0.5 + k.c * 0.04, E.outCubic);   // filled from the conversation
        const show = Math.max(p, fill);
        DRAW(k.el, show); if (show > 0.001) O(k.el, 1);
        A(k.el, 'stroke', fill > 0 ? mix('8f8e88', '5a60d8', fill) : '#8f8e88');
      });
      gi.forEach((g, i) => { const p = spring(t - (92.6 + i * 0.3), 2.4, 0.7); C(g.e, 'transform', 'scale(' + n3(p) + ')'); O(g.e, t < 92.6 + i * 0.3 ? 0 : clamp(p * 3)); });

      /* right: the two people */
      const alive = tw(t, 99.6, 100.3, E.inOutCubic), tight = tw(t, 103.0, 103.4, E.inOutCubic);
      const LX = lerp(1426, LOOP_END[0], sl), LY = lerp(500, LOOP_END[1], sl), rx = lerp(250, 385, sl) * (1 - 0.5 * tight), ry = lerp(0, 200, alive) * (1 - 0.5 * tight);
      const ni = spring(t - 92.7, 2.2, 0.7), si = spring(t - 93.0, 2.2, 0.7), dsh = tw(t, 93.3, 94.1, E.outCubic);
      P(you, LX - rx, LY, ni); O(you, (t < 92.7 ? 0 : clamp(ni * 3)) * lerp(0.6, 1, alive) * (1 - out));
      P(su, LX + rx, LY, si); O(su, (t < 93.0 ? 0 : clamp(si * 3)) * lerp(0.6, 1, alive) * (1 - out));
      P(suN, LX + rx + 74, LY - 19); O(suN, (t < 93.0 ? 0 : clamp(si * 3)) * lerp(0.6, 1, alive) * (1 - out));
      // every 1.6 s a grey dot leaves "You", and fades out long before it reaches her
      const lp = ((t - 94.3) / 1.6) % 1;
      if (t < 94.3 || alive > 0 || dsh < 1) O(lost, 0);
      else { A(lost, 'cx', n2(lerp(LX - rx + 76, LX + rx - 76, 0.62 * E.outCubic(lp)))); A(lost, 'cy', LY); O(lost, 0.9 * Math.sin(Math.PI * Math.pow(lp, 0.7))); }
      if (dsh <= 0 || alive >= 1) O(dash, 0); else { A(dash, 'd', 'M' + n2(LX - rx + 70) + ' ' + LY + ' L' + n2(lerp(LX - rx + 70, LX + rx - 70, dsh)) + ' ' + LY); A(dash, 'stroke-dashoffset', n2(-t * 6)); O(dash, 1 - alive); }
      // "hear" and "reply": greyed out at first, then they take their colours and their places on the loop
      [bEar, bMic].forEach((b, i) => {
        const bi = spring(t - (94.6 + i * 0.35), 2.6, 0.62);
        const a = i === 0 ? -1.0 : 1.0;
        const x = lerp(LX + 70, LX + rx * Math.cos(a), alive), y = lerp(LY + (i === 0 ? -78 : 78), LY + ry * Math.sin(a), alive);
        P(b, x, y, bi * (1 + 0.06 * alive * Math.sin(t * 3 + i * 2))); O(b, (t < 94.6 + i * 0.35 ? 0 : clamp(bi * 3)) * (1 - out));
        C(b, 'background', mix('deddd8', b.bg, alive)); C(b, 'color', alive > 0 ? mix('8f8e88', b.col.slice(1), alive) : '#8f8e88');
      });

      /* right: the loop */
      const oi = spring(t - 99.62, 2.2, 0.64);
      P(theOrb.el, LX, LY, oi * (1 + 0.03 * Math.sin(t * 2.2)) * (1 - 0.4 * tight)); theOrb.set(t, 4 + 3 * Math.sin(t * 2.4)); O(theOrb.el, (t < 99.62 ? 0 : 1) * (1 - tw(t, 103.3, 103.5)));
      const d1 = tw(t, 99.7, 100.4, E.inOutCubic), d2 = tw(t, 100.1, 100.8, E.inOutCubic);
      if (d1 <= 0.02) O(topA, 0); else { A(topA, 'd', arc(LX, LY, rx, ry, Math.PI, Math.PI * 2, d1, t, 7)); O(topA, 1 - out); }
      if (d2 <= 0.02) O(botA, 0); else { A(botA, 'd', arc(LX, LY, rx, ry, 0, Math.PI, d2, t + 1, 7)); O(botA, 1 - out); }
      const ang = Math.PI + ((t - 99.7) / 2.4) * Math.PI * 2;
      if (t < 99.75 || out >= 1) { O(dot, 0); O(halo, 0); }
      else { const x = LX + rx * Math.cos(ang), y = LY + ry * Math.sin(ang); A(dot, 'cx', n2(x)); A(dot, 'cy', n2(y)); A(halo, 'cx', n2(x)); A(halo, 'cy', n2(y)); O(dot, tw(t, 99.75, 100.0) * (1 - out)); O(halo, 0.25 * (1 - out)); A(dot, 'stroke', Math.sin(ang) > 0 ? CORAL : '#5a60d8'); A(halo, 'fill', Math.sin(ang) > 0 ? CORAL : '#5a60d8'); }
      // the line that matters most stays on a little longer than the rest of the scene
      const o3 = (1 - out3);
      P(l3[0].el, 664, 150 - out3 * 20); wordsIn(l3[0], t, 100.0, { gap: 0.09 }); O(l3[0].el, (t > 99.95 ? 1 : 0) * o3);
      P(l3[1].el, 664, 244 - out3 * 20); wordsIn(l3[1], t, 100.35, { gap: 0.09 }); O(l3[1].el, (t > 100.3 ? 1 : 0) * o3);

      /* the books follow: a thread from the loop into the grey ledger */
      const tp = tw(t, 101.0, 101.7, E.inOutCubic);
      const gEnd = [96 + (COLS * CW + 10) * 0.58, 214 + (GY + ROWS * CHh / 2) * 0.58];
      const tb = [[LX - rx * 0.86, LY + ry * 0.5], [LX - rx - 60, LY + ry + 30], [gEnd[0] + 220, gEnd[1] + 200], gEnd];
      if (tp <= 0.002) { O(thread, 0); O(tdot, 0); }
      else {
        A(thread, 'd', bezD(...tb)); DRAW(thread, tp); O(thread, 0.9 * (1 - out));
        const ph = ((t - 101.4) / 0.5) % 1;
        if (t > 101.4 && t < 103.2) { const q = bez(...tb, E.inOutCubic(ph)); A(tdot, 'cx', n2(q[0])); A(tdot, 'cy', n2(q[1])); O(tdot, Math.sin(Math.PI * ph) * (1 - out)); } else O(tdot, 0);
      }
    };
  });

  /* ---------------- Scene 14: proof ---------------- */
  F.add('proof', 103.2, 111.7, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const N = 358, CN = 30, RN = 12;
    const r = rng(358);
    const dots = [];
    for (let i = 0; i < N; i++) {
      const c = i % CN, rw = Math.floor(i / CN);
      const x = 110 + c * ((1810 - 110) / (CN - 1)), y = 128 + rw * ((952 - 128) / (RN - 1));
      dots.push({ x, y, d: (c / (CN - 1)) * 0.62 + (rw / (RN - 1)) * 0.38, j: r(), el: s('circle', { r: 7, fill: '#cfcec8' }, sv) });
    }
    const CHIPS = [
      { ic: 'check', html: '<span class="num">358</span> automated tests', t0: 104.1, row: 0 },
      { ic: 'bubble', html: 'Notes in 7 languages', t0: 105.05, row: 0 },
      { ic: 'cloudOff', html: 'Understands everyday sentences offline', t0: 106.0, row: 1 },
      { ic: 'home', html: 'No account. No backend.', t0: 106.95, row: 1 },
      { ic: 'code', html: 'Real app screens. Public code.', t0: 107.9, row: 2 },
    ];
    CHIPS.forEach((c) => {
      c.el = h('div', 'proof a', root);
      const b = h('div', null, c.el); b.style.cssText = 'width:68px;height:68px;border-radius:20px;background:#ecedfc;color:#5a60d8;display:grid;place-items:center;flex:none;';
      c.icon = icon(c.ic, 42, b, { sw: 2.1 });
      c.txt = h('span', null, c.el, c.html); c.num = c.el.querySelector('.num');
      c.w = c.el.offsetWidth;
      F.hit(c.t0, 'land', 'proof: ' + c.txt.textContent);
    });
    [0, 1, 2].forEach((row) => { const list = CHIPS.filter((c) => c.row === row), tot = list.reduce((a, c) => a + c.w, 0) + (list.length - 1) * 36; let x = 960 - tot / 2; list.forEach((c) => { c.x = x; c.y = 324 + row * 152; x += c.w + 36; }); });
    F.hit(103.4, 'swell', '358 dots, one for each test'); F.hit(110.9, 'swell', 'the dots gather into the orb');

    return (t) => {
      const gather = (d) => E.inOutCubic(prog(t, 110.8 + d.j * 0.18, 111.35 + d.j * 0.1));
      for (let i = 0; i < N; i++) {
        const d = dots[i];
        const born = E.outQuint(prog(t, 103.3 + d.d * 0.5, 104.2 + d.d * 0.5));
        const wave = tw(t, 103.6 + d.d * 1.3, 104.0 + d.d * 1.3, E.inOutCubic);
        const g = gather(d);
        if (born <= 0) { O(d.el, 0); continue; }
        const x = lerp(lerp(LOOP_END[0], d.x, born), END_ORB[0], g), y = lerp(lerp(LOOP_END[1], d.y, born), END_ORB[1], g);
        const sh = 0.5 + 0.5 * Math.sin(t * 1.6 - d.d * 9 + d.j * 2);
        const calm = tw(t, 104.6 + d.d, 105.4 + d.d);                 // after the wave the field steps back behind the chips
        A(d.el, 'cx', n2(x)); A(d.el, 'cy', n2(y + 3 * Math.sin(t * 1.1 + d.j * 6)));
        A(d.el, 'r', n2(lerp(7, 5.5, calm) * (1 + 0.5 * Math.sin(Math.PI * wave)) * (1 - 0.5 * g)));
        A(d.el, 'fill', wave <= 0 ? '#cfcec8' : mix('cfcec8', '5a60d8', wave));
        O(d.el, clamp(born * 3) * lerp(1, 0.2 + 0.16 * sh, calm) * lerp(1, 2.2, g) * (1 - tw(t, 111.35, 111.55)));
      }
      CHIPS.forEach((c) => {
        const p = spring(t - c.t0, 2.1, 0.68), out = tw(t, 110.6 + c.row * 0.05, 110.95 + c.row * 0.05, E.inCubic);
        if (t < c.t0 || out >= 1) { O(c.el, 0); return; }
        P(c.el, c.x, c.y + (1 - p) * 46 - out * 26, lerp(0.86, 1, clamp(p)) * (1 - out * 0.08)); O(c.el, clamp(p * 3) * (1 - out));
        c.icon.paths.forEach((pp, j) => { const d = tw(t, c.t0 + 0.12 + j * 0.14, c.t0 + 0.62 + j * 0.14, E.outCubic); DRAW(pp, d); if (d > 0.001) O(pp, 1); });
        if (c.num) TXT(c.num, String(Math.round(358 * tw(t, c.t0 + 0.05, c.t0 + 0.85, E.outCubic))));
      });
    };
  });

  /* ---------------- Scene 15: the end card ---------------- */
  // The orb, the wordmark and the tagline move a little with the camera; the QR code is on the still layer so it can be scanned.
  const END = F.duration;
  F.add('end', 111.2, END + 0.01, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const theOrb = orb(root, 260);
    const wm = wordmark(root, 200, '#5a60d8');
    const tag = words(root, 'Speak once. Run the home.', 'h2');
    const dots = ORDER.map((id) => s('circle', { r: 11, fill: COL[id].p, stroke: COL[id].s, 'stroke-width': 3 }, sv));
    F.hit(111.45, 'land', 'the QR code'); F.hit(111.6, 'swell', 'the wordmark is written'); F.hit(112.4, 'land', 'Speak once. Run the home.'); F.hit(END, 'swell', 'last frame (poster)');
    return (t) => {
      const oi = spring(t - 111.3, 2.0, 0.66);
      P(theOrb.el, END_ORB[0], END_ORB[1], oi * (1 + 0.025 * Math.sin(t * 2.1))); theOrb.set(t, 4.5 + 2.5 * Math.sin(t * 2.3)); O(theOrb.el, t < 111.3 ? 0 : 1);
      P(wm.el, 424, 330); wm.set(prog(t, 111.6, 112.4), tw(t, 112.35, 112.9, E.outCubic)); O(wm.el, t > 111.58 ? 1 : 0);
      P(tag.el, 166, 640); wordsIn(tag, t, 112.4, { gap: 0.1 }); O(tag.el, t > 112.35 ? 1 : 0);
      dots.forEach((d, i) => { const p = spring(t - (112.8 + i * 0.09), 2.6, 0.6); A(d, 'cx', 872 + i * 44); A(d, 'cy', n2(996 + 6 * Math.sin(t * 1.5 - i * 0.7))); A(d, 'r', n2(11 * clamp(p, 0, 1.3))); O(d, t < 112.8 + i * 0.09 ? 0 : 1); });
    };
  });

  // The QR code comes in with the orb and is whole within a second, so it can be scanned for more than five seconds.
  // It opens the web app itself: nothing to install, no account.
  F.add('qr', 111.4, END + 0.01, (root) => {
    const Q = D.qr, n = Q.size;
    const m = Math.floor(352 / n), size = m * n, CARD = 448, X = 1300, Y = 262;
    const off = Math.round((CARD - size) / 2);
    const card = h('div', 'qr a', root); card.style.cssText += 'width:' + CARD + 'px;height:' + CARD + 'px;';
    const sv = s('svg', { width: size, height: size, viewBox: '0 0 ' + size + ' ' + size, 'shape-rendering': 'crispEdges', style: 'position:absolute;left:' + off + 'px;top:' + off + 'px' }, card);
    const BANDS = 10, ds = Array.from({ length: BANDS }, () => '');
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Q.data[y * n + x]) { const b = Math.min(BANDS - 1, Math.floor(((x + y) / (2 * n - 1)) * BANDS)); ds[b] += 'M' + x * m + ' ' + y * m + 'h' + m + 'v' + m + 'h' + -m + 'z'; }
    const bands = ds.map((d) => s('path', { d, fill: '#1b1b1a' }, sv));
    const CW = 680, cx = X + CARD / 2 - CW / 2;
    const cap = words(root, 'Scan to try it', 'cap'); cap.el.style.cssText += 'width:' + CW + 'px;text-align:center;font-size:54px;';
    const cap2 = words(root, 'No install. No account.', 'cap mut'); cap2.el.style.cssText += 'width:' + CW + 'px;text-align:center;font-size:42px;';
    return (t) => {
      // after it has settled the card is pinned: a still code is easier to scan
      const p = t > 113.2 ? 1 : spring(t - 111.45, 2.0, 0.8);
      P(card, X + Math.round((1 - p) * 90 * 100) / 100, Y); O(card, clamp(p * 3));
      bands.forEach((b, i) => A(b, 'opacity', n2(tw(t, 111.6 + i * 0.045, 111.85 + i * 0.045, E.outCubic))));
      P(cap.el, cx, Y + CARD + 30); wordsIn(cap, t, 112.5, { gap: 0.09 }); O(cap.el, t > 112.45 ? 1 : 0);
      P(cap2.el, cx, Y + CARD + 104); wordsIn(cap2, t, 112.95, { gap: 0.09 }); O(cap2.el, t > 112.9 ? 1 : 0);
    };
  }, 'hud');
})();
