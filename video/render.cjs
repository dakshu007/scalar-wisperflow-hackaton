#!/usr/bin/env node
// Renders film.html frame by frame to a video. No frames are written to disk: each one goes from the browser
// straight into an ffmpeg process.
//
//   node video/render.cjs --draft                         960 x 540, 30 fps, quick look
//   node video/render.cjs --width 3840 --height 2160 --fps 120 --out video/out/Unisay-Film-4k120.mp4
//   node video/render.cjs --width 1920 --height 1080 --fps 60  --out video/out/Unisay-Film-1080p60.mp4
//   node video/render.cjs --still 42.5 --width 3840 --height 2160 --out video/out/still.png
//   node video/render.cjs --timeline                      writes video/timeline.json from the film itself
//
// Options: --width --height --fps --from <s> --to <s> --out <file> --workers <n> --crf <n> --codec h264|hevc
//          --preset <x264 preset> --audio <file> --still <s> --jpeg <quality> --draft --timeline --plain
//
// Every frame is drawn in the film's "smooth" mode: moving things are placed between pixels, so slow drifts glide
// instead of stepping a whole pixel at a time, and the layers are rebuilt for each frame, so a frame never depends on
// the frames drawn before it (the segments of the workers join without a seam). --plain turns this off (about a
// quarter faster, slightly crisper edges on a single still, but slow drifts step).
const fs = require('fs'); const path = require('path'); const http = require('http'); const os = require('os');
const { spawn, spawnSync } = require('child_process');
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf('--' + name); if (i < 0) return dflt; const v = args[i + 1]; return v === undefined || v.startsWith('--') ? true : v; };
const has = (name) => args.includes('--' + name);
const draft = has('draft');
const W = Number(opt('width', draft ? 960 : 1920)), H = Number(opt('height', draft ? 540 : 1080));
const FPS = Number(opt('fps', draft ? 30 : 60));
const CODEC = String(opt('codec', 'h264'));
const CRF = Number(opt('crf', draft ? 23 : CODEC === 'hevc' ? 18 : 16));
const PRESET = String(opt('preset', draft ? 'veryfast' : 'medium'));
const JPEG = opt('jpeg', null);
const AUDIO = opt('audio', null);
const STILL = opt('still', null);
const SMOOTH = !has('plain');
const HERE = __dirname; const ROOT = path.resolve(HERE, '..');
const OUT = path.resolve(String(opt('out', STILL !== null ? path.join(HERE, 'out', 'still.png') : path.join(HERE, 'out', draft ? 'draft.mp4' : `Unisay-Film-${W}x${H}-${FPS}.mp4`))));
if (Math.abs(W / H - 16 / 9) > 0.001) { console.error('The film is 16:9: --width and --height must keep that shape.'); process.exit(2); }
if (!['h264', 'hevc'].includes(CODEC)) { console.error('--codec must be h264 or hevc'); process.exit(2); }

// A small file server for the repo folder (the film reads its fonts from node_modules and its pictures from video/assets).
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const serve = () => new Promise((resolve) => {
  const srv = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  srv.listen(0, '127.0.0.1', () => resolve(srv));
});

// One browser page showing the film at the wanted size. The stage is 1920 x 1080 CSS px and the page scales it to its
// window, so the window is simply made as large as the picture (3840 x 2160 for 4K): every frame is drawn at full size.
const openPage = async (browser, url) => {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url, { waitUntil: 'load' });
  try { await page.evaluate(() => window.FILM.ready); } catch (e) { throw new Error('The film did not load: ' + e.message + '\n' + errors.join('\n')); }
  if (errors.length) throw new Error('The film page reported errors:\n' + errors.join('\n'));
  await page.evaluate((on) => window.FILM.setSmooth(on), SMOOTH);
  const cdp = await ctx.newCDPSession(page);
  let checked = false;
  const shot = async (t) => {
    await page.evaluate((t) => { window.FILM.seek(t); }, t);
    const r = await cdp.send('Page.captureScreenshot', JPEG ? { format: 'jpeg', quality: Number(JPEG), optimizeForSpeed: true } : { format: 'png', optimizeForSpeed: true });
    const buf = Buffer.from(r.data, 'base64');
    if (!checked) {          // the first frame must really be W x H
      checked = true;
      const got = JPEG ? null : [buf.readUInt32BE(16), buf.readUInt32BE(20)];
      if (got && (got[0] !== W || got[1] !== H)) throw new Error(`the browser gave a ${got[0]} x ${got[1]} frame, not ${W} x ${H}`);
    }
    return buf;
  };
  return { page, ctx, shot, errors };
};

const encoderArgs = (file) => {
  const gop = Math.round(FPS);            // one key frame a second, closed, so the segments join cleanly
  const common = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', JPEG ? 'mjpeg' : 'png', '-i', '-',
    '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
    '-r', String(FPS), '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-video_track_timescale', String(FPS * 256), '-an'];
  if (CODEC === 'hevc') return [...common, '-c:v', 'libx265', '-preset', PRESET, '-crf', String(CRF), '-tag:v', 'hvc1', '-x265-params', `keyint=${gop}:min-keyint=${gop}:scenecut=0:open-gop=0:log-level=error`, file];
  return [...common, '-c:v', 'libx264', '-preset', PRESET, '-crf', String(CRF), '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0', '-flags', '+cgop', '-bf', '2', file];
};

const countFrames = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  return Number(String(r.stdout).trim());
};

