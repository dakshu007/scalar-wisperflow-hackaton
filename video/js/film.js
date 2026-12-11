// The film's clock and stage. window.FILM = { duration, ready, seek(t), timeline }.
// seek(t) sets every element from t alone: seek(a) then seek(b) gives the same picture as seek(b).
(function () {
  const { h, P, O, C, prog, lerp, E, n2 } = window.U;
  const fit = document.getElementById('fit');
  const layers = { bg: document.getElementById('bg'), world: document.getElementById('world'), hud: document.getElementById('hud') };
  const DURATION = 117.8;

  // The scenes, as the storyboard numbers them (also written to timeline.json for the music).
  const SCENES = [
    { name: '1. Cold open - one voice, five notes', start: 0, end: 6, accent: true },
    { name: '2. Today - call after call', start: 6, end: 13.4, accent: false },
    { name: '3. The line', start: 13.4, end: 19.4, accent: true },
    { name: '4. Chapter 1 - Speak once', start: 19.4, end: 29, accent: false },
    { name: '5. Chapter 2 - Split by person', start: 29, end: 39.6, accent: true },
    { name: '6. Chapter 3 - Unisay noticed, and the receipt', start: 39.6, end: 50, accent: true },
    { name: '7. Chapter 4 - Sent on WhatsApp', start: 50, end: 55.8, accent: false },
    { name: '8. Chapter 5 - Heard in her language', start: 55.8, end: 62.8, accent: true },
    { name: '9. Chapter 6 - Answered in her voice', start: 62.8, end: 70.6, accent: false },
    { name: '10. Chapter 7 - The books write themselves', start: 70.6, end: 79.2, accent: true },
    { name: '11. Ask your home', start: 79.2, end: 85.4, accent: false },
    { name: '12. Also inside', start: 85.4, end: 91.8, accent: false },
    { name: '13. Why it is different', start: 91.8, end: 103.4, accent: true },
    { name: '14. Proof', start: 103.4, end: 111.4, accent: false },
    { name: '15. End card', start: 111.4, end: 117.8, accent: true },
  ];
  // Moments the music can land on. kind: tap (a finger tap), land (something arrives), swell (a longer lift), tick (a small count).
  const HITS = [];
  const hit = (t, kind, what) => { HITS.push({ t: Math.round(t * 1000) / 1000, kind, what }); };

  // Actors: a layer with a build step and an update(t). An actor is only painted inside its own time window.
  const actors = [];
  const add = (name, from, to, build, layer = 'world') => { actors.push({ name, from, to, build, layer, on: null, root: null, update: null }); };

  // The camera: a slow push or drift on the whole world, so nothing sits perfectly still.
  // Each row: [from, to, scale0, scale1, x0, x1, y0, y1]
  const CAM = [
    [0, 6, 1.0, 1.03, 0, 0, 0, 0],
    [6, 13.4, 1.03, 1.035, 0, -34, 0, 0],
    [13.4, 14.0, 1.035, 1.0, -34, 0, 0, 0],
    [14.0, 19.0, 1.0, 1.03, 0, 0, 0, 0],
    [19.0, 19.9, 1.03, 1.0, 0, 0, 0, 0],
    [19.9, 28.2, 1.0, 1.025, 0, -14, 0, 0],
    [28.2, 29.0, 1.025, 1.0, -14, 0, 0, 0],
    [29.0, 39.6, 1.0, 1.0, 0, -26, 0, 0],
    [39.6, 40.4, 1.0, 1.0, -26, 0, 0, 0],
    [40.4, 44.6, 1.0, 1.03, 0, -10, 0, -8],
    [44.6, 45.6, 1.03, 1.0, -10, 0, -8, 0],
    [45.6, 50.6, 1.0, 1.012, 0, 0, 0, 0],
    [50.6, 51.5, 1.012, 0.93, 0, 0, 0, 0],
    [51.5, 54.6, 0.93, 0.94, 0, 0, 0, 0],
    [54.6, 56.2, 0.94, 1.0, 0, 0, 0, 0],
    [56.2, 62.8, 1.0, 1.02, 0, -12, 0, 0],
    [62.8, 64.6, 1.02, 1.0, -12, 0, 0, 0],
    [64.6, 70.6, 1.0, 1.015, 0, 8, 0, 0],
    [70.6, 71.6, 1.015, 1.0, 8, 0, 0, 0],
    [71.6, 79.2, 1.0, 1.03, 0, -22, 0, 0],
    [79.2, 79.9, 1.03, 1.0, -22, 0, 0, 0],
    [79.9, 85.0, 1.0, 1.02, 0, 0, 0, 0],
    [85.0, 85.6, 1.02, 1.0, 0, 20, 0, 0],
    [85.6, 91.3, 1.0, 1.0, 20, -20, 0, 0],
    [91.3, 92.0, 1.0, 1.0, -20, 0, 0, 0],
    [92.0, 103.0, 1.0, 1.025, 0, 0, 0, 0],
    [103.0, 103.6, 1.025, 1.0, 0, 0, 0, 10],
    [103.6, 110.9, 1.0, 1.0, 0, 0, 10, -12],
    [110.9, 111.5, 1.0, 1.0, 0, 0, -12, 0],
    [111.5, DURATION, 1.0, 1.01, 0, 0, 0, 0],
  ];
  // Every row must start where the row before it ended, or the whole picture jumps in one frame.
  CAM.forEach((k, i) => {
    const b = CAM[i - 1];
    if (i && (b[1] !== k[0] || b[3] !== k[2] || b[5] !== k[4] || b[7] !== k[6])) throw new Error('camera rows do not meet at ' + k[0] + ' s');
  });
  if (CAM[0][0] !== 0 || CAM[CAM.length - 1][1] !== DURATION) throw new Error('the camera does not cover the whole film');
  const camera = (t) => {
    for (const k of CAM) {
      if (t >= k[0] && t <= k[1]) {
        const long = k[1] - k[0] > 2.5;
        const p = (long ? E.inOutSine : E.inOutCubic)(prog(t, k[0], k[1]));
        // Pushes are kept gentle and start a little wide, so text set on the 96 px margin stays on it.
        const sc = lerp(k[2], k[3], p);
        return [0.985 * (sc > 1 ? 1 + (sc - 1) * 0.5 : sc), lerp(k[4], k[5], p) * 0.4, lerp(k[6], k[7], p)];
      }
    }
    return [0.985, 0, 0];
  };

  let built = false;
  const build = () => {
    for (const a of actors) {
      a.root = h('div', 'layer', layers[a.layer]);
      a.root.dataset.actor = a.name;
      a.update = a.build(a.root) || (() => {});
    }
    built = true;
  };

  // Render mode. Every moving thing gets its own layer (film.css, ".smooth"), so the renderer can place it between pixels:
  // without this, text in a slow drift steps one whole pixel at a time. A layer keeps the sharpness it was first drawn with,
  // so the layers are thrown away and rebuilt for every frame: the picture stays a pure function of t (and of nothing before it).
  let smooth = false;
  const setSmooth = (on) => { smooth = !!on; document.documentElement.classList.toggle('smooth', smooth); if (now >= 0) seek(now); };
  let now = -1;
  const seek = (t) => {
    if (!built) return;
    t = Math.min(DURATION, Math.max(0, +t || 0));
    now = t;
    const [s, x, y] = camera(t);
    const v = 'translate(' + n2(x) + 'px,' + n2(y) + 'px) scale(' + (Math.round(s * 1e5) / 1e5) + ')';
    if (layers.world._t !== v) { layers.world._t = v; layers.world.style.transform = v; }
    for (const a of actors) {
      const on = t >= a.from && (t < a.to || (a.to >= DURATION && t <= DURATION));
      if (on !== a.on) { a.on = on; a.root.style.display = on ? '' : 'none'; }
      if (on) a.update(t);
    }
    if (smooth) { fit.style.display = 'none'; void fit.offsetHeight; fit.style.display = ''; void fit.offsetHeight; }
  };

  const fitWindow = () => {
    const k = Math.min(innerWidth / 1920, innerHeight / 1080);
    fit.style.transform = 'translate(' + (innerWidth - 1920 * k) / 2 + 'px,' + (innerHeight - 1080 * k) / 2 + 'px) scale(' + k + ')';
  };

  window.FILM = { duration: DURATION, scenes: SCENES, hits: HITS, hit, add, seek, setSmooth, build, fitWindow, layers, get now() { return now; }, ready: null,
    get timeline() { return { duration: DURATION, fps: 120, frames: Math.round(DURATION * 120), scenes: SCENES, hits: HITS.slice().sort((a, b) => a.t - b.t) }; } };
})();
