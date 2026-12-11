#!/usr/bin/env python3
"""
Unisay film - measure the music bed. Nobody can listen in a cloud session, so everything is a number
or a picture: loudness and true peak (ffmpeg ebur128), DC offset / peak / crest factor (ffmpeg astats),
exact length, clipping, clicks (jumps in the wave that do not belong to the sound around them),
the shape of the energy scene by scene, the two breaths, the ring-out, the stereo picture, the
spectrum, and the strongest pitches in every bar against the notes that were written.

    python3 video/music.py          # first: makes music.wav, music.m4a, music_map.json
    python3 video/music_check.py    # then: prints the report, writes music-spectrum.png, music-spectrum-linear.png, music-wave.png

Exit code 0 when every check passes, 1 when one fails.
"""
import json
import math
import os
import re
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
WAV = os.path.join(HERE, 'music.wav')
M4A = os.path.join(HERE, 'music.m4a')
NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
FAILS = []


def check(ok, text):
    print(('  ok    ' if ok else '  FAIL  ') + text)
    if not ok:
        FAILS.append(text)


def name(m):
    return '%s%d' % (NAMES[int(m) % 12], int(m) // 12 - 1)


def db(x):
    return 20 * math.log10(max(float(x), 1e-12))


def run(args):
    r = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    return r.stdout


def read_wav(path):
    with wave.open(path, 'rb') as w:
        ch, width, sr, n = w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()
        raw = np.frombuffer(w.readframes(n), dtype=np.uint8)
    assert width == 3, 'expected 24-bit'
    a = raw.reshape(-1, 3).astype(np.int32)
    v = a[:, 0] | (a[:, 1] << 8) | (a[:, 2] << 16)
    v = np.where(v >= 1 << 23, v - (1 << 24), v)
    return (v.reshape(-1, ch).T / float(1 << 23)), sr, width * 8, v.reshape(-1, ch).T


def ebur128(path):
    out = run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'])
    tail = out[out.rfind('Summary:'):]
    g = lambda pat: float(re.search(pat, tail).group(1))
    return dict(I=g(r'I:\s+(-?[\d.]+) LUFS'), LRA=g(r'LRA:\s+(-?[\d.]+) LU'), TP=g(r'Peak:\s+(-?[\d.]+) dBFS'))


def astats(path):
    out = run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'astats', '-f', 'null', '-'])
    res = {'Crest factor (left, right)': re.findall(r'\] Crest factor: *(-?[\d.]+)', out)}
    out = out[out.rfind('] Overall'):]
    for key in ('DC offset', 'Peak level dB', 'RMS level dB', 'RMS peak dB', 'Flat factor', 'Peak count',
                'Number of samples', 'Number of NaNs', 'Number of Infs', 'Number of denormals'):
        m = re.search(r'\] ' + re.escape(key) + r': *(-?[\d.einfa+-]+)', out)
        if m:
            res[key] = m.group(1)
    return res


def probe(path):
    out = run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries',
               'stream=codec_name,sample_rate,channels,bits_per_raw_sample,bit_rate,duration:format=duration', '-of', 'json', path])
    j = json.loads(out)
    s = j['streams'][0]
    s['format_duration'] = j['format']['duration']
    return s


def click_scan(x, sr, ratio=14.0, floor=0.004, keep=40):
    """A click is a jump that the sound around it cannot explain. Music made of smooth tones almost vanishes
    in its 4th difference; a click does not. Each sample of the 4th difference is compared with the usual
    size of its neighbourhood (the median over 5 ms blocks, and the largest of the blocks 10 ms either side,
    so that the start of a shaker is judged against the shaker and not against the quiet before it)."""
    hits = []
    worst = 0.0
    blk = 256
    for ch in x:
        d = np.diff(ch, 4)
        nb = len(d) // blk
        med = np.median(np.abs(d[:nb * blk]).reshape(nb, blk), axis=1)
        pad = np.concatenate([[med[0]] * 2, med, [med[-1]] * 2])
        scale = np.lib.stride_tricks.sliding_window_view(pad, 5).max(axis=1)
        scale = np.maximum(np.repeat(scale, blk), 1e-7)
        a = np.abs(d[:nb * blk])
        r = a / scale
        big = a > floor
        if big.any():
            worst = max(worst, float(r[big].max()))
        idx = np.nonzero(big & (r > ratio))[0]
        hits += [((i + 2) / sr, float(d[i]), float(r[i])) for i in idx[:keep]]
    return hits, worst


