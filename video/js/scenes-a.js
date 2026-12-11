// Scenes 1 to 3: the cold open (one voice, five notes), today (call after call), and the line.
(function () {
  const { h, s, P, O, A, C, TXT, DRAW, clamp, lerp, prog, E, spring, tw, io, mix, words, wordsIn, bez, bezD, smooth, voiceLine, JIT, n2 } = window.U;
  const { icon, orb, avatar, wordmark, PEOPLE, OWN, NOTE } = window.PARTS;
  const F = window.FILM;

  // Each person keeps one colour for the whole film: p = the app's own pastel, s = a stronger tone of it for thin lines.
  const COL = { ramesh: { p: '#CFF5DC', s: '#3fb873' }, manoj: { p: '#C9E4FF', s: '#4f9be8' }, sunita: { p: '#F0D7FF', s: '#a763e0' }, raju: { p: '#FFE58A', s: '#d9a400' }, lakshmi: { p: '#FFD1C2', s: '#ee8563' } };
  const ORDER = ['ramesh', 'manoj', 'sunita', 'raju', 'lakshmi'];
  window.COL = COL; window.ORDER = ORDER;
  // The first part of a curve, up to u (for lines that are drawn out but keep a dotted pattern).
  const part = (p, u) => {
    const l = (a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
    const a = l(p[0], p[1]), b = l(p[1], p[2]), c = l(p[2], p[3]), d = l(a, b), e = l(b, c), f = l(d, e);
    return [p[0], a, d, f];
  };
  window.bezPart = part;
  // Where the wipe between scene 2 and scene 3 stands (x in stage px).
  const wipeX = (t) => -80 + 2140 * E.inOutCubic(prog(t, 13.4, 13.95));
  window.wipeX = wipeX;

  /* ---------------- Scenes 1 and 2 ---------------- */
  F.add('wash-grey', 5.5, 14.0, (root) => {
    const g = h('div', 'layer', root); g.style.background = '#e6e6e3';
    return (t) => {
      O(g, tw(t, 5.6, 6.6, E.inOutCubic));
      C(root, 'clipPath', t > 13.4 ? 'inset(0 0 0 ' + n2(Math.max(0, wipeX(t))) + 'px)' : 'none');
    };
  }, 'bg');

  F.add('home5', 0, 14.0, (root) => {
    const OX = 330, OY = 430, SX = 800, SY = 430;
    const DP = [[1120, 150], [1202, 320], [1230, 490], [1202, 660], [1120, 830]];
    const JOB = { ramesh: 'milk', manoj: 'paper', sunita: 'cook', raju: 'ironing', lakshmi: 'house help' };
    const LAND = [2.5, 2.7, 2.9, 3.1, 4.2];
    const sv = s('svg', { class: 'full' }, root);

    // S2 call lines (under everything else)
    const CT = [6.6, 7.1, 7.6, 8.1, 8.6];
    const K = [1250, 322];
    const calls = ORDER.map((id, i) => {
      const [dx, dy] = DP[i];
      const p = [[OX + 30, OY], [OX + 300, OY + (dy - OY) * 0.15 - 110], [dx - 320, dy - 70], [dx - 60, dy]];
      const q = [[OX + 30, OY], [OX + 330 + i * 26, OY - 190 + i * 74], [K[0] - 260 + i * 44, K[1] + 150 - i * 70], [K[0] + Math.cos(i * 1.9) * 16, K[1] + Math.sin(i * 1.9) * 14]];
      const el = s('path', { fill: 'none', stroke: '#8f8e88', 'stroke-width': 4, 'stroke-linecap': 'round', pathLength: 1 }, sv);
      const rings = [0, 1].map(() => s('circle', { cx: dx, cy: dy, r: 50, fill: 'none', stroke: '#8f8e88', 'stroke-width': 4 }, sv));
      return { p, q, el, rings };
    });
    const knot = s('path', { fill: 'none', stroke: '#55544f', 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1 }, sv);
    // a tangle: one line that crosses itself again and again, with a loose end on each side
    { const pts = [[K[0] - 118, K[1] + 34], [K[0] - 92, K[1] + 8]]; const N = 150;
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, g = 0.78 + 0.22 * Math.sin(a * 3 + 0.5);
        pts.push([K[0] + 74 * g * (0.6 * Math.sin(5 * a + 0.4) + 0.4 * Math.sin(9 * a + 1.9)) + JIT[i] * 2.4, K[1] + 52 * g * (0.58 * Math.sin(7 * a + 1.1) + 0.42 * Math.sin(4 * a + 2.6)) + JIT[i + 60] * 2.4]); }
      pts.push([K[0] + 88, K[1] - 22], [K[0] + 122, K[1] - 46]); A(knot, 'd', smooth(pts)); }

    // S1 voice line and threads
    const voice = s('path', { fill: 'none', stroke: '#1b1b1a', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    const thr = ORDER.map((id, i) => {
      const [dx, dy] = DP[i];
      const p = [[SX, SY], [SX + 200, SY], [dx - 260, dy], [dx - 62, dy]];
      const d = bezD(...p);
      if (i === 4) return { p, dot: s('path', { fill: 'none', stroke: '#5a60d8', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-dasharray': '1 17' }, sv) };
      const under = s('path', { d, fill: 'none', stroke: COL[id].p, 'stroke-width': 16, 'stroke-linecap': 'round', pathLength: 1 }, sv);
      const over = s('path', { d, fill: 'none', stroke: COL[id].s, 'stroke-width': 4, 'stroke-linecap': 'round', pathLength: 1 }, sv);
      const glow = s('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 6, 'stroke-linecap': 'round', pathLength: 1 }, sv);
      return { p, under, over, glow };
    });

    const theOrb = orb(root, 300);
    const you = h('div', 'a lbl', root, 'You'); you.style.cssText += 'width:200px;margin-left:-100px;text-align:center;color:#55544f;';
    const sparkW = h('div', 'a', root); sparkW.style.cssText += 'width:56px;height:56px;margin:-28px 0 0 -28px;color:#5a60d8;'; icon('spark', 56, sparkW, { sw: 2 });

    const discs = ORDER.map((id, i) => {
      const [dx, dy] = DP[i], n = NOTE[id];
      const av = avatar(root, id, 96);
      const lab = h('div', 'a lbl', root, '<span>' + PEOPLE[id].name + '</span><span style="color:#7a7973"> · ' + JOB[id] + '</span> <span class="' + n.lang + '" style="color:#5a60d8;font-weight:500;margin-left:10px">' + OWN[id] + '</span>');
      const bub = h('div', 'a o0 ' + n.lang, root);
      bub.style.cssText += 'max-width:' + (1824 - dx - 72) + 'px;background:#fff;border-radius:24px;padding:11px 20px 12px;font-size:30px;line-height:1.4;text-wrap:balance;color:#1b1b1a;box-shadow:0 1px 2px rgba(20,20,18,.05),0 8px 22px rgba(20,20,18,.08);';
      bub.textContent = n.native;
      const q = h('div', 'a', root, '?'); q.style.cssText += 'width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#55544f;color:#fff;font-size:36px;font-weight:600;display:grid;place-items:center;';
      return { av, lab, bub, q, dx, dy };
    });

    const lineA0 = words(root, 'At home,', 'h2');
    const lineA = words(root, 'you say it once.', 'h1');
    // the name of the film sits in the corner from the first second
    const cOrb = orb(root, 48), cWm = wordmark(root, 46, '#5a60d8');
    const lineB1 = words(root, 'Five helpers hear it.', 'h2');
    const lineB2 = words(root, 'In five languages.', 'h2');
    const a1 = words(root, 'Today, every change', 'h2'), a2 = words(root, 'is another phone call.', 'h2');
    const b1 = words(root, 'At month end, nobody', 'h2'), b2 = words(root, 'agrees on the bill.', 'h2');

    // S2 tally cards
    const tally = (n, who) => {
      const el = h('div', 'tally a', root); el.style.cssText += 'left:-170px;top:-105px;';
      const t = s('svg', { width: 300, height: 90, viewBox: '0 0 300 90', style: 'position:absolute;left:30px;top:26px' }, el);
      let x = 6;
      for (let k = 0; k < n; k++) {
        const inG = k % 5;
        if (inG < 4) { s('path', { d: `M${x + inG * 11} ${14 + JIT[k] * 2} L${x + inG * 11 + JIT[k + 9] * 2} 64`, stroke: '#1b1b1a', 'stroke-width': 3.6, 'stroke-linecap': 'round', fill: 'none' }, t); }
        else { s('path', { d: `M${x - 6} 52 L${x + 40} 24`, stroke: '#1b1b1a', 'stroke-width': 3.6, 'stroke-linecap': 'round', fill: 'none' }, t); x += 53; }
      }
      const m = h('div', null, el); m.style.cssText = 'position:absolute;right:26px;top:24px;width:34px;height:34px;border-radius:50%;background:' + (who ? '#55544f' : '#cfcec8') + ';';
      h('div', 'num', el, n + ' days');
      return el;
    };
    const tA = tally(22, true), tB = tally(24, false);
    const rup = h('div', 'a', root); rup.style.cssText += 'width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;background:#fff;display:grid;place-items:center;color:#1b1b1a;box-shadow:0 10px 28px rgba(20,20,18,.12);';
    icon('rupee', 58, rup, { sw: 2 });
    const rq = h('div', null, rup, '?'); rq.style.cssText = 'position:absolute;right:-12px;top:-12px;width:44px;height:44px;border-radius:50%;background:#55544f;color:#fff;font-size:30px;font-weight:600;display:grid;place-items:center;';

    [[0.5, 'swell', 'the orb blooms'], [2.5, 'land', 'first note lands'], [2.7, 'land', 'note'], [2.9, 'land', 'note'], [3.1, 'land', 'note'], [4.2, 'land', 'fifth note (noticed)'],
      [6.6, 'tick', 'phone call'], [7.1, 'tick', 'phone call'], [7.6, 'tick', 'phone call'], [8.1, 'tick', 'phone call'], [8.6, 'tick', 'phone call'], [10.2, 'land', 'the knot'], [13.4, 'swell', 'the wave wipes the knot away']].forEach((x) => F.hit(...x));

    return (t) => {
      const drain = tw(t, 5.6, 6.4, E.inOutCubic);
      const kn = tw(t, 9.4, 10.2, E.inOutCubic);
      C(root, 'clipPath', t > 13.4 ? 'inset(0 0 0 ' + n2(Math.max(0, wipeX(t))) + 'px)' : 'none');

      // the orb, then the "You" dot
      const breathe = 1 + 0.02 * Math.sin(t * 2.1);
      let recoil = 0; for (const c of CT) if (t > c) recoil += Math.sin(Math.PI * clamp((t - c) / 0.34)) * 0.16;
      P(theOrb.el, OX, OY, lerp(1, 0.36, drain) * (1 - recoil * drain));
      theOrb.set(t, 5 + 3 * Math.sin(t * 2.3), spring(t + 0.14, 2.4, 0.6) * breathe, tw(t, -0.25, 0.6, E.outCubic) * (1 - drain));
      const cIn = spring(t - 0.45, 2.6, 0.7);
      P(cOrb.el, 120, 108, lerp(0.5, 1, cIn)); cOrb.set(t, 1.8, 1, 1); O(cOrb.el, clamp(cIn * 3));
      P(cWm.el, 152, 78); cWm.set(prog(t, 0.65, 1.25), 0); O(cWm.el, t > 0.64 ? 1 : 0);
      C(theOrb.dot, 'fill', drain > 0 ? mix('8c90f2', '55544f', drain) : '#8c90f2');
      P(you, OX, OY + 44 + (1 - tw(t, 6.2, 6.8)) * 14); O(you, tw(t, 6.2, 6.7) * (1 - tw(t, 9.5, 10.0) * 0.0));

      // the voice line
      const vUp = tw(t, 0.5, 1.6, E.inOutCubic);
      if (vUp > 0.01 && drain < 1) { A(voice, 'd', voiceLine(OX + 126, SX, OY, t, 22 + 6 * Math.sin(t * 1.7), { upTo: vUp, k: 0.42 })); O(voice, 1 - drain); } else O(voice, 0);

      // the threads
      thr.forEach((th, i) => {
        if (i === 4) {
          const p = tw(t, 3.4, 4.2, E.inOutCubic);
          if (p <= 0.004 || drain >= 1) { O(th.dot, 0); return; }
          O(th.dot, 1 - drain); A(th.dot, 'd', bezD(...part(th.p, p)));
          return;
        }
        const p = E.outBack(prog(t, 1.6 + i * 0.12, LAND[i]), 0.9);
        const op = 1 - drain;
        DRAW(th.under, Math.min(1, p)); DRAW(th.over, Math.min(1, p));
        if (p > 0.004) { O(th.under, op); O(th.over, op); }
        // a travelling highlight
        const g = ((t * 0.42 + i * 0.23) % 1.3) - 0.15;
        if (p >= 0.99 && g > 0 && g < 1 && op > 0) { DRAW(th.glow, Math.min(1, g + 0.1), g); O(th.glow, 0.9 * op * Math.sin(Math.PI * g)); } else O(th.glow, 0);
      });
      const sp = spring(t - 4.2, 3, 0.5);
      P(sparkW, DP[4][0] - 78, DP[4][1] - 44, sp * (1 + 0.14 * Math.sin(t * 7)), 20 * Math.sin(t * 2.6)); O(sparkW, clamp(sp * 2) * (1 - drain));

      // the five people
      discs.forEach((d, i) => {
        const pop = spring(t - (LAND[i] - 0.12), 3.1, 0.58);
        const ghost = lerp(1, 0.14, kn) * (1 - tw(t, 10.3, 10.9));
        P(d.av, d.dx, d.dy, pop); O(d.av, clamp(pop * 3) * ghost);
        O(d.av.grey, drain); if (d.av.badgeEl) O(d.av.badgeEl, 1 - drain);
        const li = tw(t, LAND[i] + 0.02, LAND[i] + 0.5);
        P(d.lab, d.dx + 74 - (1 - li) * 18, d.dy - 62); O(d.lab, li * lerp(1, 0.5, drain) * (1 - kn));
        const bu = spring(t - (LAND[i] + 0.1), 2.8, 0.62);
        P(d.bub, d.dx + 72, d.dy - 16, lerp(0.6, 1, bu)); O(d.bub, clamp(bu * 2.5) * (1 - drain));
        const qt = i === 1 ? 7.8 : i === 3 ? 8.8 : 0;
        if (qt) { const qp = spring(t - qt, 3.2, 0.5); P(d.q, d.dx + 50, d.dy + 40, qp); O(d.q, clamp(qp * 3) * (1 - kn)); } else O(d.q, 0);
      });

      // lines to read, scene 1
      const aUp = tw(t, 2.2, 2.75, E.inOutCubic), aDim = tw(t, 2.7, 3.3), out1 = tw(t, 5.62, 6.0, E.inCubic);
      P(lineA0.el, 96, lerp(620, 560, aUp) - out1 * 24); wordsIn(lineA0, t, 0.3, { gap: 0.07, dy: 24 }); O(lineA0.el, lerp(1, 0.6, aDim) * (1 - out1));
      P(lineA.el, 96, lerp(696, 636, aUp) - out1 * 24); wordsIn(lineA, t, 0.5, { gap: 0.07, dy: 24 }); O(lineA.el, lerp(1, 0.6, aDim) * (1 - out1));
      P(lineB1.el, 96, 742 - out1 * 24); wordsIn(lineB1, t, 2.75, { gap: 0.09 }); O(lineB1.el, (t > 2.7 ? 1 : 0) * (1 - out1));
      P(lineB2.el, 96, 818 - out1 * 24); wordsIn(lineB2, t, 3.15, { gap: 0.09 }); O(lineB2.el, (t > 3.1 ? 1 : 0) * (1 - out1));

      // scene 2: the calls
      calls.forEach((c, i) => {
        const p = tw(t, CT[i], CT[i] + 0.45, E.outCubic);
        const m = (a, b) => [lerp(a[0], b[0], kn), lerp(a[1], b[1], kn)];
        if (p <= 0.004) O(c.el, 0); else { A(c.el, 'd', bezD(m(c.p[0], c.q[0]), m(c.p[1], c.q[1]), m(c.p[2], c.q[2]), m(c.p[3], c.q[3]))); DRAW(c.el, p); O(c.el, 1); }
        c.rings.forEach((r, k) => {
          const rp = prog(t, CT[i] + 0.4 + k * 0.22, CT[i] + 1.15 + k * 0.22);
          if (rp <= 0 || rp >= 1) { O(r, 0); return; }
          A(r, 'r', n2(lerp(52, 92, E.outCubic(rp)))); O(r, 0.7 * (1 - rp));
        });
      });
      DRAW(knot, tw(t, 9.9, 10.6, E.inOutCubic)); if (t > 9.9) O(knot, 1);
      const o2 = tw(t, 9.75, 10.05, E.inCubic);
      P(a1.el, 96, 742 - o2 * 22); wordsIn(a1, t, 6.4, { gap: 0.08 }); O(a1.el, (t > 6.35 ? 1 : 0) * (1 - o2));
      P(a2.el, 96, 818 - o2 * 22); wordsIn(a2, t, 6.64, { gap: 0.08 }); O(a2.el, (t > 6.6 ? 1 : 0) * (1 - o2));
      P(b1.el, 96, 742); wordsIn(b1, t, 10.05, { gap: 0.08 }); O(b1.el, t > 10.0 ? 1 : 0);
      P(b2.el, 96, 818); wordsIn(b2, t, 10.37, { gap: 0.08 }); O(b2.el, t > 10.35 ? 1 : 0);

      // the two tallies that do not agree
      const sa = spring(t - 10.5, 2.2, 0.7), sb = spring(t - 10.8, 2.2, 0.7);
      const nudge = t > 11.2 ? Math.sin((t - 11.2) * 3.3) * 5 : 0;
      P(tA, 1010 - (1 - sa) * 260 + Math.max(0, nudge), 612, 1, -2.5 + nudge * 0.25); O(tA, clamp(sa * 2.5));
      P(tB, 1550 + (1 - sb) * 260 + Math.min(0, nudge), 612, 1, 2.5 + nudge * 0.25); O(tB, clamp(sb * 2.5));
      const rs = spring(t - 11.15, 2.8, 0.55);
      const beat = t > 11.4 ? Math.pow(Math.max(0, Math.sin((t - 11.4) * Math.PI)), 6) : 0;
      P(rup, 1280, 612, rs * (1 + 0.1 * beat)); O(rup, clamp(rs * 3));
    };
  });

  /* ---------------- Scene 3: the line ---------------- */
  F.add('line', 13.35, 20.05, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const band = s('path', { fill: 'none', stroke: '#8c90f2', 'stroke-width': 54, 'stroke-linecap': 'round', opacity: 0.4 }, sv);
    const wipe = s('path', { fill: 'none', stroke: '#1b1b1a', 'stroke-width': 8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, sv);
    // the keyboard: three rows of keys and a space bar
    const KX = 960, KY = 376, OY3 = 345, keys = [];
    [[10, 0], [9, 22], [7, 66]].forEach(([n, off], r) => { for (let c = 0; c < n; c++) keys.push({ x: KX - 232 + off + c * 47, y: KY - 70 + r * 47, w: 38, col: c + r * 0.5 }); });
    keys.push({ x: KX - 110, y: KY + 71, w: 220, col: 4.5 });
    keys.forEach((k, i) => { k.g = s('g', null, sv); k.r = s('rect', { x: -k.w / 2, y: -19, width: k.w, height: 38, rx: 10, fill: '#fff', stroke: '#1b1b1a', 'stroke-width': 3.2 }, k.g); k.cx = k.x + k.w / 2; k.cy = k.y + 19; k.spin = (i % 2 ? 1 : -1) * (14 + (i * 7) % 17); });
    const theOrb = orb(root, 230);
    const l1 = words(root, 'Wispr Flow removed typing.', 'h1');
    const l1x = (1920 - l1.el.offsetWidth) / 2;
    const wm = wordmark(root, 138, '#5a60d8');
    const l2 = words(root, 'removes the work after you speak.', 'h2 acc');
    const wmW = wm.tw || 138 * 2.02, tot = wmW + 26 + l2.el.offsetWidth, l2x = (1920 - tot) / 2;
    F.hit(13.9, 'land', 'Wispr Flow removed typing.'); F.hit(15.35, 'swell', 'the wordmark is written'); F.hit(16.0, 'land', 'Unisay removes the work after you speak.');

    return (t) => {
      // the wave that wipes scene 2 away
      if (t < 14.0) {
        const X = wipeX(t), pts = [], pts2 = [];
        for (let y = -60; y <= 1140; y += 40) { const w = 30 * Math.sin(y / 95 - t * 11) + 12 * Math.sin(y / 41 + t * 7) + JIT[(y + 60) / 40] * 3; pts.push([X + w, y]); pts2.push([X - 34 + w * 0.6, y]); }
        A(wipe, 'd', smooth(pts)); A(band, 'd', smooth(pts2)); O(wipe, 1); O(band, 1);
      } else { O(wipe, 0); O(band, 0); }

      // keys lift off and melt into one wave line
      keys.forEach((k) => {
        const inn = spring(t - (13.92 + k.col * 0.018), 3.2, 0.7);
        const up = E.inOutCubic(prog(t, 14.2 + k.col * 0.05, 15.15 + k.col * 0.05));
        const x = lerp(k.cx, KX + (k.cx - KX) * 0.32, up), y = lerp(k.cy, OY3 + (k.cy - KY) * 0.1, up) - Math.sin(Math.PI * up) * 46;
        A(k.g, 'transform', 'translate(' + n2(x) + ' ' + n2(y) + ') rotate(' + n2(k.spin * up) + ') scale(' + n2(lerp(0.6, 1, inn) * lerp(1, 0.25, up)) + ')');
        O(k.g, clamp(inn * 3) * (1 - E.inCubic(prog(up, 0.55, 1))));
      });
      const fly = E.inOutCubic(prog(t, 19.0, 19.85));
      const ox = lerp(960, 120, fly), oy = lerp(OY3, 108, fly) - Math.sin(Math.PI * fly) * 40;
      P(theOrb.el, ox, oy, lerp(1, 48 / 230, fly) * (1 + 0.02 * Math.sin(t * 2.2)));
      theOrb.set(t, lerp(7 + 3 * Math.sin(t * 2.6), 1.8, fly), spring(t - 15.45, 2.3, 0.6), tw(t, 14.5, 15.75, E.inOutCubic));
      O(theOrb.el, t < 14.4 ? 0 : 1 - prog(t, 19.9, 20.0));

      // the first line moves up to make room at once, but only dims after it has been read
      const up1 = tw(t, 14.85, 15.4, E.inOutCubic), dim1 = tw(t, 16.7, 17.3, E.inOutCubic), out = tw(t, 19.15, 19.55, E.inCubic);
      P(l1.el, l1x - out * 150, lerp(548, 486, up1)); wordsIn(l1, t, 13.92, { gap: 0.08 }); O(l1.el, (t > 13.9 ? 1 : 0) * lerp(1, 0.6, dim1) * (1 - out));
      P(wm.el, l2x - out * 150, 588); wm.set(prog(t, 15.35, 15.95), tw(t, 15.9, 16.4, E.outCubic)); O(wm.el, (t > 15.33 ? 1 : 0) * (1 - out));
      P(l2.el, l2x + wmW + 26 - out * 150, 634); wordsIn(l2, t, 15.75, { gap: 0.06 }); O(l2.el, (t > 15.7 ? 1 : 0) * (1 - out));
    };
  });

  // The five threads that fan out of the wave, then pull back off the right edge before the sentence starts.
  F.add('fan', 16.8, 20.0, (root) => {
    const sv = s('svg', { class: 'full' }, root);
    const th = ORDER.map((id, i) => ({
      under: s('path', { fill: 'none', stroke: COL[id].p, 'stroke-width': 13, 'stroke-linecap': 'round', pathLength: 1 }, sv),
      over: s('path', { fill: 'none', stroke: COL[id].s, 'stroke-width': 3.6, 'stroke-linecap': 'round', pathLength: 1 }, sv),
    }));
    return (t) => {
      th.forEach((x, i) => {
        const endY = 204 + i * 62 + 9 * Math.sin(t * 1.3 + i * 1.7);
        const d = bezD([1068, 345], [1270, 345 + 6 * Math.sin(t * 1.1 + i)], [1560, endY - 30 + 12 * Math.sin(t * 0.9 + i * 2)], [1990, endY]);
        A(x.under, 'd', d); A(x.over, 'd', d);
        const p = tw(t, 16.9 + i * 0.07, 17.95 + i * 0.07, E.outCubic);
        const from = tw(t, 19.0 + i * 0.03, 19.7 + i * 0.03, E.inOutCubic);
        DRAW(x.under, p, from); DRAW(x.over, p, from);
        if (p - from > 0.001) { O(x.under, 1); O(x.over, 1); }
      });
    };
  });
})();
