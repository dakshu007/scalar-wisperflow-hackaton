// Small helpers for the film. Nothing here reads a clock: every value comes from the t that seek() is given.
(function () {
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, p) => a + (b - a) * p;
  const prog = (t, a, b) => (b === a ? (t >= a ? 1 : 0) : clamp((t - a) / (b - a)));
  const E = {
    lin: (p) => p,
    outCubic: (p) => 1 - Math.pow(1 - p, 3),
    outQuart: (p) => 1 - Math.pow(1 - p, 4),
    outQuint: (p) => 1 - Math.pow(1 - p, 5),
    outExpo: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)) / (1 - Math.pow(2, -10)),
    inCubic: (p) => p * p * p,
    inQuart: (p) => p * p * p * p,
    inOutCubic: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    inOutQuart: (p) => (p < 0.5 ? 8 * p * p * p * p : 1 - Math.pow(-2 * p + 2, 4) / 2),
    inOutQuint: (p) => (p < 0.5 ? 16 * p * p * p * p * p : 1 - Math.pow(-2 * p + 2, 5) / 2),
    inOutSine: (p) => -(Math.cos(Math.PI * p) - 1) / 2,
    outBack: (p, k = 1.4) => 1 + (k + 1) * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2),
  };
  // An under-damped spring from 0 to 1, as a function of the seconds since it was let go.
  // f = how fast (cycles a second), z = damping (1 = no overshoot, 0.6 = about 9 percent, 0.72 = about 4 percent).
  const spring = (dt, f = 2.6, z = 0.72) => {
    if (dt <= 0) return 0;
    const w = 2 * Math.PI * f;
    if (z >= 1) return 1 - Math.exp(-w * dt) * (1 + w * dt);
    const wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + ((z * w) / wd) * Math.sin(wd * dt));
  };
  // Eased progress between two times.
  const tw = (t, a, b, ease = E.outQuint) => ease(prog(t, a, b));
  // In, hold, out: 0 -> 1 -> 0.
  const io = (t, a, inDur, b, outDur, e1 = E.outQuint, e2 = E.inCubic) => (t < b ? e1(prog(t, a, a + inDur)) : 1 - e2(prog(t, b, b + outDur)));
  const mix = (c1, c2, p) => {
    const a = c1.match(/\w\w/g).map((h) => parseInt(h, 16)), b = c2.match(/\w\w/g).map((h) => parseInt(h, 16));
    return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], p))).join(',') + ')';
  };
  // A fixed pseudo-random stream (so "random" looks the same on every render).
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- DOM ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const h = (tag, cls, parent, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  const s = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const n2 = (v) => (Math.round(v * 100) / 100).toString();
  const n3 = (v) => (Math.round(v * 1000) / 1000).toString();
  // Place: translate, then scale and turn about the element's own origin. Written only when it changes.
  const P = (el, x = 0, y = 0, sc = 1, rot = 0, sy) => {
    let v = 'translate(' + n2(x) + 'px,' + n2(y) + 'px)';
    if (rot) v += ' rotate(' + n3(rot) + 'deg)';
    if (sy != null) v += ' scale(' + (Math.round(sc * 1e4) / 1e4) + ',' + (Math.round(sy * 1e4) / 1e4) + ')';
    else if (sc !== 1) v += ' scale(' + (Math.round(sc * 1e4) / 1e4) + ')';
    if (el._t !== v) { el.style.transform = v; el._t = v; }
  };
  // Opacity; an element at 0 is taken out of painting.
  const O = (el, o) => {
    o = clamp(o);
    const v = n3(o);
    if (el._o === v) return;
    el._o = v; el.style.opacity = v;
    const vis = o > 0.003;
    if (el._v !== vis) { el._v = vis; el.style.visibility = vis ? '' : 'hidden'; }
  };
  const A = (el, k, v) => { const c = el._a || (el._a = {}); if (c[k] !== v) { c[k] = v; el.setAttribute(k, v); } };
  const C = (el, k, v) => { const c = el._c || (el._c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
  const TXT = (el, v) => { if (el._x !== v) { el._x = v; el.textContent = v; } };
  // Draw a stroke from its start: p from 0 to 1 (the path needs pathLength="1").
  const DRAW = (el, p, from = 0) => {
    p = clamp(p); from = clamp(from);
    if (p - from <= 0.0005) { O(el, 0); return; }
    A(el, 'stroke-dasharray', n3(p - from) + ' 2');
    A(el, 'stroke-dashoffset', n3(-from));
  };

  /* ---------- Words ---------- */
  // Splits a line into word spans (the text itself is not changed).
  const words = (parent, text, cls) => {
    const el = h('div', 'a ' + (cls || ''), parent);
    const parts = text.split(' ');
    const spans = parts.map((w, i) => h('span', 'w', el, null));
    spans.forEach((sp, i) => { sp.textContent = parts[i] + (i < parts.length - 1 ? ' ' : ''); });
    return { el, spans };
  };
  // Word by word: each rises and fades in.
  const wordsIn = (ws, t, t0, o = {}) => {
    const gap = o.gap == null ? 0.08 : o.gap, dur = o.dur || 0.6, dy = o.dy == null ? 26 : o.dy, lo = o.from || 0;
    for (let i = 0; i < ws.spans.length; i++) {
      const p = E.outQuint(prog(t, t0 + i * gap, t0 + i * gap + dur));
      const sp = ws.spans[i];
      const y = 'translateY(' + n2((1 - p) * dy) + 'px)';
      if (sp._t !== y) { sp._t = y; sp.style.transform = y; }
      const op = n3(lerp(lo, 1, p));
      if (sp._o !== op) { sp._o = op; sp.style.opacity = op; }
    }
  };

  /* ---------- Curves ---------- */
  const bez = (p0, p1, p2, p3, u) => {
    const v = 1 - u;
    return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
  };
  const bezD = (p0, p1, p2, p3) => 'M' + n2(p0[0]) + ',' + n2(p0[1]) + ' C' + n2(p1[0]) + ',' + n2(p1[1]) + ' ' + n2(p2[0]) + ',' + n2(p2[1]) + ' ' + n2(p3[0]) + ',' + n2(p3[1]);
  // A smooth path through points (quadratic mid-point smoothing, as the app's orb does).
  const smooth = (pts) => {
    let d = 'M' + n2(pts[0][0]) + ',' + n2(pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ' Q' + n2(pts[i][0]) + ',' + n2(pts[i][1]) + ' ' + n2(mx) + ',' + n2(my);
    }
    const l = pts[pts.length - 1];
    return d + ' L' + n2(l[0]) + ',' + n2(l[1]);
  };
  // Fixed hand jitter, as in the app's orb: the line never looks machine-made.
  const JIT = Array.from({ length: 240 }, (_, i) => Math.sin(i * 2.37 + 1.1) * 0.55 + Math.cos(i * 1.13) * 0.35);
  // The orb's wave, on a 100 x 100 box (from src/app/ui/Orb.tsx).
  const orbWave = (t, amp) => {
    const n = 28, pts = [];
    for (let i = 0; i <= n; i++) {
      const x = 6 + (i * 88) / n;
      const env = Math.pow(Math.sin((Math.PI * i) / n), 0.9);
      pts.push([x, 50 + amp * env * Math.sin(i * 0.78 - t * 5.2) + amp * 0.35 * env * Math.sin(i * 1.9 + t * 3.1) + JIT[i] * (0.6 + amp * 0.05)]);
    }
    return smooth(pts);
  };
  // A hand-drawn voice line from x0 to x1 around y. "upTo" (0..1) cuts it short, so it can be drawn out.
  const voiceLine = (x0, x1, y, t, amp, o = {}) => {
    const step = o.step || 16, upTo = o.upTo == null ? 1 : o.upTo, k = o.k || 0.5, speed = o.speed || 5.2;
    const end = x0 + (x1 - x0) * upTo, pts = [];
    const n = Math.max(2, Math.ceil(Math.abs(end - x0) / step));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((end - x0) * i) / n;
      const u = (x - x0) / (x1 - x0);
      const env = (o.flat ? 1 : Math.pow(Math.sin(Math.PI * clamp(u)), 0.7)) * (o.tail ? clamp((end - x) / o.tail * Math.sign(x1 - x0)) : 1);
      const ph = (x * k) / 10;
      pts.push([x, y + amp * env * Math.sin(ph - t * speed) + amp * 0.4 * env * Math.sin(ph * 2.3 + t * 3.1) + JIT[Math.abs(Math.round(x / step)) % 240] * (1 + amp * 0.04)]);
    }
    return smooth(pts);
  };

  window.U = { clamp, lerp, prog, E, spring, tw, io, mix, rng, h, s, P, O, A, C, TXT, DRAW, words, wordsIn, bez, bezD, smooth, orbWave, voiceLine, JIT, n2, n3 };
})();