def k_weight(x, sr):
    n = x.shape[-1]
    w = 2 * np.pi * np.fft.rfftfreq(n, 1.0)
    z1, z2 = np.exp(-1j * w), np.exp(-2j * w)
    shelf = (1.53512485958697 - 2.69169618940638 * z1 + 1.19839281085285 * z2) / \
            (1.0 - 1.69065929318241 * z1 + 0.73248077421585 * z2)
    high = (1.0 - 2.0 * z1 + z2) / (1.0 - 1.99004745483398 * z1 + 0.99007225036621 * z2)
    return np.fft.irfft(np.fft.rfft(x, axis=-1) * shelf * high, n, axis=-1)


def main():
    sys.path.insert(0, HERE)
    with open(os.path.join(HERE, 'timeline.json'), encoding='utf-8') as fh:
        tl = json.load(fh)
    with open(os.path.join(HERE, 'music_map.json'), encoding='utf-8') as fh:
        mp = json.load(fh)
    scenes = tl['scenes']
    film = float(scenes[-1]['end'])

    x, sr, bits, ints = read_wav(WAV)
    n = x.shape[1]
    mono = x.mean(axis=0)
    print('== file')
    check(sr == 48000 and x.shape[0] == 2 and bits == 24, 'music.wav is %d Hz, %d channels, %d-bit' % (sr, x.shape[0], bits))
    check(n == round(film * sr), 'length %d samples = %.6f s, the film is %.3f s' % (n, n / sr, film))
    pm = probe(M4A)
    d_m4a = float(pm.get('duration') or pm['format_duration'])
    check(pm['codec_name'] == 'aac' and abs(d_m4a - film) < 0.03,
          'music.m4a is %s, %s Hz, %s kb/s, %.3f s' % (pm['codec_name'], pm['sample_rate'], round(int(pm.get('bit_rate', 0)) / 1000), d_m4a))

    print('== loudness and peaks (ffmpeg ebur128, peak=true)')
    e = ebur128(WAV)
    check(abs(e['I'] + 16.0) <= 0.5, 'wav integrated loudness %.1f LUFS (target -16)' % e['I'])
    check(e['TP'] <= -1.5, 'wav true peak %.1f dBTP (limit -1.5)' % e['TP'])
    print('        loudness range %.1f LU' % e['LRA'])
    e2 = ebur128(M4A)
    check(abs(e2['I'] + 16.0) <= 0.5, 'm4a integrated loudness %.1f LUFS' % e2['I'])
    check(e2['TP'] <= -1.5, 'm4a true peak %.1f dBTP (after the AAC encoder)' % e2['TP'])

    print('== ffmpeg astats')
    a = astats(WAV)
    print('        ' + ', '.join('%s %s' % (k, v) for k, v in a.items()))
    check(abs(float(a['DC offset'])) < 1e-4, 'DC offset %s' % a['DC offset'])
    check(float(a['Peak level dB']) <= -1.5, 'sample peak %s dBFS' % a['Peak level dB'])
    crest = [float(v) for v in a['Crest factor (left, right)']]
    crest_db = [20 * math.log10(v) for v in crest]
    check(len(crest) == 2 and all(9.0 <= v <= 20.0 for v in crest_db),
          'crest factor %.2f and %.2f (%.1f and %.1f dB): not squashed, not spiky' % (crest[0], crest[1], crest_db[0], crest_db[1]))
    check(a.get('Number of NaNs', '0') in ('0', '0.000000') and a.get('Number of Infs', '0') in ('0', '0.000000'), 'no NaN, no Inf')

    print('== clipping and clicks (numpy, on the 24-bit samples)')
    full = (1 << 23) - 1
    clipped = int((np.abs(ints) >= full).sum())
    check(clipped == 0, 'samples at full scale: %d' % clipped)
    runs = 0
    for ch in ints:
        d0 = np.diff(ch) == 0
        same = d0[:-2] & d0[1:-1] & d0[2:] & (np.abs(ch[3:]) > (1 << 20))
        runs += int(same.sum())
    check(runs == 0, 'flat tops (4 equal samples in a row above -18 dBFS): %d' % runs)
    # the largest steps between two samples must sit inside a struck note that was written (mallet, chime, shaker, tok ...):
    # a large step anywhere else would be a fault
    dd = np.abs(np.diff(x, axis=1)).max(axis=0)
    top = np.argsort(dd)[-300:]
    struck_t = np.array([ev['t'] for ev in mp['notes'] if ev['voice'] in ('shaker', 'tok', 'pluck', 'chime', 'tap', 'dull', 'thump')])
    stray = [i / sr for i in top if not np.any((i / sr - struck_t > -0.002) & (i / sr - struck_t < 0.30))]
    check(not stray, 'the 300 largest steps between two samples (up to %.3f of full scale) all sit inside a written struck note'
          % float(dd.max()) + ('' if not stray else '; strays at ' + ', '.join('%.3f s' % t for t in stray[:5])))
    hits, worst = click_scan(x, sr)
    check(not hits, 'click scan: %d suspects; the sharpest jump is %.1f times its surroundings (limit 14)' % (len(hits), worst))
    for t, d, r in hits[:8]:
        print('          suspect at %.4f s: jump %.4f, %.1f times its surroundings' % (t, d, r))
    # prove that the scan can see a click: add 200 small steps to a copy and count how many it finds. A step of
    # size s makes a 4th difference of about 3 s, so the scan can only see it where the sound around it is smooth
    # enough (3 s above the limit times the local size: an "open" place). Inside a shaker or a struck note it is
    # masked, there and to the ear. The check: every click in an open place is found, and most places are open.
    # (The first version planted 25 and asked for 22: with so few, the result moved with the film's length.)
    blk = 256
    d0 = np.diff(x[0], 4)
    nb = len(d0) // blk
    med = np.median(np.abs(d0[:nb * blk]).reshape(nb, blk), axis=1)
    pad = np.concatenate([[med[0]] * 2, med, [med[-1]] * 2])
    scale = np.repeat(np.lib.stride_tricks.sliding_window_view(pad, 5).max(axis=1), blk)
    rng = np.random.default_rng(7)
    for size in (0.02, 0.01, 0.005):
        y = x.copy()
        where = np.sort(rng.choice(np.arange(sr, n - 3 * sr, 4800), 200, replace=False) + rng.integers(0, 4800, 200))
        for w in where:
            y[0, w:w + 200] += size * np.exp(-np.arange(200) / 40.0)
        found, _ = click_scan(y[:1], sr, keep=10 ** 6)
        ft = np.array([t for t, _, _ in found]) if found else np.zeros(0)
        got = np.array([bool(np.any(np.abs(ft - w / sr) < 0.002)) for w in where])
        opn = np.array([3 * size > 14.0 * scale[min(w, len(scale) - 1)] for w in where])
        print('        self-test: 200 clicks of %.0f dBFS added at random places: %d places are open, the scan finds %d of them (and %d of the masked ones)'
              % (db(size), int(opn.sum()), int((got & opn).sum()), int((got & ~opn).sum())))
        if size == 0.02:
            check(bool((got | ~opn).all()) and opn.sum() >= 150,
                  'the click scan sees every click of %.0f dBFS that is not inside a shaker or a struck note (%d of %d; %d of 200 places are open)'
                  % (db(size), int((got & opn).sum()), int(opn.sum()), int(opn.sum())))

    print('== shape: loudness scene by scene (K-weighted, LUFS-like, no gate; bars are 1 dB each from -30)')
    blk = int(0.1 * sr)
    xk = k_weight(x, sr)
    p100 = (xk[:, :n // blk * blk] ** 2).reshape(2, -1, blk).mean(axis=2).sum(axis=0) * 10 ** (-0.0691)
    l100 = 10 * np.log10(np.maximum(p100, 1e-14))
    t100 = (np.arange(len(l100)) + 0.5) * 0.1
    lv = {}
    for s in scenes:
        sel = (t100 >= s['start']) & (t100 < s['end'])
        lv[s['name']] = 10 * math.log10(p100[sel].mean())
        print('        %6.1f - %6.1f  %6.1f dB  %s %s' % (s['start'], s['end'], lv[s['name']],
                                                          '#' * max(0, int(round(lv[s['name']] + 30))), s['name']))
    L = [lv[s['name']] for s in scenes]
    check(L[1] < L[0] and L[1] < L[2] - 3, 'scene 2 (the problem) is quieter than the open and at least 3 dB under the title')
    check(L[7] > max(L[3:7]) and L[7] > L[8], 'scene 8 (heard in her language) is louder than the four chapters before it and the one after')
    check(L[14] > -40, 'the end card is not empty')

    def window_db(a, b):
        sel = (t100 >= a) & (t100 < b)
        return 10 * math.log10(max(p100[sel].mean(), 1e-14))

    held = window_db(scenes[12]['start'] + 0.4, scenes[12]['start'] + 6.5)
    check(held < L[11] - 3, 'scene 13 (why it is different) starts held back: %.1f dB against %.1f dB in the scene before' % (held, L[11]))
    hero_t = [b['t'] for b in mp['bars'] if b['section'] == 'hero'][0]
    lift_t = [b['t'] for b in mp['bars'] if b['section'] == 'lift'][0]
    end_t = [b['t'] for b in mp['bars'] if b['section'] == 'end'][0]
    title_t = [b['t'] for b in mp['bars'] if b['section'] == 'title'][0]
    for label, t0 in (('title', title_t), ('hero moment', hero_t), ('"Unisay is the conversation"', lift_t), ('end card', end_t)):
        before, after = window_db(t0 - 2.0, t0), window_db(t0, t0 + 2.0)
        check(after > before + 1.5, 'lift at the %s (%.2f s): %.1f dB in the 2 s before, %.1f dB in the 2 s after' % (label, t0, before, after))

    print('== the two breaths and the ring-out')
    for label, t0 in (('before the title', title_t), ('before "Unisay is the conversation"', lift_t)):
        quiet = window_db(t0 - 0.4, t0 - 0.05)
        loud = window_db(t0 + 0.05, t0 + 1.0)
        check(quiet < loud - 18 and quiet > -75, '%s: %.1f dB for 0.35 s, then %.1f dB' % (label, quiet, loud))
    env = np.abs(x).max(axis=0)
    last_loud = np.nonzero(env > 10 ** (-60 / 20))[0]
    t_m60 = (last_loud[-1] + 1) / sr
    last_any = (np.nonzero(env > 0)[0][-1] + 1) / sr
    check(film - 2.5 <= t_m60 <= film, 'the ring-out falls under -60 dBFS at %.2f s (must be inside the last 2.5 s)' % t_m60)
    check(last_any <= film and float(env[-int(0.05 * sr):].max()) == 0.0, 'the last sound is at %.3f s; the final 50 ms are digital silence' % last_any)
    check(float(env[:48].max()) < 10 ** (-60 / 20), 'the first millisecond is silent (starts from nothing, no click)')
    # holes: 400 ms windows far below the music, outside the two breaths and the ring-out
    c = np.concatenate([[0.0], np.cumsum((x ** 2).mean(axis=0))])
    w = int(0.4 * sr)
    idx = np.arange(0, n - w, int(0.05 * sr))
    wl = 10 * np.log10(np.maximum((c[idx + w] - c[idx]) / w, 1e-14))
    wt = idx / sr
    body = (wt > 0.6) & (wt + 0.4 < film - 2.5) & ~((wt + 0.4 > title_t - 0.6) & (wt < title_t)) & ~((wt + 0.4 > lift_t - 0.6) & (wt < lift_t))
    low = wl[body].min()
    check(low > -45, 'no empty holes: the quietest 0.4 s of the body is %.1f dB at %.1f s' % (low, wt[body][wl[body].argmin()]))

    print('== spectrum (share of energy per octave band, dB below the total)')
    spec = np.abs(np.fft.rfft(mono)) ** 2
    f = np.fft.rfftfreq(n, 1 / sr)
    tot = spec.sum()
    bands = [(0, 30), (30, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000),
             (8000, 12000), (12000, 16000), (16000, 24000)]
    share = {}
    for lo, hi in bands:
        share[(lo, hi)] = 10 * math.log10(max(spec[(f >= lo) & (f < hi)].sum() / tot, 1e-20))
        print('        %5d - %5d Hz  %6.1f dB' % (lo, hi, share[(lo, hi)]))
    check(share[(0, 30)] < -30, 'almost nothing under 30 Hz (%.1f dB)' % share[(0, 30)])
    check(share[(16000, 24000)] < -55, 'almost nothing above 16 kHz (%.1f dB)' % share[(16000, 24000)])
    check(share[(2000, 4000)] < share[(250, 500)] - 8, 'the 2 to 4 kHz band (where harshness lives) is well under the body of the sound')

    print('== stereo')
    corr = float(np.corrcoef(x[0], x[1])[0, 1])
    mid, side = x.mean(axis=0), (x[0] - x[1]) / 2
    ms = db(np.sqrt((side ** 2).mean()) / np.sqrt((mid ** 2).mean()))
    bal = db(np.sqrt((x[0] ** 2).mean()) / np.sqrt((x[1] ** 2).mean()))
    check(0.3 <= corr <= 0.97, 'left/right correlation %.2f (1 = mono, 0 = unrelated, below 0 = trouble in mono)' % corr)
    check(-22 <= ms <= -5, 'side is %.1f dB under mid: gentle width' % ms)
    check(abs(bal) < 1.0, 'left and right differ by %.2f dB' % bal)
    lo_side = np.fft.irfft(np.fft.rfft(side) * (f < 120), n)
    lo_mid = np.fft.irfft(np.fft.rfft(mid) * (f < 120), n)
    check(db(np.sqrt((lo_side ** 2).mean()) / np.sqrt((lo_mid ** 2).mean())) < -20, 'the bass under 120 Hz is in the centre')

    print('== picture sync')
    lines = np.array([b['t'] for b in mp['bars']] + [mp['bars'][-1]['end']])
    worst_bar = 0.0
    for s_ in scenes:
        dlt = float(np.abs(lines - s_['start']).min())
        worst_bar = max(worst_bar, dlt)
    check(worst_bar <= 0.12, 'every scene change has a bar line within %.0f ms' % (worst_bar * 1000))
    beats = np.array(mp['beats'])
    bpm = 60.0 / np.diff(beats)
    check(95.5 <= bpm.min() and bpm.max() <= 104.5, 'tempo beat by beat: %.1f to %.1f BPM' % (bpm.min(), bpm.max()))
    hit_t = np.array([h['t'] for h in tl['hits']])
    acc = [ev for ev in mp['notes'] if ev['voice'] in ('chime', 'tap', 'dull')]
    off = max(min(abs(ev['t'] - hit_t).min(), abs(ev['t'] - 0.02 - hit_t).min(), abs(ev['t'] - 0.09 - hit_t).min()) for ev in acc)
    check(off < 0.002, '%d accent notes are written on the film\'s own moments (largest offset %.1f ms)' % (len(acc), off * 1000))
    # and they really sound there: the energy at the note's pitch must rise at that moment
    f_all = np.fft.rfftfreq(sr * 2, 1 / sr)
    risen, total, weakest = 0, 0, 99.0
    for ev in acc:
        if ev['voice'] != 'chime' or ev['t'] < 1.0:
            continue
        i0 = int((ev['t'] - 1.0) * sr)
        seg = mono[i0:i0 + 2 * sr]
        if len(seg) < 2 * sr:
            continue
        fc = 440.0 * 2 ** ((ev['midi'] - 69) / 12)
        gain_db = -99.0
        for h in (1, 2, 3):                               # the note itself and its first two overtones; the clearest one counts
            g = np.exp(-0.5 * ((f_all - h * fc) / (h * fc * 0.012)) ** 2)
            band = np.fft.irfft(np.fft.rfft(seg) * g, 2 * sr)
            before = np.sqrt((band[int(0.84 * sr):int(0.99 * sr)] ** 2).mean())
            after = np.sqrt((band[int(1.01 * sr):int(1.16 * sr)] ** 2).mean())
            gain_db = max(gain_db, db(after / max(before, 1e-9)))
        total += 1
        weakest = min(weakest, gain_db)
        risen += 1 if gain_db > 3.0 else 0
    check(risen >= total * 0.9, 'heard in the file: at %d of %d chime moments the written note (or its first overtones) rises by more than 3 dB within 150 ms (weakest %.1f dB)' % (risen, total, weakest))

    print('== pitches: the strongest notes heard in each bar against the notes written (music_map.json)')
    bars = mp['bars']
    notes = mp['notes']
    scale = {2, 4, 6, 7, 9, 11, 1}                         # D major
    bad_bars = 0
    worst_cents = 0.0
    for i, b in enumerate(bars):
        t0, t1 = b['t'], min(b['end'], film - 2.6)
        a, z = t0 + 0.75, t1 - 0.15
        if z - a < 0.9:
            a = max(t0 + 0.35, z - 0.9)
        if z - a < 0.5:
            continue
        seg = mono[int(a * sr):int(z * sr)]
        seg = seg * np.hanning(len(seg))
        nfft = 1 << int(math.ceil(math.log2(len(seg) * 8)))
        mag = np.abs(np.fft.rfft(seg, nfft))
        ff = np.fft.rfftfreq(nfft, 1 / sr)
        band = (ff > 42) & (ff < 1100)
        mg = np.where(band, mag, 0)
        pk = np.nonzero((mg[1:-1] > mg[:-2]) & (mg[1:-1] >= mg[2:]))[0] + 1
        pk = pk[mg[pk] > mg.max() * 10 ** (-26 / 20)]
        found = {}
        for k in pk:
            y0, y1, y2 = np.log(mag[k - 1] + 1e-20), np.log(mag[k] + 1e-20), np.log(mag[k + 1] + 1e-20)
            fk = ff[k] + (ff[1] - ff[0]) * 0.5 * (y0 - y2) / (y0 - 2 * y1 + y2)
            m = 69 + 12 * math.log2(fk / 440.0)
            mi = int(round(m))
            if mi not in found or mag[k] > found[mi][0]:
                found[mi] = (float(mag[k]), (m - mi) * 100)
        top = sorted(found.items(), key=lambda kv: -kv[1][0])[:7]
        written = {b['bass']} | set(b['pad']) | set(b['shimmer'])
        written |= {b['bass'] + 12}                       # the sub's own octave partial
        for ev in notes:
            if ev['voice'] in ('pad', 'shim', 'sub') or ev['midi'] is None:
                continue
            end = ev['end'] if ev['end'] else ev['t'] + 2.5
            if ev['t'] < z and end > a - 0.3:
                written.add(ev['midi'])
        prev = set()
        if i > 0:
            pb = bars[i - 1]
            prev = {pb['bass'], pb['bass'] + 12} | set(pb['pad']) | set(pb['shimmer'])
        out = []
        ok_bar = True
        for mi, (mg_, cents) in top:
            rel = db(mg_ / top[0][1][0])
            if mi in written:
                tag = ''
            elif any(mi - w in (12, 19, 24) for w in written):
                tag = '(overtone)'
            elif mi in prev or any(mi - w in (12, 19) for w in prev):
                tag = '(tail of the bar before)'
            else:
                tag = '(NOT WRITTEN)'
                ok_bar = False
            if mi % 12 not in scale:
                tag += '(outside D major)'
                ok_bar = ok_bar and rel < -20
            if rel > -12 and not tag.startswith('(tail'):
                worst_cents = max(worst_cents, abs(cents))
            out.append('%s%+.0fc %.0fdB%s' % (name(mi), cents, rel, tag))
        if not ok_bar:
            bad_bars += 1
        print('        %7.2f s %-5s %-7s %s' % (t0, b['chord'], b['section'], '  '.join(out)))
    check(bad_bars == 0, 'every strong pitch in every bar is a written note, its overtone, or the tail of the bar before (%d bars with a stranger)' % bad_bars)
    check(worst_cents <= 12, 'tuning: the strong notes sit within %.0f cents of equal temperament (the pad voices are spread by about 5)' % worst_cents)
    # the bass really is in the octave that was written
    wrong = 0
    for b in bars:
        t0, t1 = b['t'], min(b['end'], film - 2.6)
        if t1 - t0 < 1.0:
            continue
        seg = mono[int((t0 + 0.3) * sr):int((t1 - 0.05) * sr)]
        seg = seg * np.hanning(len(seg))
        nfft = 1 << int(math.ceil(math.log2(len(seg) * 8)))
        mag = np.abs(np.fft.rfft(seg, nfft))
        ff = np.fft.rfftfreq(nfft, 1 / sr)
        sel = (ff > 38) & (ff < 105)
        fk = ff[sel][mag[sel].argmax()]
        mi = int(round(69 + 12 * math.log2(fk / 440.0)))
        if mi != b['bass']:
            wrong += 1
            print('          bass at %.2f s: heard %s, written %s' % (t0, name(mi), name(b['bass'])))
    check(wrong == 0, 'the lowest strong note of every bar is the written bass note, in the written octave')

    print('== pictures')
    pics = [
        ('music-spectrum.png', 'showspectrumpic=s=1800x760:legend=1:fscale=log:scale=log:drange=100:color=magma'),
        ('music-spectrum-linear.png', 'showspectrumpic=s=1800x760:legend=1:fscale=lin:scale=log:drange=100:color=magma'),
        ('music-wave.png', 'showwavespic=s=1800x520:split_channels=1:colors=0x5a60d8|0xe5775c:scale=lin'),
    ]
    for fn, flt in pics:
        out = os.path.join(HERE, fn)
        r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', WAV, '-lavfi', flt, '-frames:v', '1', out])
        check(r.returncode == 0 and os.path.exists(out), fn)

    print()
    if FAILS:
        print('MUSIC CHECK FAILED: %d' % len(FAILS))
        for t in FAILS:
            print('  - ' + t)
        sys.exit(1)
    print('music check: all ok (measured, not heard)')


if __name__ == '__main__':
    main()
