// The film's building blocks: the orb, avatars, the phone frame, icons, the handwritten wordmark.
// Shapes come from the app: src/app/ui/Orb.tsx, Icons.tsx and onboarding/Welcome.tsx.
(function () {
  const { h, s, P, O, A, C, clamp, lerp, prog, E, orbWave, n2 } = window.U;
  const D = window.FILM_DATA;

  // The app's own icons (24 px grid, round strokes).
  const IC = {
    check: ['M5 12.6c1.6 1.5 3.1 3 4.5 4.6 2.9-3.8 6-7.4 9.5-10.7'],
    send: ['M12 19.2c.1-4.7 0-9.4-.1-14', 'M6.4 10.4c1.9-1.9 3.8-3.6 5.6-5.3 1.9 1.6 3.8 3.4 5.6 5.4'],
    mic: ['M12 3.6c1.9 0 3.2 1.4 3.2 3.3v4.8c0 1.9-1.4 3.3-3.2 3.3s-3.2-1.4-3.2-3.3V6.9c0-1.9 1.3-3.3 3.2-3.3z', 'M5.9 11.2c.2 3.6 2.8 6.2 6.1 6.2s5.9-2.6 6.1-6.2', 'M12 17.6v2.9'],
    spark: ['M12 4c.6 3.4 2.2 5.4 5.9 6.1-3.6.7-5.3 2.7-5.9 6.2-.6-3.5-2.3-5.5-5.9-6.2C9.8 9.4 11.4 7.4 12 4z', 'M18.6 15.8c.2 1.2.8 1.9 2 2.1-1.2.2-1.8.9-2 2.1-.2-1.2-.8-1.9-2-2.1 1.2-.2 1.8-.9 2-2.1z'],
    speaker: ['M4.6 9.8h3l4.2-3.6v11.6l-4.2-3.6h-3c-.5 0-.9-.4-.9-.9V10.7c0-.5.4-.9.9-.9z', 'M15.2 9.3c1.5 1.6 1.5 3.8 0 5.4', 'M17.8 6.9c2.7 2.9 2.7 7.3 0 10.2'],
    ledger: ['M4.2 6c2.9-1.1 5.6-.9 7.8.6v13c-2.3-1.4-4.9-1.6-7.8-.6V6z', 'M19.8 6c-2.9-1.1-5.6-.9-7.8.6v13c2.3-1.4 4.9-1.6 7.8-.6V6z'],
    receipt: ['M6.2 3.9h11.6v16.2l-2.3-1.4-2.3 1.4-1.4-1.1-1.4 1.1-2.1-1.4-2.1 1.4V3.9z', 'M9 8.4h6M9 11.6h6M9 14.8h3.6'],
    basket: ['M4.6 9.6h14.8l-1.3 8.2c-.1.9-.8 1.5-1.7 1.5H7.6c-.9 0-1.6-.6-1.7-1.5L4.6 9.6z', 'M8.6 9.4l2.2-4.6M15.4 9.4l-2.2-4.6'],
    message: ['M12 4.6c4.3 0 7.4 2.7 7.4 6.3S16.3 17.2 12 17.2c-.9 0-1.8-.1-2.6-.3l-3.7 2.3.8-3.4c-1.2-1.2-1.9-2.6-1.9-4.4 0-3.6 3.1-6.3 7.4-6.3z'],
    phone: ['M8.3 3.4h7.4c1.2 0 2 .8 2 2v13.2c0 1.2-.8 2-2 2H8.3c-.8 0-2-.8-2-2V5.4c0-1.2.8-2 2-2z', 'M10.8 6.2c.8-.1 1.6-.1 2.4 0'],
    cook: ['M5 11.2c4.6-.3 9.4-.3 14 0', 'M6 11.3l.7 6.4c.1.9.8 1.5 1.7 1.5h7.2c.9 0 1.6-.6 1.7-1.5l.7-6.4', 'M19 12.6c1 .1 1.7.5 1.9 1.1', 'M9.4 8.4c-.6-.9-.6-1.8 0-2.7.6-.9.6-1.8 0-2.6M12.6 8.4c-.6-.9-.6-1.8 0-2.7.6-.9.6-1.8 0-2.6'],
    maid: ['M17.8 3.9c-2.2 3.1-4.2 6.1-5.8 9', 'M8.3 12.2c2.3-.3 4.6.6 5.9 2.4-1.2 2.8-3.4 4.9-6.6 5.8-.9-.6-1.8-1.3-2.6-2.1 1.6-1.4 2.8-3.4 3.3-6.1z', 'M8.7 17.8c.8-.7 1.5-1.6 2-2.6'],
    milkman: ['M9.4 3.6h5.2v2.6l2.3 3.2c.3.4.4.9.4 1.4v8.4c0 .9-.7 1.6-1.6 1.6H8.3c-.9 0-1.6-.7-1.6-1.6v-8.4c0-.5.1-1 .4-1.4l2.3-3.2V3.6z', 'M6.9 12.6c3.4-.8 6.8.8 10.2 0'],
    paper: ['M5.2 5.6h11.2v12.2c0 1 .8 1.7 1.7 1.7H6.9c-1 0-1.7-.8-1.7-1.7V5.6z', 'M16.4 9.6h2.4v8.2c0 1-.7 1.7-1.7 1.7', 'M8 9h5.6M8 12.2h5.6M8 15.4h3.6'],
    press: ['M3.8 16.9c.2-4 3.1-6.7 7-6.7h5.6c1.6 0 2.8-.9 3.4-2.3', 'M3.8 16.9h16.4v-3.6c0-1.7-1.3-3.1-3.1-3.1', 'M8.2 13.6h.1M11.4 13.6h.1'],
    user: ['M12 4.6c2.1 0 3.6 1.6 3.6 3.6s-1.5 3.7-3.6 3.7-3.6-1.7-3.6-3.7 1.5-3.6 3.6-3.6z', 'M5.4 19.6c.5-3.6 3.3-5.9 6.6-5.9s6.1 2.3 6.6 5.9'],
    ear: ['M7.2 10.4c0-3.4 2.2-5.8 5.2-5.8s5 2.2 5 5.2c0 2.3-1.3 3.4-2.5 4.6-.9.9-1.2 1.7-1.3 2.8-.2 1.6-1.3 2.6-2.8 2.6-1.4 0-2.5-.9-2.7-2.3', 'M10.2 10.6c0-1.6 1-2.7 2.3-2.7s2.1.9 2.1 2.2c0 .9-.5 1.5-1.2 2'],
    cloudOff: ['M7.4 18.4c-2 0-3.5-1.5-3.5-3.4 0-1.7 1.2-3.1 2.9-3.4.3-3 2.6-5.2 5.6-5.2 2.3 0 4.200 1.300 5.100 3.200 1.800.300 3.100 1.800 3.100 3.700 0 2.100-1.600 3.600-3.700 3.600', 'M4.600 4.400c5 5 10 10.100 14.900 15.200'],
    home: ['M4.400 11.200c2.600-2.300 5.100-4.600 7.600-6.800 2.500 2.200 5 4.500 7.600 6.800', 'M6.300 9.800v8.300c0 .8.600 1.400 1.400 1.400h8.600c.8 0 1.400-.6 1.400-1.400V9.800', 'M10.200 19.400v-4.600h3.600v4.600'],
    code: ['M8.600 7.400c-1.600 1.500-3.100 3-4.500 4.600 1.400 1.600 2.900 3.100 4.500 4.600', 'M15.400 7.400c1.600 1.500 3.100 3 4.500 4.600-1.400 1.600-2.900 3.100-4.500 4.600', 'M13.300 5.600c-.9 4.300-1.800 8.600-2.600 12.800'],
    bubble: ['M12 4.600c4.300 0 7.400 2.700 7.400 6.300S16.300 17.200 12 17.200c-.9 0-1.800-.1-2.600-.3l-3.700 2.300.8-3.400c-1.200-1.200-1.900-2.600-1.900-4.400 0-3.600 3.100-6.300 7.400-6.300z', 'M8.600 9.800h6.800M8.600 12.600h4.200'],
    calendar: ['M5.200 6.200h13.600c.6 0 1 .4 1 1v11.200c0 .6-.4 1-1 1H5.200c-.6 0-1-.4-1-1V7.200c0-.6.4-1 1-1z', 'M4.400 10.200h15.200M8.400 4.400v3.200M15.600 4.400v3.200', 'M9 14.800l2 2 4-4.200'],
    rupee: ['M7.400 5.600h9.200M7.400 9.400h9.200', 'M7.400 5.600h2.800c2.300 0 3.800 1.500 3.800 3.800s-1.500 3.800-3.800 3.800H7.400l6.800 6.200'],
  };
  const PLAY = 'M8.2 5.6c-.6-.4-1.400 0-1.400.8v11.200c0 .8.800 1.200 1.400.800l8.600-5.600c.6-.4.6-1.200 0-1.600L8.200 5.600z';
  const WA = 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z';

  // An icon as an svg element. size in stage px.
  const icon = (name, size, parent, o = {}) => {
    const el = s('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: o.color || 'currentColor', 'stroke-width': o.sw || 1.9, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
    if (name === 'play') { s('path', { d: PLAY, fill: o.color || 'currentColor', stroke: 'none' }, el); return el; }
    if (name === 'pause') { s('rect', { x: 6.5, y: 5.5, width: 3.8, height: 13, rx: 1.6, fill: o.color || 'currentColor', stroke: 'none' }, el); s('rect', { x: 13.7, y: 5.5, width: 3.8, height: 13, rx: 1.6, fill: o.color || 'currentColor', stroke: 'none' }, el); return el; }
    if (name === 'wa') { s('path', { d: WA, fill: o.color || 'currentColor', stroke: 'none' }, el); return el; }
    el.paths = IC[name].map((d) => s('path', { d, pathLength: 1 }, el));
    return el;
  };
  const iconHTML = (name, size, o = {}) => { const tmp = h('div'); icon(name, size, tmp, o); return tmp.innerHTML; };

  // The Unisay orb: a soft circle crossed by one hand-drawn voice line. Placed by its centre.
  const orb = (parent, size, o = {}) => {
    const wrap = h('div', 'a', parent);
    wrap.style.cssText = 'width:' + size + 'px;height:' + size + 'px;margin:' + -size / 2 + 'px 0 0 ' + -size / 2 + 'px;';
    const sv = s('svg', { viewBox: '0 0 100 100', width: size, height: size }, wrap);
    const id = 'og' + (orb.n = (orb.n || 0) + 1);
    const defs = s('defs', null, sv);
    const g = s('radialGradient', { id, cx: '38%', cy: '34%', r: '70%' }, defs);
    s('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0.32 }, g);
    s('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, g);
    const dotG = s('g', null, sv);
    const dot = s('circle', { cx: 50, cy: 50, r: 23, fill: o.fill || '#8c90f2' }, dotG);
    s('circle', { cx: 50, cy: 50, r: 23, fill: 'url(#' + id + ')' }, dotG);
    const line = s('path', { fill: 'none', stroke: o.line || '#1b1b1a', 'stroke-width': o.sw || 4.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1 }, sv);
    return {
      el: wrap, dot, line, size,
      // wt = wave time, amp = wave height, dotS = dot scale (0..1+), drawn = how much of the line is drawn
      set(wt, amp = 1.8, dotS = 1, drawn = 1) {
        A(line, 'd', orbWave(wt, amp));
        A(dotG, 'transform', 'translate(50 50) scale(' + (Math.round(dotS * 1e4) / 1e4) + ') translate(-50 -50)');
        if (drawn >= 1) { A(line, 'stroke-dasharray', 'none'); O(line, 1); }
        else if (drawn <= 0.001) O(line, 0);
        else { O(line, 1); A(line, 'stroke-dasharray', (Math.round(drawn * 1e3) / 1e3) + ' 2'); }
      },
    };
  };

  // People, from the capture (the app's own sample household).
  const PEOPLE = {};
  for (const p of D.helpers) PEOPLE[p.id] = p;
  const LANGNAME = { hi: 'Hindi', te: 'Telugu', bn: 'Bengali', or: 'Odia', ta: 'Tamil' };
  // The language names in their own script: read from the app's review cards ("Milkman · hears ...").
  const OWN = {};
  for (const c of D.reviewAfter.cards) { const l = c.split('\n'); const p = D.helpers.find((x) => x.name === l[1]); if (p) OWN[p.id] = l[2].split('hears ')[1]; }
  const NOTE = {};
  for (const n of D.notes) NOTE[n.helperId] = n;

  // An avatar disc, as in the app: the initial on the person's colour, with the small job badge. Placed by its centre.
  const avatar = (parent, id, size, o = {}) => {
    const p = PEOPLE[id];
    const el = h('div', 'av' + (o.rel ? '' : ' a'), parent);
    el.style.cssText += 'width:' + size + 'px;height:' + size + 'px;background:' + p.color + ';font-size:' + size * 0.42 + 'px;' + (o.rel ? 'position:relative;flex:none;' : 'margin:' + -size / 2 + 'px 0 0 ' + -size / 2 + 'px;');
    const grey = h('div', 'gr', el); O(grey, 0);
    h('b', null, el, p.name[0]);
    if (o.badge !== false && size >= 44) { const r = h('span', 'role', el); icon(p.role in IC ? p.role : 'user', size * 0.28, r, { sw: 2.1 }); el.badgeEl = r; }
    el.grey = grey;
    return el;
  };

  // A phone. Placed by its centre; the screen is 390 x 844 CSS px, like the captures.
  const phone = (parent) => {
    const el = h('div', 'phone a', parent);
    const screen = h('div', 'screen', el);
    const img = (name, cls) => { const i = h('img', cls || '', screen); i.src = 'assets/film/' + name + '.png'; i.decoding = 'sync'; return i; };
    const tap = (light) => { const r = h('div', 'tap a' + (light ? ' light' : ''), screen); O(r, 0); return r; };
    return { el, screen, img, tap };
  };
  // A tap: a finger-size ring that grows and fades. x, y in the coordinates of the ring's parent.
  const tapAt = (ring, t, t0, x, y, k = 1) => {
    const p = prog(t, t0, t0 + 0.55);
    if (t < t0 - 0.12 || p >= 1) { O(ring, 0); return; }
    const pre = E.outCubic(prog(t, t0 - 0.12, t0));
    P(ring, x, y, k * (t < t0 ? lerp(0.5, 0.62, pre) : lerp(0.62, 1.5, E.outQuint(p))));
    O(ring, t < t0 ? pre * 0.9 : 0.9 * (1 - E.inOutCubic(p)));
  };
  // The dip a pressed thing makes: 1 -> k -> 1 around t0.
  const press = (t, t0, k = 0.94) => { const a = E.outCubic(prog(t, t0 - 0.1, t0)), b = E.outBack(prog(t, t0, t0 + 0.4), 2.2); return t < t0 ? lerp(1, k, a) : lerp(k, 1, b); };

  // The handwritten wordmark (Caveat, as the app's welcome screen): the outline is drawn, then the ink fills in from the left.
  const wordmark = (parent, size, color) => {
    const wd = size * 2.25, ht = size * 1.2;
    const wrap = h('div', 'a', parent);
    const sv = s('svg', { viewBox: '0 0 ' + wd + ' ' + ht, width: wd, height: ht }, wrap);
    const id = 'wm' + (wordmark.n = (wordmark.n || 0) + 1);
    const cp = s('clipPath', { id }, s('defs', null, sv));
    const clip = s('rect', { x: -20, y: -20, width: 0, height: ht + 40 }, cp);
    const attrs = { x: 4, y: size * 0.86, class: 'hand', 'font-size': size };
    const stroke = s('text', { ...attrs, fill: 'none', stroke: color, 'stroke-width': size * 0.018, 'stroke-linejoin': 'round', 'stroke-dasharray': size * 13 }, sv); stroke.textContent = 'Unisay';
    const fill = s('text', { ...attrs, fill: color, 'clip-path': 'url(#' + id + ')' }, sv); fill.textContent = 'Unisay';
    const under = s('path', { d: `M${size * 0.1} ${size * 1.06} C ${size * 0.6} ${size * 0.98}, ${size * 1.3} ${size * 1.14}, ${size * 1.95} ${size * 1.02}`, fill: 'none', stroke: '#5a60d8', 'stroke-width': size * 0.05, 'stroke-linecap': 'round', pathLength: 1 }, sv);
    return {
      el: wrap, w: wd, h: ht, tw: 4 + fill.getComputedTextLength(),
      // p: 0..1 writing, u: 0..1 underline
      set(p, u = 0) {
        const pen = E.inOutCubic(clamp(p));
        A(stroke, 'stroke-dashoffset', n2(size * 13 * (1 - E.outCubic(clamp(p * 1.15)))));
        A(clip, 'width', n2((wd + 40) * pen));
        O(stroke, p <= 0 ? 0 : 1 - E.inCubic(prog(p, 0.8, 1)));
        O(fill, p <= 0 ? 0 : 1);
        if (u <= 0.001) O(under, 0); else { O(under, 1); A(under, 'stroke-dasharray', n2(u) + ' 2'); }
      },
    };
  };

  // Voice-note bars (a short waveform beside a play button). Fixed heights from a seed.
  const bars = (parent, n, w, hgt, color, seed = 7) => {
    const sv = s('svg', { width: w, height: hgt, viewBox: `0 0 ${w} ${hgt}` }, parent);
    const r = window.U.rng(seed), list = [];
    const bw = w / (n * 1.6);
    for (let i = 0; i < n; i++) {
      const hh = hgt * (0.25 + 0.75 * Math.abs(Math.sin(i * 0.9 + seed) * 0.6 + r() * 0.4));
      list.push(s('rect', { x: n2(i * (w / n)), y: n2((hgt - hh) / 2), width: n2(bw), height: n2(hh), rx: n2(bw / 2), fill: color }, sv));
    }
    sv.list = list;
    return sv;
  };

  window.PARTS = { icon, iconHTML, orb, avatar, phone, tapAt, press, wordmark, bars, PEOPLE, LANGNAME, OWN, NOTE, IC, WA };
})();
