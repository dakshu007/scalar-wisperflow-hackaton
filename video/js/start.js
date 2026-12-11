// Loads the fonts, builds the scenes, waits for every picture, then shows the first frame.
// ?play runs a simple real-time preview that only calls FILM.seek(); ?t=42.5 shows one moment;
// ?smooth draws it the way the renderer does (slower in a live preview).
(function () {
  const F = window.FILM;
  const q = new URLSearchParams(location.search);
  F.ready = (async () => {
    const fonts = [
      ['400 40px "GS"', 'Unisay ₹'], ['500 40px "GS"', 'Unisay ₹'], ['600 40px "GS"', 'Unisay ₹'],
      ['500 40px "Noto Deva"', 'शुक्रवार'], ['500 40px "Noto Beng"', 'শুক্রবার'], ['500 40px "Noto Orya"', 'ଓଡ଼ିଆ'],
      ['500 40px "Noto Taml"', 'தமிழ்'], ['500 40px "Noto Telu"', 'తెలుగు'], ['700 40px "Caveat"', 'Unisay'],
    ];
    const loaded = await Promise.all(fonts.map(([f, s]) => document.fonts.load(f, s)));
    loaded.forEach((l, i) => { if (!l.length) throw new Error('font did not load: ' + fonts[i][0]); });
    await document.fonts.ready;
    F.build();
    await Promise.all([...document.images].map((im) => im.decode().catch(() => { throw new Error('picture did not load: ' + im.src); })));
    F.fitWindow();
    if (q.has('smooth')) F.setSmooth(true);
    F.seek(Number(q.get('t')) || 0);
    return true;
  })();
  F.ready.catch((e) => { document.title = 'FILM ERROR'; console.error(e); });
  addEventListener('resize', () => F.fitWindow());
  if (q.has('play')) {
    F.ready.then(() => {
      const t0 = performance.now() - (Number(q.get('t')) || 0) * 1000;
      const loop = (n) => { F.seek(((n - t0) / 1000) % F.duration); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
  }
})();
