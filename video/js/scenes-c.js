// Scenes 8 to 12: heard in her language, answered in her voice, the books write themselves, ask your home, also inside.
(function () {
  const { h, s, P, O, A, C, TXT, DRAW, clamp, lerp, prog, E, spring, tw, mix, words, wordsIn, bez, bezD, voiceLine, n2, n3 } = window.U;
  const { icon, iconHTML, orb, avatar, phone, tapAt, press, bars, PEOPLE, OWN, NOTE } = window.PARTS;
  const F = window.FILM, D = window.FILM_DATA, COL = window.COL, ORDER = window.ORDER, EPH = window.EPH, MINI = window.MINI;
  const LILAC = '#d9b0f7', LILAC_INK = '#7b3fb0', CORAL = '#e5775c';

  /* ---------------- A soft colour wash behind scenes 8 and 9: lilac while she listens, coral while she speaks ---------------- */
  F.add('wash-warm', 55.6, 71.6, (root) => {
    const a = h('div', 'layer', root); a.style.background = 'radial-gradient(1300px 900px at 66% 52%, rgba(240,215,255,.62), rgba(240,215,255,0) 70%)';
    const b = h('div', 'layer', root); b.style.background = 'radial-gradient(1300px 900px at 80% 52%, rgba(251,220,208,.75), rgba(251,220,208,0) 70%)';
    return (t) => { O(a, tw(t, 56.0, 57.6, E.inOutCubic) * (1 - tw(t, 62.8, 64.0, E.inOutCubic))); O(b, tw(t, 62.9, 64.2, E.inOutCubic) * (1 - tw(t, 70.4, 71.4, E.inOutCubic))); };
  }, 'bg');

  /* ---------------- Sunita's phone: the page she opens from WhatsApp (real captures) ---------------- */
  const sphPos = (t) => {
    const g = E.inOutCubic(prog(t, 54.95, 56.0)), mv = tw(t, 62.8, 63.7, E.inOutCubic), out = tw(t, 70.4, 71.1, E.inCubic);
    return [lerp(MINI[2].x, 1440, g) + mv * 187 + out * 760, lerp(MINI[2].y, 560, g) + 2.5 * Math.sin(t * 1.6) * g, lerp(window.MINIS, 0.95, g) - mv * 0.09];
  };
  const sphPt = (t, x, y) => { const [cx, cy, k] = sphPos(t); return [cx + (x - 195) * k, cy + (y - 422) * k]; };
  const L = D.listen;
  const PLAY = [L.play.x + L.play.w / 2, L.play.y + L.play.h / 2], MIC = [L.mic.x + L.mic.w / 2, L.mic.y + L.mic.h / 2];
  const NOTE_W = NOTE.sunita.native.split(' ');
  const READ0 = 57.6, READ1 = 61.8;

  F.add('heard', 55.9, 73.5, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    /* scene 8 */
    const waves = [0, 1, 2].map((i) => s('path', { fill: 'none', stroke: i === 0 ? LILAC : '#e7c8fb', 'stroke-width': [9, 6, 4][i], 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv));
    const l1 = words(root, 'Nothing to read.', 'h1'), l2 = words(root, 'She just listens.', 'h1');
    const hlB = h('div', 'hl a o0', root); hlB.style.background = '#ecd0ff'; hlB.style.borderRadius = '14px';
    const big = h('div', 'a bn', root); big.style.cssText += 'width:1010px;font-size:50px;line-height:76px;font-weight:500;letter-spacing:0;';
    const bw = NOTE_W.map((w, i) => { const e = h('span', 'w', big); e.textContent = w; if (i < NOTE_W.length - 1) big.appendChild(document.createTextNode(' ')); return e; });
    const br = bw.map((e) => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth }));
    const bigH = big.offsetHeight;
    const BX = 96, BY = 492;
    const mean = words(root, 'Paid leave. No pay cut.', 'h2'); mean.el.style.color = LILAC_INK;
    const ear = h('div', 'a', root); ear.style.cssText += 'width:64px;height:64px;border-radius:50%;background:#f0d7ff;color:' + LILAC_INK + ';display:grid;place-items:center;'; icon('ear', 38, ear, { sw: 2 });

    /* scene 9 */
    const ribbon = s('path', { fill: 'none', stroke: CORAL, 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    const ribbon2 = s('path', { fill: 'none', stroke: '#f3b3a0', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    // her reply leaves her phone as a voice note (a film graphic of a WhatsApp voice message)
    const vn = h('div', 'a', root); vn.style.cssText += 'width:330px;height:84px;margin:-42px 0 0 -165px;border-radius:42px;background:#fbe6dd;display:flex;align-items:center;gap:16px;padding:0 26px 0 14px;transform-origin:50% 50%;box-shadow:0 1px 2px rgba(20,20,18,.05),0 12px 30px rgba(229,119,92,.2);';
    const vnP = h('div', null, vn); vnP.style.cssText = 'width:58px;height:58px;flex:none;border-radius:50%;background:' + CORAL + ';color:#fff;display:grid;place-items:center;'; icon('play', 28, vnP, { color: '#fff' });
    const vnB = bars(vn, 22, 200, 40, '#c95a3e', 5);
    const waMark = h('div', 'a', root); waMark.style.cssText += 'width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 1px 2px rgba(20,20,18,.06),0 10px 26px rgba(20,20,18,.12);';
    icon('wa', 58, waMark, { color: '#1fa855' });
    const tag = h('div', 'a', root, iconHTML('wa', 46, { color: '#1fa855' }) + '<span>Her WhatsApp reply, shared into Unisay.</span>');
    tag.style.cssText += 'display:flex;align-items:center;gap:18px;font-size:46px;line-height:56px;font-weight:500;letter-spacing:-0.012em;white-space:nowrap;color:#1b1b1a;';
    const shareTap = h('div', 'tap a', root);
    const who = h('div', 'a lbl', root); who.style.cssText += 'display:flex;align-items:center;gap:14px;';
    avatar(who, 'sunita', 52, { rel: true }); h('span', null, who, 'Sunita · in Bengali');
    const hlQ = h('div', 'hl a o0', root);
    const quote = words(root, '“' + D.reply.en + '”', 'h2'); quote.el.style.cssText += 'white-space:normal;width:900px;font-size:62px;line-height:78px;';
    const qi = quote.spans.findIndex((e) => e.textContent.indexOf('₹') >= 0), qr = { x: quote.spans[qi].offsetLeft, y: quote.spans[qi].offsetTop, w: quote.spans[qi].offsetWidth };
    const QX = 480, QY = 340, QH = quote.el.offsetHeight;
    const chipA = h('div', 'chip a', root, iconHTML('basket', 36, { color: '#fff' }) + '<span>' + D.reply.chips[0] + '</span>');
    const chipB = h('div', 'chip a', root, iconHTML('spark', 36, { color: '#fff' }) + '<span>' + D.reply.chips[1] + '</span>');
    const chipD = h('div', 'chip done a', root, iconHTML('check', 36, { color: '#1fa855', sw: 2.6 }) + '<span>' + D.reply.chips[1] + '</span>');
    const chipW = chipB.offsetWidth;
    const chipTap = h('div', 'tap a', root);

    [[57.4, 'tap', 'she presses play'], [57.6, 'swell', 'her note is read aloud in Bengali'], [59.5, 'land', 'Paid leave. No pay cut.'], [63.2, 'tap', 'she taps the mic'], [63.6, 'swell', 'her voice (coral)'],
      [64.85, 'land', 'her voice note goes through WhatsApp'], [65.15, 'tap', 'shared into Unisay'], [65.3, 'land', 'her words in English'], [67.9, 'tick', 'chip'], [68.35, 'tick', 'chip'], [71.8, 'tap', 'Approve ₹500 advance']].forEach((x) => F.hit(...x));

    return (t) => {
      const sp = sphPos(t), left = sp[0] - 207 * sp[2];
      /* ---- scene 8: the lilac wave, the two lines, the Bengali note read word by word ---- */
      const wOn = tw(t, 57.45, 58.7, E.inOutCubic), wOff = tw(t, 62.3, 62.8, E.inCubic);
      waves.forEach((p, i) => {
        if (wOn <= 0.002 || wOff >= 1) { O(p, 0); return; }
        A(p, 'd', voiceLine(left - 6, -60, 434 + i * 4, t + i * 0.7, (30 + 12 * Math.sin(t * 1.9 + i)) * (1 - i * 0.22), { upTo: wOn, k: 0.3 + i * 0.07, speed: 4.2 + i, flat: false }));
        O(p, (i === 0 ? 0.9 : 0.6) * (1 - wOff));
      });
      const o1 = tw(t, 61.2, 61.55, E.inCubic);
      P(l1.el, 96, 180 - o1 * 20); wordsIn(l1, t, 56.45, { gap: 0.09 }); O(l1.el, (t > 56.4 ? 1 : 0) * (1 - o1));
      P(l2.el, 96, 276 - o1 * 20); wordsIn(l2, t, 56.8, { gap: 0.09 }); O(l2.el, (t > 56.75 ? 1 : 0) * (1 - o1));
      const bi = tw(t, 56.9, 57.5), bo = tw(t, 62.45, 62.85, E.inCubic);
      P(big, BX, BY + (1 - bi) * 26 - bo * 20); O(big, bi * (1 - bo));
      const f = clamp((t - READ0) / (READ1 - READ0)) * NOTE_W.length, i0 = Math.min(NOTE_W.length - 1, Math.floor(f)), fr = f - i0;
      const i1 = Math.min(NOTE_W.length - 1, i0 + 1), g = E.inOutCubic(prog(fr, 0.62, 1));
      const hx = lerp(br[i0].x, br[i1].x, g), hy = lerp(br[i0].y, br[i1].y, g), hw = lerp(br[i0].w, br[i1].w, g);
      const hOn = tw(t, READ0 - 0.15, READ0 + 0.1) * (1 - tw(t, READ1, READ1 + 0.3));
      P(hlB, BX + hx - 10, BY + hy + 6 - bo * 20); C(hlB, 'width', n2(hw + 20) + 'px'); C(hlB, 'height', '64px'); O(hlB, hOn);
      bw.forEach((e, i) => C(e, 'color', mix('8c8b85', '1b1b1a', tw(t, READ0 + (i * (READ1 - READ0)) / NOTE_W.length, READ0 + ((i + 0.6) * (READ1 - READ0)) / NOTE_W.length, E.outCubic))));
      const mo = tw(t, 62.45, 62.85, E.inCubic);
      P(mean.el, BX + 84, BY + bigH + 40 - mo * 20); wordsIn(mean, t, 59.5, { gap: 0.08 }); O(mean.el, (t > 59.45 ? 1 : 0) * (1 - mo));
      const es = spring(t - 59.45, 2.6, 0.6); P(ear, BX, BY + bigH + 46 - mo * 20, es); O(ear, clamp(es * 3) * (1 - mo));

      /* ---- scene 9: she speaks; her voice note goes through WhatsApp; shared into Unisay, her words appear in English ---- */
      const rOn = tw(t, 63.5, 64.3, E.inOutCubic), rOff = tw(t, 64.45, 64.95, E.inCubic);
      if (rOn <= 0.002 || rOff >= 1) { O(ribbon, 0); O(ribbon2, 0); }
      else {
        // her voice, in coral, flows out of her phone while she speaks
        A(ribbon, 'd', voiceLine(left - 6, 760, 470, t, 24 + 8 * Math.sin(t * 2.3), { upTo: rOn, k: 0.34, speed: 5.4 }));
        A(ribbon2, 'd', voiceLine(left - 6, 760, 478, t + 0.6, 15, { upTo: rOn, k: 0.5, speed: 6.2 }));
        O(ribbon, 1 - rOff); O(ribbon2, 0.7 * (1 - rOff));
      }
      // the voice note: it forms beside her phone, goes through the WhatsApp mark and lands on the employer's phone
      const vIn = spring(t - 64.2, 2.4, 0.7), fly = E.inOutCubic(prog(t, 64.6, 65.12));
      if (t < 64.2 || t > 65.3) O(vn, 0);
      else {
        const rest = [left - 60 - 165, 470], to = EPH.pt(t, 195, 470);
        const q = bez(rest, [900, 470], [700, 470], to, fly);
        P(vn, q[0], q[1] + (1 - clamp(vIn)) * 20, lerp(0.7, 1, clamp(vIn)) * lerp(1, 0.5, fly)); O(vn, clamp(vIn * 3) * (1 - tw(t, 65.08, 65.26)));
        vnB.list.forEach((bb, j) => A(bb, 'opacity', n2(0.45 + 0.55 * clamp(vIn * 22 - j))));
      }
      const wm = spring(t - 64.15, 2.6, 0.6), wmOut = tw(t, 65.15, 65.45, E.inCubic);
      P(waMark, 780, 470, wm * (1 + 0.16 * Math.sin(Math.PI * prog(t, 64.72, 65.05))) * (1 - wmOut * 0.3)); O(waMark, clamp(wm * 3) * (1 - wmOut));
      const tp = EPH.pt(t, 195, 470); tapAt(shareTap, t, 65.15, tp[0], tp[1], 1.1);

      // everything beside the employer's phone is gone before that phone moves across (scene 10)
      const qOut = tw(t, 70.55, 70.9, E.inCubic);
      const tg = tw(t, 65.2, 65.75);
      P(tag, QX, 826 + (1 - tg) * 18 - qOut * 18); O(tag, tg * (1 - qOut));
      const wi = tw(t, 65.3, 65.8);
      P(who, QX, QY - 76 + (1 - wi) * 18 - qOut * 18); O(who, wi * (1 - qOut));
      P(quote.el, QX, QY - qOut * 18); wordsIn(quote, t, 65.3, { gap: 0.04 }); O(quote.el, (t > 65.25 ? 1 : 0) * (1 - qOut));
      const hq = tw(t, 66.5, 66.9);
      P(hlQ, QX + qr.x - 8, QY + qr.y + 8 - qOut * 18, hq, 0, 1); C(hlQ, 'width', (qr.w + 16) + 'px'); C(hlQ, 'height', '66px'); O(hlQ, (hq > 0 ? 1 : 0) * (1 - qOut));
      const ca = spring(t - 67.9, 2.6, 0.62), cb = spring(t - 68.35, 2.6, 0.62);
      const CY = QY + QH + 36;
      P(chipA, QX, CY - qOut * 18, lerp(0.6, 1, ca)); O(chipA, (t < 67.9 ? 0 : clamp(ca * 3)) * (1 - qOut));

      /* ---- scene 10 starts here: the Approve chip is lifted out, enlarged and tapped ---- */
      const lift = tw(t, 70.6, 71.4, E.inOutCubic), done = tw(t, 71.8, 72.0), gone = tw(t, 73.0, 73.4, E.inCubic);
      const cx = lerp(QX, 780, lift), cy = lerp(CY + 92, 210, lift) - gone * 24, ck = lerp(0.6, 1, cb) * lerp(1, 1.15, lift) * press(t, 71.8, 0.94);
      if (t < 68.35 || gone >= 1) { O(chipB, 0); O(chipD, 0); }
      else { P(chipB, cx, cy, ck); P(chipD, cx, cy, ck); O(chipB, clamp(cb * 3) * (1 - done) * (1 - gone)); O(chipD, done * (1 - gone)); }
      tapAt(chipTap, t, 71.8, cx + chipW / 2, cy + 38, 1.1);
    };
  });

  F.add('sphone', 54.6, 71.2, (root) => {
    const ph = phone(root);
    const iL = ph.img('s-listen'), iP = ph.img('s-playing'), iH = ph.img('s-hearing');
    const rings = [0, 1, 2].map(() => { const r = h('div', 'a', ph.screen); r.style.cssText += 'width:168px;height:168px;margin:-84px 0 0 -84px;border-radius:50%;border:5px solid #b9a4f5;'; return r; });
    const mrings = [0, 1, 2].map(() => { const r = h('div', 'a', ph.screen); r.style.cssText += 'width:120px;height:86px;margin:-43px 0 0 -60px;border-radius:26px;border:5px solid ' + CORAL + ';'; return r; });
    const t1 = ph.tap(true), t2 = ph.tap(false);
    return (t) => {
      const [cx, cy, k] = sphPos(t);
      P(ph.el, cx, cy, k); O(ph.el, tw(t, 54.6, 54.95));
      O(iP, tw(t, 57.4, 57.55) * (1 - tw(t, 62.45, 62.7)));
      // the page while it listens to her; when she stops it goes back to the note (her words are not shown on her phone in the film)
      O(iH, tw(t, 63.2, 63.35) * (1 - tw(t, 64.35, 64.6)));
      rings.forEach((r, i) => {
        const ph0 = ((t - 57.4) / 1.5 + i / 3) % 1;
        if (t < 57.4 || t > 62.5 || t - 57.4 < i * 0.5) { O(r, 0); return; }
        P(r, PLAY[0], PLAY[1], 1 + 0.34 * E.outCubic(ph0)); O(r, 0.55 * (1 - ph0) * (1 - tw(t, 62.2, 62.5)));
      });
      mrings.forEach((r, i) => {
        const ph0 = ((t - 63.2) / 1.2 + i / 3) % 1;
        if (t < 63.2 || t > 64.5 || t - 63.2 < i * 0.4) { O(r, 0); return; }
        P(r, MIC[0], MIC[1], 1 + 0.4 * E.outCubic(ph0)); O(r, 0.6 * (1 - ph0) * (1 - tw(t, 64.2, 64.5)));
      });
      tapAt(t1, t, 57.4, PLAY[0], PLAY[1], 1.1); tapAt(t2, t, 63.2, MIC[0], MIC[1], 0.95);
    };
  });

  /* ---------------- Scene 10: the receipt writes itself ---------------- */
  F.add('books', 71.7, 79.9, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const X0 = 800, X1 = 1724, Y = [318, 428, 566];
    const trail = s('path', { fill: 'none', stroke: LILAC, 'stroke-width': 5, 'stroke-linecap': 'round', pathLength: 1 }, sv);
    const mk = (cls, txt, right) => { const e = h('div', 'a ' + cls, root, txt); if (right) { e.style.cssText += 'right:auto;'; e.w = e.offsetWidth; } return e; };
    const a1 = mk('h2', 'Salary'), b1 = mk('h2', '₹6,000', true);
    const a2 = mk('h2', 'Advance'), b2 = mk('h2', '- ₹500', true);
    const rule = h('div', 'a', root); rule.style.cssText += 'width:' + (X1 - X0) + 'px;height:5px;border-radius:3px;background:#1b1b1a;transform-origin:0 50%;';
    const a3 = mk('h2', 'To pay');
    const b3 = h('div', 'a', root, '₹5,500'); b3.style.cssText += 'font-size:168px;line-height:1;font-weight:600;letter-spacing:-0.03em;color:#5a60d8;font-variant-numeric:tabular-nums;white-space:nowrap;transform-origin:100% 60%;';
    const b3w = b3.offsetWidth;
    const token = h('div', 'a', root, '- ₹500'); token.style.cssText += 'height:84px;padding:0 30px;border-radius:42px;background:#f0d7ff;color:#5b2a8c;font-size:52px;font-weight:600;line-height:84px;white-space:nowrap;transform-origin:50% 50%;box-shadow:0 10px 26px rgba(123,63,176,.2);';
    const tokW = token.offsetWidth;
    const both = words(root, 'Both sides hear the same bill.', 'h3');
    const spk = (label, cls, col, seed) => {
      const el = h('div', 'a lbl', root); el.style.cssText += 'display:flex;align-items:center;gap:16px;';
      const ic = h('div', null, el); ic.style.cssText = 'width:60px;height:60px;border-radius:50%;background:' + (col === '#5a60d8' ? '#ecedfc' : '#f0d7ff') + ';color:' + col + ';display:grid;place-items:center;'; icon('speaker', 34, ic, { sw: 2 });
      const bs = s('svg', { width: 150, height: 44, viewBox: '0 0 150 44' }, el), list = [];
      for (let i = 0; i < 15; i++) list.push(s('rect', { x: i * 10, width: 5.5, rx: 2.75, fill: col }, bs));
      h('span', cls, el, label);
      return { el, list, seed };
    };
    const sp1 = spk('You', '', '#5a60d8', 1.3), sp2 = spk('Sunita · ' + OWN.sunita, 'bn', LILAC_INK, 4.1);
    const fmt = (v) => '₹' + Math.round(v).toLocaleString('en-IN');
    [[73.0, 'tick', 'Salary ₹6,000'], [73.7, 'tick', 'Advance'], [74.3, 'land', 'the ₹500 drops into the bill'], [75.2, 'swell', 'To pay ₹5,500'], [75.35, 'land', 'Both sides hear the same bill.']].forEach((x) => F.hit(...x));
    const wipe = (el, p) => C(el, 'clipPath', p >= 1 ? 'none' : 'inset(-20% ' + n2((1 - p) * 100) + '% -20% -5%)');

    return (t) => {
      const out = tw(t, 79.1, 79.45, E.inCubic), oy = -out * 70;
      const row = (a, b, y, t0, showB) => {
        const p = tw(t, t0, t0 + 0.55, E.outCubic);
        P(a, X0, y + (1 - p) * 10 + oy); wipe(a, p); O(a, (p > 0 ? 1 : 0) * (1 - out));
        if (b) { const pb = tw(t, t0 + 0.12, t0 + 0.67, E.outCubic) * showB; P(b, X1 - b.w, y + (1 - pb) * 10 + oy); wipe(b, pb); O(b, (pb > 0 ? 1 : 0) * (1 - out)); }
      };
      row(a1, b1, Y[0], 73.0, 1);
      const arrive = tw(t, 74.22, 74.35);
      row(a2, null, Y[1], 73.7, 0);
      P(b2, X1 - b2.w, Y[1] + oy); O(b2, arrive * (1 - out)); C(b2, 'color', '#7b3fb0');
      const rl = tw(t, 74.35, 74.8); P(rule, X0, Y[2] - 24 + oy, rl, 0, 1); O(rule, (rl > 0 ? 0.9 : 0) * (1 - out));
      const p3 = tw(t, 74.4, 74.9, E.outCubic);
      P(a3, X0, Y[2] + 58 + (1 - p3) * 10 + oy); wipe(a3, p3); O(a3, (p3 > 0 ? 1 : 0) * (1 - out));
      const roll = tw(t, 74.45, 75.2, E.inOutCubic);
      TXT(b3, fmt(lerp(6000, 5500, roll)));
      // a small settle when the number stops: it starts from rest (a sine), so the size never jumps
      const set = t > 75.2 ? 1 + 0.06 * Math.exp(-(t - 75.2) * 6) * Math.sin((t - 75.2) * 15) : 1;
      P(b3, X1 - b3w, Y[2] + 8 + (1 - p3) * 14 + oy, set * (1 + 0.012 * Math.sin(t * 1.4))); O(b3, p3 * (1 - out));

      // the "- ₹500" lifts out of the chip, waits, then drops into the second line
      const up = spring(t - 71.92, 2.2, 0.7), drop = E.inOutCubic(prog(t, 73.8, 74.3));
      if (t < 71.9 || t > 74.4) { O(token, 0); O(trail, 0); }
      else {
        const from = [1350, 236], hover = [1510, 192 + 8 * Math.sin(t * 2.4)], to = [X1 - b2.w / 2, Y[1] + 38];
        const q0 = [lerp(from[0], hover[0], up), lerp(from[1], hover[1], up)];
        const q = bez(q0, [q0[0] + 120, q0[1] - 60], [to[0] + 60, to[1] - 190], to, drop);
        P(token, q[0] - tokW / 2, q[1] - 42, lerp(0.5, 1, clamp(up)) * lerp(1, 0.9, drop), -6 * Math.sin(Math.PI * drop)); O(token, clamp(up * 3) * (1 - arrive));
        if (drop > 0 && drop < 1) { A(trail, 'd', bezD(q0, [q0[0] + 120, q0[1] - 60], [to[0] + 60, to[1] - 190], to)); DRAW(trail, drop, Math.max(0, drop - 0.35)); O(trail, 0.8); } else O(trail, 0);
      }

      const bo = (t > 75.3 ? 1 : 0) * (1 - out);
      P(both.el, X0, 790 + oy); wordsIn(both, t, 75.35, { gap: 0.07 }); O(both.el, bo);
      [sp1, sp2].forEach((sp, i) => {
        const inn = spring(t - (75.9 + i * 0.25), 2.4, 0.7);
        const on = i === 0 ? tw(t, 76.1, 76.3) * (1 - tw(t, 77.35, 77.55)) : tw(t, 77.45, 77.65);
        P(sp.el, X0 + i * 440, 886 + (1 - inn) * 16 + oy); O(sp.el, (t < 75.9 + i * 0.25 ? 0 : clamp(inn * 3)) * (1 - out));
        sp.list.forEach((r, j) => { const hh = 6 + 34 * on * Math.abs(Math.sin(t * 9 + j * 0.9 + sp.seed) * 0.6 + Math.sin(t * 5.3 + j * 1.7) * 0.4); A(r, 'height', n2(hh)); A(r, 'y', n2(22 - hh / 2)); A(r, 'opacity', n2(0.35 + 0.65 * on)); });
      });
    };
  });

  /* ---------------- Scene 11: ask your home ---------------- */
  F.add('ask', 79.1, 85.9, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const CX = 1136, BW = 1180, BXL = CX - BW / 2, BYT = 300;
    const ans = D.answer.split('\n').filter(Boolean);
    const total = (D.answer.match(/₹[\d,]+/) || ['₹5,500'])[0];
    const th = [0, 1, 2].map(() => s('path', { fill: 'none', stroke: '#5a60d8', 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1 }, sv));
    const arcs = [0, 1, 2].map((i) => s('path', { fill: 'none', stroke: '#5a60d8', 'stroke-width': 9, 'stroke-linecap': 'round' }, sv));
    const box = h('div', 'askbox a', root); box.style.cssText += 'width:' + BW + 'px;transform-origin:50% 50%;';
    const mic = h('div', 'mic', box); icon('mic', 44, mic, { color: '#fff', sw: 2 });
    const q = words(box, ans[1], 'h3'); q.el.style.cssText += 'left:52px;top:32px;font-size:54px;line-height:64px;';
    const theOrb = orb(root, 124);
    const led = h('div', 'a', root); led.style.cssText += 'width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:#fff;color:#1b1b1a;display:grid;place-items:center;box-shadow:0 8px 22px rgba(20,20,18,.1);'; icon('ledger', 46, led, { sw: 2 });
    const num = h('div', 'a', root, total); num.style.cssText += 'font-size:236px;line-height:1;font-weight:600;letter-spacing:-0.035em;color:#5a60d8;white-space:nowrap;transform-origin:50% 60%;';
    const numW = num.offsetWidth;
    const spkr = h('div', 'a', root); spkr.style.cssText += 'width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;background:#ecedfc;color:#5a60d8;display:grid;place-items:center;'; icon('speaker', 54, spkr, { sw: 2 });
    const line = words(root, 'Answered out loud, from your own records.', 'cap'); line.el.style.fontSize = '46px';
    const lineW = line.el.offsetWidth;
    const OX = CX - 150, OY = 196, LX = CX + 170;
    const NX = CX - (numW + 290) / 2, NY = 500;
    const AX = NX + numW + 150, AY = NY + 118;
    arcs.forEach((a, i) => A(a, 'd', `M${AX + 30 + i * 34} ${AY - 26 - i * 22} Q${AX + 52 + i * 44} ${AY} ${AX + 30 + i * 34} ${AY + 26 + i * 22}`));
    [[79.2, 'land', 'Ask your home'], [80.9, 'swell', 'the orb looks in the records'], [81.8, 'land', '₹5,500, answered out loud']].forEach((x) => F.hit(...x));

    return (t) => {
      const out = tw(t, 85.25, 85.75, E.inCubic), back = 1 - 0.04 * tw(t, 85.0, 85.4, E.inOutCubic);
      const bi = spring(t - 79.4, 2.2, 0.72);
      P(box, BXL, BYT - out * 30, lerp(0.86, 1, bi) * back); O(box, (t < 79.4 ? 0 : clamp(bi * 3)) * (1 - out));
      wordsIn(q, t, 79.7, { gap: 0.14, dur: 0.5, dy: 16 });
      const think = Math.sin(Math.PI * prog(t, 80.9, 81.8));
      const oi = spring(t - 79.6, 2.3, 0.68);
      P(theOrb.el, OX, OY - out * 30, oi * (1 + 0.03 * Math.sin(t * 2.2) + 0.06 * think)); theOrb.set(t * (1 + 1.6 * think) , 2.4 + 9 * think + 1.4 * Math.sin(t * 2)); O(theOrb.el, (t < 79.6 ? 0 : 1) * (1 - out));
      const li = spring(t - 80.6, 2.6, 0.62), lo = tw(t, 82.1, 82.5, E.inCubic);
      P(led, LX, OY - out * 30, li * (1 + 0.1 * think)); O(led, (t < 80.6 ? 0 : clamp(li * 3)) * (1 - lo));
      th.forEach((p, i) => {
        const pp = Math.sin(Math.PI * prog(t, 80.9 + i * 0.08, 81.7 + i * 0.08));
        A(p, 'd', bezD([OX + 46, OY], [OX + 130, OY - 46 + i * 46], [LX - 130, OY - 46 + i * 46], [LX - 44, OY])); DRAW(p, E.inOutCubic(pp)); if (pp > 0.01) O(p, 0.85);
      });
      const drop = spring(t - 81.8, 2.3, 0.6);
      P(num, NX, NY - (1 - drop) * 70 - out * 30, lerp(0.8, 1, drop) * back * (1 + 0.01 * Math.sin(t * 1.7))); O(num, (t < 81.8 ? 0 : clamp(drop * 3.5)) * (1 - out));
      const si = spring(t - 82.0, 2.6, 0.62);
      P(spkr, AX - 40, AY - out * 30, si); O(spkr, (t < 82.0 ? 0 : clamp(si * 3)) * (1 - out));
      arcs.forEach((a, i) => { const ph0 = ((t - 82.1) / 1.2 - i * 0.18) % 1; O(a, t < 82.15 + i * 0.2 ? 0 : (0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(Math.PI * (ph0 < 0 ? 0 : ph0))), 2)) * (1 - out)); });
      P(line.el, CX - lineW / 2, NY + 262 - out * 30); wordsIn(line, t, 81.7, { gap: 0.06 }); O(line.el, (t > 81.65 ? 1 : 0) * (1 - out));
    };
  });

  /* ---------------- Scene 12: also inside ---------------- */
  F.add('inside', 85.5, 92.2, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const T = [
      { img: 't-slip', name: 'Her pay slip', off: 366, tap: D.rects.slip.buttons[1], t0: 86.0 },
      { img: 't-door', name: 'Her door', off: 126, tap: D.rects.door[3], t0: 87.2 },
      { img: 't-person', name: 'A word a day', off: 96, tap: null, t0: 88.4 },
      { img: 't-today', name: 'Today at home', off: 101, tap: null, t0: 89.6 },
    ];
    const OX = 960, OY = 214, K = 364 / 390;
    const th = T.map(() => s('path', { fill: 'none', stroke: '#b9bcf0', 'stroke-width': 3.2, 'stroke-linecap': 'round', pathLength: 1 }, sv));
    const theOrb = orb(root, 96);
    T.forEach((x, i) => {
      x.el = h('div', 'tile a', root);
      const crop = h('div', 'crop', x.el);
      x.im = h('img', null, crop); x.im.src = 'assets/film/' + x.img + '.png';
      x.ring = h('div', 'tap' + (i === 0 ? ' light' : ''), crop);
      h('div', 'name', x.el, '<span>' + x.name + '</span>');
      x.x = 96 + i * 444; x.y = 322;
      F.hit(x.t0, 'land', 'tile: ' + x.name.replace('<br>', ' '));
    });
    F.hit(91.3, 'swell', 'the tiles fly into the orb');
    return (t) => {
      const oi = spring(t - 85.6, 2.3, 0.68), shrink = tw(t, 91.72, 92.05, E.inCubic);
      let gulp = 0; T.forEach((x, i) => { gulp += Math.sin(Math.PI * prog(t, 91.5 + i * 0.04, 91.85 + i * 0.04)) * 0.07; });
      P(theOrb.el, OX, OY, oi * (1 + 0.03 * Math.sin(t * 2.2) + gulp) * (1 - shrink)); theOrb.set(t, 2.2 + 1.6 * Math.sin(t * 1.9) + gulp * 30); O(theOrb.el, t < 85.6 ? 0 : 1);
      T.forEach((x, i) => {
        const inn = spring(t - x.t0, 2.2, 0.62), fly = E.inCubic(prog(t, 91.3 + i * 0.04, 91.78 + i * 0.04));
        const cx = x.x + 198, top = x.y;
        if (t < x.t0) { O(x.el, 0); O(th[i], 0); return; }
        const px = lerp(x.x, OX - 198, fly), py = lerp(x.y + (1 - clamp(inn)) * 60 + 5 * Math.sin(t * 1.3 + i * 1.4), OY - 300, fly);
        P(x.el, px, py, lerp(0.8, 1, inn) * lerp(1, 0.04, fly), (i % 2 ? 3 : -3) * (1 - clamp(inn))); O(x.el, clamp(inn * 3) * (1 - fly * fly));
        // a small live detail inside each tile: the picture drifts, and one button is pressed
        const loop = (t - x.t0) / 1.5, drift = 6 * Math.sin((t - x.t0) * 0.9);
        P(x.im, 0, -(x.off + drift) * K);
        const tp = x.tap ? [x.tap.x + x.tap.w / 2, x.tap.y + x.tap.h / 2] : x.tapAt;
        if (tp) tapAt(x.ring, t, x.t0 + 0.9 + 1.5 * Math.floor(Math.max(0, loop - 0.6)), tp[0] * K, (tp[1] - x.off - drift) * K, 0.8); else O(x.ring, 0);
        const d = tw(t, x.t0 - 0.1, x.t0 + 0.5, E.outCubic);
        A(th[i], 'd', bezD([OX, OY + 40], [OX, OY + 90], [cx, top - 70], [cx, top - 6])); DRAW(th[i], d, fly); if (d - fly > 0.001) O(th[i], 1);
      });
    };
  });
})();