(async () => {
  const srv = await serve();
  const url = `http://127.0.0.1:${srv.address().port}/video/film.html`;
  const browser = await chromium.launch({ args: ['--disable-gpu', '--force-color-profile=srgb', '--disable-lcd-text', '--font-render-hinting=none', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', ...(process.env.FILM_CHROME_ARGS ? process.env.FILM_CHROME_ARGS.split(' ') : [])] });
  const done = async (code) => { await browser.close().catch(() => {}); srv.close(); process.exit(code); };
  fs.mkdirSync(path.dirname(OUT), { recursive: true });

  if (has('timeline')) {
    const { page } = await openPage(browser, url);
    const tl = await page.evaluate(() => window.FILM.timeline);
    const file = path.join(HERE, 'timeline.json');
    fs.writeFileSync(file, JSON.stringify(tl, null, 1) + '\n');
    console.log(`timeline: ${tl.scenes.length} scenes, ${tl.hits.length} hits, ${tl.duration} s -> ${file}`);
    return done(0);
  }

  if (STILL !== null) {
    const { shot } = await openPage(browser, url);
    fs.writeFileSync(OUT, await shot(Number(STILL)));
    console.log(`still at ${STILL} s, ${W} x ${H} -> ${OUT}`);
    return done(0);
  }

  const probe = await openPage(browser, url);
  const duration = await probe.page.evaluate(() => window.FILM.duration);
  await probe.ctx.close();
  const from = Number(opt('from', 0)), to = Math.min(duration, Number(opt('to', duration)));
  const first = Math.round(from * FPS), last = Math.round(to * FPS);        // frames first .. last - 1
  const total = last - first;
  if (total <= 0) { console.error('Nothing to render: --from must be before --to.'); return done(2); }
  const workers = Math.max(1, Math.min(Number(opt('workers', Math.max(1, Math.min(3, os.cpus().length - 1)))), total));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'unisay-film-'));
  console.log(`rendering ${total} frames (${from} s to ${to} s) at ${W} x ${H}, ${FPS} fps, ${CODEC} crf ${CRF}, ${workers} worker${workers > 1 ? 's' : ''}, ${JPEG ? 'jpeg ' + JPEG : 'png'} frames`);

  const per = Math.ceil(total / workers);
  const segs = [];
  for (let i = 0; i < workers; i++) { const a = first + i * per, b = Math.min(last, a + per); if (b > a) segs.push({ i, a, b, file: path.join(tmp, `seg-${String(i).padStart(3, '0')}.mp4`), n: 0 }); }
  let made = 0; const t0 = Date.now();
  const tick = setInterval(() => {
    const el = (Date.now() - t0) / 1000, rate = made / Math.max(el, 0.001), eta = rate > 0 ? (total - made) / rate : 0;
    process.stdout.write(`  ${made} / ${total} frames  ${rate.toFixed(2)} fps  ETA ${Math.floor(eta / 60)} min ${String(Math.round(eta % 60)).padStart(2, '0')} s\n`);
  }, Number(opt('progress', 5)) * 1000);

  const run = async (seg) => {
    const { shot, ctx } = await openPage(browser, url);
    const ff = spawn('ffmpeg', encoderArgs(seg.file), { stdio: ['pipe', 'inherit', 'inherit'] });
    let ffErr = null; ff.on('error', (e) => { ffErr = e; }); ff.stdin.on('error', (e) => { ffErr = e; });
    const closed = new Promise((res) => ff.on('close', (code) => res(code)));
    for (let f = seg.a; f < seg.b; f++) {
      if (ffErr) throw new Error('ffmpeg stopped: ' + ffErr.message);
      const buf = await shot(f / FPS);
      if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
      seg.n++; made++;
    }
    ff.stdin.end();
    const code = await closed;
    await ctx.close();
    if (code !== 0) throw new Error(`ffmpeg ended with code ${code} on segment ${seg.i}`);
  };
  try {
    await Promise.all(segs.map(run));
  } catch (e) { clearInterval(tick); console.error('RENDER FAILED: ' + e.message); return done(1); }
  clearInterval(tick);
  const secs = (Date.now() - t0) / 1000;
  console.log(`  ${made} / ${total} frames in ${secs.toFixed(1)} s (${(made / secs).toFixed(2)} fps)`);

  // Every segment must hold exactly the frames it was given.
  for (const seg of segs) {
    const got = countFrames(seg.file), want = seg.b - seg.a;
    if (got !== want) { console.error(`RENDER FAILED: segment ${seg.i} has ${got} frames, expected ${want} (${seg.file})`); return done(1); }
  }
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, segs.map((sg) => `file '${sg.file.replace(/'/g, "'\\''")}'`).join('\n') + '\n');
  const join = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list];
  // the music is cut to the same stretch of the film as the picture
  if (AUDIO) join.push('-ss', (first / FPS).toFixed(4), '-i', path.resolve(String(AUDIO)), '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '256k', '-t', (total / FPS).toFixed(4));
  else join.push('-c', 'copy');
  if (CODEC === 'hevc') join.push('-tag:v', 'hvc1');
  join.push('-movflags', '+faststart', OUT);
  const j = spawnSync('ffmpeg', join, { stdio: 'inherit' });
  if (j.status !== 0) { console.error('RENDER FAILED: could not join the segments'); return done(1); }
  const got = countFrames(OUT);
  if (got !== total) { console.error(`RENDER FAILED: the joined film has ${got} frames, expected ${total}`); return done(1); }
  fs.rmSync(tmp, { recursive: true, force: true });
  const mb = fs.statSync(OUT).size / 1e6;
  console.log(`done: ${OUT}  ${got} frames, ${(got / FPS).toFixed(3)} s, ${mb.toFixed(1)} MB`);
  return done(0);
})().catch((e) => { console.error('RENDER FAILED: ' + (e && e.stack || e)); process.exit(1); });
