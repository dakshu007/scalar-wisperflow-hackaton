#!/usr/bin/env python3
"""
Unisay film - the music bed.

Made on this machine with numpy only: no samples, no downloads, no outside services.
Deterministic (fixed seed). Reads timeline.json, writes music.wav (48 kHz, stereo, 24-bit)
and, when ffmpeg is on the PATH, music.m4a (AAC 256k).

    python3 video/music.py            # render + encode
    python3 video/music.py --no-encode
    python3 video/music_check.py      # measure the result (nobody can listen in a cloud session)

The piece, in short
- Key of D major, 4/4 with a few short bars, about 96 to 104 BPM. The tempo breathes a little so
  that a bar line lands on every scene change of the film (see KNOTS and SECT below).
- Five notes, one per helper: F#4 A4 B4 D5 E5 (Ramesh, Manoj, Sunita, Raju, Lakshmi). They fan
  out in the cold open, land with the cards, arrive with the five WhatsApp notes and the five
  proof chips. The motif is built from the same five notes: D5 A4 B4 F#5 | E5 (left open),
  answered D5 A4 B4 E5 | D5. Only the end card closes it: F#5 E5 D5 on the wordmark.
- Soft pads (additive, slow attack), a rounded mallet, a sine sub, very light percussion that
  enters after the title, a soft hum that is used once, for the helper's own voice.
- Two breaths of near-silence: before the main title (13.4 s) and before
  "Unisay is the conversation" (99.7 s).

Craft
- Every tone is a sum of sine partials kept under 7 kHz, noise is band-limited with an FFT
  filter: nothing can alias.
- Every note starts and ends at zero through a raised-cosine ramp: no clicks.
- Reverb: 4 all-pass diffusers into a 16-line feedback delay network (Hadamard matrix, damped,
  line lengths drifting slowly so the tail does not ring).
- Master: high-pass 30 Hz, soft low-pass 12 kHz, +2 dB of air above 2.5 kHz, gentle bus
  compression (1.6:1), loudness set to -16 LUFS (BS.1770 gating, measured here and again by
  ffmpeg in music_check.py), look-ahead limiter with the ceiling at -2 dBFS so the true peak
  stays under -1.5 dBTP.
- Also written: music_map.json (tempo, every beat, every bar with its chord, every note), for
  anyone who cuts picture to the music and for music_check.py.

Nobody listened to this in the cloud session that made it: it was measured, not heard.
"""
import json
import math
import os
import shutil
import subprocess
import sys
import time
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
SEED = 20261213                      # the finale day
TARGET_LUFS = -16.0
CEILING_DB = -2.0                    # limiter ceiling (sample peak); true peak is checked after
TAIL = 6.0                           # extra seconds rendered for tails, cut at the end

T0 = time.time()


def log(*a):
    print('[%6.1fs]' % (time.time() - T0), *a, flush=True)


# ----------------------------------------------------------------------------- the film

with open(os.path.join(HERE, 'timeline.json'), encoding='utf-8') as fh:
    TL = json.load(fh)
SCENES = TL['scenes']
HITS = TL['hits']
DUR = float(SCENES[-1]['end'])
N = int(round(DUR * SR))
NT = N + int(TAIL * SR)
if len(SCENES) != 15:
    sys.exit('music.py was written for the 15-scene film; timeline.json has %d scenes' % len(SCENES))
S = [float(s['start']) for s in SCENES] + [DUR]


def hit_time(prefix, default):
    for h in HITS:
        if h['what'].startswith(prefix):
            return float(h['t'])
    return default


# ----------------------------------------------------------------------------- tempo map
# (beat number, time in seconds). A smooth curve (monotone cubic) runs through these points, so
# the tempo drifts gently instead of jumping. Scene changes sit on bar lines.

T_NOTE1 = hit_time('note 1 of 5', S[6] + 1.78)
T_NOTE2 = hit_time('note 2 of 5', S[6] + 2.38)
T_READ = hit_time('her note is read aloud', S[7] + 1.8)        # the hero lift
T_LOOP = hit_time('the loop comes alive', S[12] + 7.8) + 0.1   # the "why it is different" lift
KNOTS = [
    (0, S[0]), (10, S[1]), (22, S[2]), (32, S[3]), (48, S[4]), (66, S[5]),
    (83, S[6] - 0.02), (86, T_NOTE1), (87, T_NOTE2),
    (96, T_READ + 0.02), (105, S[8] + 0.05), (118, S[9]), (132, S[10]),
    (142, S[11] - 0.10), (153, S[12]), (166, T_LOOP), (172, S[13]),
    (185, S[14]), (186, S[14] + 0.6), (187, S[14] + 1.2), (188, S[14] + 1.8),
    # the end card may hold a little longer than its seven beats: the last beat keeps the tempo and the
    # final chord rings out under the hold
    (195, min(S[15], S[14] + 6.0)),
]
KB = np.array([k[0] for k in KNOTS], float)
KT = np.array([k[1] for k in KNOTS], float)


def _pchip_slopes(x, y):
    h = np.diff(x)
    d = np.diff(y) / h
    m = np.zeros_like(y)
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            w1 = 2 * h[i] + h[i - 1]
            w2 = h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0], m[-1] = d[0], d[-1]
    return m


KM = _pchip_slopes(KB, KT)


def bt(b):
    """Time in seconds of beat b (float or array)."""
    b = np.asarray(b, float)
    i = np.clip(np.searchsorted(KB, b, side='right') - 1, 0, len(KB) - 2)
    h = KB[i + 1] - KB[i]
    x = (b - KB[i]) / h
    h00 = 2 * x ** 3 - 3 * x ** 2 + 1
    h10 = x ** 3 - 2 * x ** 2 + x
    h01 = -2 * x ** 3 + 3 * x ** 2
    h11 = x ** 3 - x ** 2
    return h00 * KT[i] + h10 * h * KM[i] + h01 * KT[i + 1] + h11 * h * KM[i + 1]


_bb = np.linspace(0, KB[-1], 19501)
_tt = bt(_bb)
BPM_CURVE = 60.0 / (np.diff(_tt) / np.diff(_bb))
BPM_MIN, BPM_MAX = float(BPM_CURVE.min()), float(BPM_CURVE.max())

# ----------------------------------------------------------------------------- harmony

CH = {
    #        sub   pad notes (MIDI)            high shimmer
    'D':    (38, [57, 62, 64, 66, 69], [74, 78, 81]),   # D add9
    'A':    (37, [57, 59, 64, 69],     [73, 76, 81]),   # A add9 over C sharp (the third only in the bass)
    'Bm':   (35, [57, 59, 62, 66, 69], [74, 78, 81]),   # B minor 7
    'G':    (31, [55, 59, 62, 66, 69], [74, 78, 81]),   # G major 9
    'D/F#': (42, [57, 62, 64, 66, 69], [74, 78, 81]),
    'Em':   (40, [55, 59, 62, 66],     [74, 78, 83]),   # E minor 9
    'As':   (33, [55, 59, 62, 64, 69], [74, 76, 81]),   # G over A: the open, hopeful dominant
}

# name, bars as (beats, chord[, overrides]), defaults.
# pad / shim / sub are levels (0 to 1), br is pad brightness, perc: 0 none, 1 pulse + shaker, 2 light kit.
SECT = [
    ('open',   [(4, 'D', dict(att=2.0)), (4, 'D', dict(shim=.40)), (2, 'Bm', dict(pad=.50, br=.20, shim=0))],
               dict(pad=.70, br=.40, shim=.25, sub=.40, perc=0)),
    ('today',  [(4, 'Bm'), (4, 'Em'), (4, 'As', dict(pad=.42))],
               dict(pad=.50, br=.12, shim=0, sub=.55, perc=0)),
    ('title',  [(4, 'D'), (4, 'G'), (2, 'As', dict(shim=.30))],
               dict(pad=.82, br=.60, shim=.50, sub=.90, perc=0)),
    ('ch1',    [(4, 'D', dict(perc=1)), (4, 'A'), (4, 'Bm'), (4, 'G')],
               dict(pad=.56, br=.45, shim=0, sub=.78, perc=2)),
    ('ch2',    [(4, 'D'), (4, 'A'), (4, 'Bm'), (4, 'G'), (2, 'As')],
               dict(pad=.62, br=.48, shim=0, sub=.80, perc=2)),
    ('ch3',    [(4, 'G', dict(shim=.30)), (4, 'D/F#'), (4, 'Em'), (5, 'As')],
               dict(pad=.68, br=.52, shim=0, sub=.82, perc=2)),
    ('ch4',    [(4, 'D'), (4, 'Bm'), (2, 'G')],
               dict(pad=.74, br=.56, shim=0, sub=.85, perc=2)),
    ('hold',   [(3, 'As')],
               dict(pad=.80, br=.62, shim=.35, sub=.60, perc=0)),
    ('hero',   [(4, 'D'), (5, 'G')],
               dict(pad=1.0, br=.75, shim=.90, sub=1.0, perc=1)),
    ('ch6',    [(4, 'Bm', dict(perc=1)), (4, 'G'), (5, 'As')],
               dict(pad=.64, br=.50, shim=0, sub=.80, perc=2)),
    ('ch7',    [(4, 'D'), (4, 'Bm'), (4, 'G', dict(shim=.55, pad=.85, br=.62)), (2, 'As')],
               dict(pad=.72, br=.55, shim=0, sub=.85, perc=2)),
    ('ask',    [(4, 'Em', dict(perc=1)), (4, 'D', dict(shim=.30)), (2, 'G')],
               dict(pad=.62, br=.50, shim=0, sub=.80, perc=2)),
    ('inside', [(4, 'D/F#'), (4, 'G'), (3, 'As', dict(perc=1))],
               dict(pad=.70, br=.55, shim=0, sub=.80, perc=2)),
    ('diff',   [(4, 'Bm'), (4, 'Em'), (5, 'As', dict(pad=.36))],
               dict(pad=.42, br=.12, shim=0, sub=.45, perc=0)),
    ('lift',   [(4, 'D'), (2, 'As', dict(shim=.45))],
               dict(pad=1.0, br=.75, shim=.90, sub=1.0, perc=2)),
    ('proof',  [(4, 'G'), (4, 'D/F#'), (5, 'As')],
               dict(pad=.64, br=.46, shim=0, sub=.80, perc=2)),
    ('end',    [(10, 'D', dict(rel=2.4))],
               dict(pad=1.0, br=.70, shim=1.0, sub=1.0, perc=3)),
]
SECT_BEAT = dict(open=0, today=10, title=22, ch1=32, ch2=48, ch3=66, ch4=83, hold=93, hero=96, ch6=105,
                 ch7=118, ask=132, inside=142, diff=153, lift=166, proof=172, end=185)

REG = []        # one entry per bar
_b = 0
for name, bars, defaults in SECT:
    assert _b == SECT_BEAT[name], (name, _b)
    for k, bar in enumerate(bars):
        p = dict(defaults)
        if len(bar) > 2:
            p.update(bar[2])
        REG.append(dict(sec=name, k=k, b0=_b, nb=bar[0], chord=bar[1], t0=float(bt(_b)), t1=float(bt(_b + bar[0])), **p))
        _b += bar[0]
assert _b == KB[-1]
# the last chord is let go early so that the ring-out is over before the film ends
END_HOLD = S[14] + 3.1


# The mallet line: (bar in the section, beat in the bar, MIDI note, velocity).
MOTIF = {
    'title':  [(0, 0, 74, .90), (0, .5, 69, .70), (0, 1.5, 71, .80), (0, 2.5, 78, .90),
               (1, 0, 76, .85), (1, 2, 74, .60), (1, 3, 71, .55), (2, 0, 69, .70)],
    'ch1':    [(0, 0, 74, .75), (0, .5, 69, .60), (0, 1.5, 71, .65), (0, 2.5, 78, .75), (1, 0, 76, .70),
               (2, 0, 74, .70), (2, .5, 69, .55), (2, 1.5, 71, .60), (2, 2.5, 76, .70), (3, 0, 74, .70)],
    'ch2':    [(0, 0, 74, .60), (0, .5, 69, .50), (4, 0, 69, .55)],
    'ch3':    [(0, 0, 71, .70), (0, .5, 74, .60), (0, 1.5, 76, .70), (0, 2.5, 74, .60), (1, 0, 69, .65),
               (2, 0, 71, .65), (2, .5, 74, .55), (2, 2.5, 78, .60), (3, 3, 69, .50)],
    'ch4':    [(0, 0, 74, .65), (0, .5, 69, .50)],
    'hero':   [(0, 0, 74, .95), (0, .5, 69, .75), (0, 1.5, 71, .80), (0, 2.5, 78, .95),
               (1, 0, 76, .90), (1, 2, 74, .65), (1, 4, 69, .60)],
    'ch6':    [(2, 0, 76, .60), (2, 3, 69, .50)],
    'ch7':    [(0, 0, 74, .70), (0, .5, 69, .55), (2, 2.5, 74, .55), (3, 0, 69, .60)],
    'ask':    [(0, 0, 71, .60), (0, .5, 74, .50), (0, 1.5, 76, .60), (0, 2.5, 78, .65),
               (1, 2, 74, .55), (1, 3, 69, .50), (2, 0, 71, .55)],
    'inside': [(2, 0, 76, .50)],
    'diff':   [(0, 0, 66, .40), (1, 0, 64, .38), (1, 2, 67, .35), (2, 0, 69, .40)],
    'lift':   [(0, 0, 74, .95), (0, .5, 69, .75), (0, 1.5, 71, .80), (0, 2.5, 78, .95), (1, 0, 76, .90)],
    'proof':  [(2, 0, 74, .60), (2, .5, 69, .50), (2, 1.5, 71, .55), (2, 2.5, 76, .60)],
    'end':    [(0, 0, 78, .90), (0, 1, 76, .85), (0, 2, 74, 1.0), (0, 2, 62, .60), (0, 2, 69, .60)],
}
OCTAVE_UP = {'hero', 'lift', 'end'}      # sections where the mallet is doubled an octave up, softly

FIVE = [66, 69, 71, 74, 76]              # F#4 A4 B4 D5 E5: Ramesh, Manoj, Sunita, Raju, Lakshmi
FIVE_PAN = [-.50, -.25, 0.0, .25, .50]
WHO = dict(Ramesh=0, Manoj=1, Sunita=2, Raju=3, Lakshmi=4)

# ----------------------------------------------------------------------------- small tools


def mtof(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


def seg(t0, dur):
    """First sample index and local time array for a sound that starts at t0 (sub-sample exact)."""
    n0 = int(math.floor(t0 * SR))
    n = int(math.ceil(dur * SR)) + 2
    t = (np.arange(n) + n0) / SR - t0
    return n0, t


def ramp_in(t, a):
    return 0.5 - 0.5 * np.cos(np.pi * np.clip(t / a, 0.0, 1.0))


def ramp_out(t, t_a, t_b):
    return 0.5 + 0.5 * np.cos(np.pi * np.clip((t - t_a) / (t_b - t_a), 0.0, 1.0))


def pan_lr(p):
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4
    return math.cos(a), math.sin(a)


def put(bus, n0, left, right):
    if n0 < 0:
        left, right, n0 = left[-n0:], right[-n0:], 0
    e = min(n0 + len(left), bus.shape[1])
    if e > n0:
        bus[0, n0:e] += left[:e - n0]
        bus[1, n0:e] += right[:e - n0]


def curve(t, pts):
    """Smooth (raised-cosine) line through (time, value) points; flat outside."""
    tt = np.array([p[0] for p in pts], float)
    vv = np.array([p[1] for p in pts], float)
    assert np.all(np.diff(tt) > 0), pts
    i = np.clip(np.searchsorted(tt, t, side='right') - 1, 0, len(tt) - 2)
    x = np.clip((t - tt[i]) / (tt[i + 1] - tt[i]), 0.0, 1.0)
    return vv[i] + (vv[i + 1] - vv[i]) * (0.5 - 0.5 * np.cos(np.pi * x))


def fft_filter(x, gain_of_f):
    """Zero-phase filter of a whole signal: multiply its spectrum by a real gain curve."""
    n = x.shape[-1]
    f = np.fft.rfftfreq(n, 1.0 / SR)
    return np.fft.irfft(np.fft.rfft(x, axis=-1) * gain_of_f(f), n, axis=-1)


def hp_gain(fc, order=2):
    return lambda f: 1.0 / np.sqrt(1.0 + (fc / np.maximum(f, 1e-9)) ** (2 * order))


def lp_gain(fc, order=2):
    return lambda f: 1.0 / np.sqrt(1.0 + (f / fc) ** (2 * order))


def band_noise(n, lo, hi, rng, tilt_db_oct=0.0, top_order=3):
    """White noise kept between lo and hi with smooth edges and an optional spectral tilt."""
    x = rng.standard_normal(n)

    def g(f):
        ff = np.maximum(f, 1.0)
        a = hp_gain(lo, 3)(ff) * lp_gain(hi, top_order)(ff)
        if tilt_db_oct:
            a = a * 10 ** (tilt_db_oct * np.log2(ff / 1000.0) / 20.0)
        return a
    y = fft_filter(x, g)
    return y / np.sqrt(np.mean(y ** 2))


def db(x):
    return 20 * math.log10(max(float(x), 1e-12))


EVENTS = []                              # every sounded note: (voice, start s, MIDI note, end s or None)
BUS = {k: np.zeros((2, NT)) for k in ('pad', 'shim', 'sub', 'pluck', 'chime', 'hum', 'kick', 'perc', 'air')}

# ----------------------------------------------------------------------------- sustained voices (pad, shimmer, sub)

TIMBRE = {
    #        voices (detune in cents, pan, gain)                      partials  top Hz  bloom
    'pad':  dict(voices=[(-4.0, -.70, .80), (0.6, 0.0, .70), (4.6, .70, .80)], nmax=14, fmax=7000, bloom=.15),
    'shim': dict(voices=[(-5.0, -.85, .80), (5.0, .85, .80)], nmax=3, fmax=6000, bloom=.10),
    'sub':  dict(voices=[(0.0, 0.0, 1.0)], nmax=2, fmax=400, bloom=0.0),
}


def render_run(bus, midi, segs, timbre, rng):
    """One held note. segs = [(t0, t1, level, bright, att, rel), ...] back to back: the level and the
    brightness glide from one bar to the next, the phase never restarts."""
    tb = TIMBRE[timbre]
    sub = timbre == 'sub'
    pre, lead, lag = (0.03, 0.05, 0.12) if sub else (0.15, 0.30, 0.50)
    att = segs[0][4]
    rel = segs[-1][5]
    t_a = max(0.0, segs[0][0] - pre)
    t_end = segs[-1][1] - (0.05 if sub else 0.32)
    lv = [(t_a, 0.0), (t_a + att, segs[0][2])]
    br = [(t_a, segs[0][3]), (t_a + att, segs[0][3])]
    for a, b in zip(segs[:-1], segs[1:]):
        lv += [(b[0] - lead, a[2]), (b[0] + lag, b[2])]
        br += [(b[0] - lead, a[3]), (b[0] + lag, b[3])]
    lv += [(t_end, segs[-1][2]), (t_end + rel, 0.0)]
    br += [(t_end, segs[-1][3]), (t_end + rel, segs[-1][3])]
    EVENTS.append((timbre, round(t_a, 4), midi, round(t_end + rel, 4)))
    n0, t = seg(t_a, t_end + rel - t_a)
    ta = t + t_a
    level = curve(ta, lv)
    level[t < 0] = 0.0
    lg = np.log(np.maximum(level, 1e-9))
    p = 2.15 - 0.9 * curve(ta, br)                        # spectral slope: darker when bright is low
    f0 = mtof(midi)
    out_l = np.zeros(len(t))
    out_r = np.zeros(len(t))
    for cents, pan, gain in tb['voices']:
        f = f0 * 2.0 ** (cents / 1200.0)
        s = np.zeros(len(t))
        for n in range(1, tb['nmax'] + 1):
            if n * f > tb['fmax']:
                break
            if sub:
                amp = (1.0, .38)[n - 1] * level       # no third partial: over a C sharp or F sharp bass it would rub against the pad
            else:
                amp = np.exp(lg * (1.0 + tb['bloom'] * (n - 1)) - p * math.log(n))
            s += amp * np.sin(2 * np.pi * n * f * t + rng.uniform(0, 2 * np.pi))
        if not sub:
            s *= 1.0 + 0.08 * np.sin(2 * np.pi * rng.uniform(.09, .19) * t + rng.uniform(0, 2 * np.pi))
        gl, gr = pan_lr(pan)
        out_l += gain * gl * s
        out_r += gain * gr * s
    put(bus, n0, out_l, out_r)


def render_layer(bus, timbre, notes_of, level_of, rng):
    """Group the same pitch in back-to-back bars into one held note, then render every held note."""
    runs = {}                                             # midi -> list of open runs
    done = []
    for r in REG:
        lvl = level_of(r)
        t1 = min(r['t1'], END_HOLD) if r['sec'] == 'end' else r['t1']
        here = set(notes_of(r)) if lvl > 0 else set()
        for m in list(runs):
            if m not in here:
                done.append((m, runs.pop(m)))
        for m in here:
            s = (r['t0'], t1, lvl, r['br'], r.get('att', 0.9 if timbre != 'sub' else 0.15),
                 r.get('rel', 0.85 if timbre != 'sub' else 0.40))
            runs.setdefault(m, []).append(s)
    done += list(runs.items())
    done.sort(key=lambda x: (x[1][0][0], x[0]))
    for m, segs in done:
        render_run(bus, m, segs, timbre, rng)
    return len(done)


# ----------------------------------------------------------------------------- struck voices


def struck(bus, t0, midi, amp, pan, parts, attack, dur):
    """A decaying additive tone. parts = [(harmonic, level, decay time), ...]."""
    f = mtof(midi)
    n0, t = seg(t0, dur)
    tp = np.maximum(t, 0.0)
    s = np.zeros(len(t))
    for h, a, tau in parts:
        if h * f < 7000:
            s += a * np.exp(-tp / tau) * np.sin(2 * np.pi * h * f * tp)
    s *= ramp_in(t, attack) * ramp_out(t, dur * 0.6, dur) * amp
    gl, gr = pan_lr(pan)
    put(bus, n0, gl * s, gr * s)


def pluck(t0, midi, vel, pan=0.0, bus=None):
    """The rounded mallet that carries the motif."""
    k = (440.0 / mtof(midi)) ** 0.35
    b = 0.55 + 0.45 * vel                                 # softer notes are darker
    parts = [(0.5, .10, .50 * k), (1, 1.0, .80 * k), (2, .46 * b, .38 * k), (3, .22 * b, .22 * k),
             (4, .13 * b, .15 * k), (5, .07 * b, .10 * k), (6, .035 * b, .07 * k)]
    EVENTS.append(('pluck', round(t0, 4), midi, None))
    struck(BUS['pluck'] if bus is None else bus, t0, midi, vel ** 1.5, pan, parts, 0.007, min(5.0, 5.6 * k))


def chime(t0, midi, vel, pan=0.0):
    """The glassy accent used for things that land on screen. Slow enough an attack to sit off the grid."""
    k = (440.0 / mtof(midi)) ** 0.35
    parts = [(1, 1.0, 1.25 * k), (2, .55, .80 * k), (3, .14, .40 * k), (4, .12, .30 * k), (6, .03, .15 * k)]
    EVENTS.append(('chime', round(t0, 4), midi, None))
    struck(BUS['chime'], t0, midi, vel ** 1.5, pan, parts, 0.016, min(6.0, 7.5 * k))


def tap(t0, vel, midi=57):
    EVENTS.append(('tap', round(t0, 4), midi, None))
    struck(BUS['chime'], t0, midi, 0.8 * vel, 0.0, [(1, 1.0, .070), (2, .30, .040), (3, .10, .025)], 0.004, 0.5)


def dull(t0, midi, vel, pan=0.0):
    EVENTS.append(('dull', round(t0, 4), midi, None))
    struck(BUS['chime'], t0, midi, vel, pan, [(1, 1.0, .13), (2, .20, .06)], 0.008, 0.9)


def hum(notes, pan=0.15, level=1.0):
    """A soft sung line, one voice, used once: the helper answering. notes = [(time, MIDI), ...], last = end time."""
    t_on, t_off = notes[0][0], notes[-1][0]
    for (tn, m), nxt in zip(notes[:-1], notes[1:]):
        EVENTS.append(('hum', round(tn, 4), m, round(nxt[0], 4)))
    n0, t = seg(t_on, t_off - t_on + 0.45)
    ta = t + t_on
    pts = []
    for (tn, m), nxt in zip(notes[:-1], notes[1:]):
        pts += [(tn + 0.001, m), (nxt[0] - 0.06, m)]      # 60 ms glide into the next note
    pts.append((t_off + 1.0, notes[-2][1]))
    pitch = curve(ta, pts)
    vib = 0.07 * ramp_in(t - 0.25, 0.5) * np.sin(2 * np.pi * 5.1 * t)      # 7 cents, comes in late
    f = 440.0 * 2.0 ** ((pitch + vib - 69) / 12.0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = ramp_in(t, 0.09) * ramp_out(t, t_off - t_on, t_off - t_on + 0.40)
    for (tn, m) in notes[1:-1]:                           # a small dip before each new note, like a syllable
        env *= 1.0 - 0.30 * np.exp(-((ta - tn + 0.03) / 0.035) ** 2)
    s = level * env * (np.sin(ph) + 0.16 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph))
    gl, gr = pan_lr(pan)
    put(BUS['hum'], n0, gl * s, gr * s)


def kick(t0, vel, f_end):
    """A soft thump: a sine that falls to the bass note."""
    n0, t = seg(t0, 0.75)
    tp = np.maximum(t, 0.0)
    f_top, tau = 105.0, 0.028
    ph = 2 * np.pi * (f_end * tp + (f_top - f_end) * tau * (1 - np.exp(-tp / tau)))
    env = ramp_in(t, 0.004) * np.exp(-tp / 0.15) * ramp_out(t, 0.45, 0.75)
    s = vel * env * (np.sin(ph) + 0.08 * np.sin(2 * ph))
    put(BUS['kick'], n0, s * math.sqrt(.5), s * math.sqrt(.5))
    return n0


# ----------------------------------------------------------------------------- reverb


def allpass(x, d, g):
    y = np.zeros(len(x) + d)
    xp = np.concatenate([np.zeros(d), x])
    for s in range(0, len(x), d):
        e = min(s + d, len(x))
        y[d + s:d + e] = -g * xp[d + s:d + e] + xp[s:e] + g * y[s:e]
    return y[d:]


def reverb(send, t60=2.6, damp=0.25, predelay=0.022):
    """4 all-pass diffusers per side, then a 16-line feedback delay network with a Hadamard matrix.
    The 2-tap filter in the loop makes the highs die sooner, like a furnished room."""
    n = send.shape[1]
    pd = int(predelay * SR)
    x = np.zeros_like(send)
    x[:, pd:] = send[:, :n - pd]
    for ch, delays in enumerate(([229, 373, 617, 1013], [241, 389, 631, 1031])):
        for d in delays:
            x[ch] = allpass(x[ch], d, 0.6)
    D = np.array([1511, 1777, 2053, 2411, 2797, 3181, 3571, 3989, 4409, 4801, 5167, 5521, 5857, 6133, 6367, 6599])
    L = len(D)                                            # 16 lines, 1.38 s of delay in all: a dense, smooth tail
    H = np.array([[1.0]])
    for _ in range(4):
        H = np.block([[H, H], [H, -H]])
    c_l, c_r = H[5] * 0.25, H[10] * 0.25                  # two different rows: left and right tails are unrelated
    sign = H[3]
    b_l = (sign * (np.arange(L) % 2 == 0))[:, None] * 0.35
    b_r = (sign * (np.arange(L) % 2 == 1))[:, None] * 0.35
    H = H / math.sqrt(L)
    g = 10.0 ** (-3.0 * D / (t60 * SR))
    # every line's length drifts by a few samples, each at its own slow rate: the resonances of the loop never
    # stand still, so the tail does not ring on single frequencies (a pitch change of about 1 cent, not audible as such)
    mrng = np.random.default_rng([SEED, 4])
    depth = 6.0
    rate = mrng.uniform(0.15, 0.85, L)
    phase = mrng.uniform(0, 2 * np.pi, L)
    guard = int(depth) + 4
    hlen = int(D.max()) + guard + 2
    hist = np.zeros((L, hlen))
    out = np.zeros((2, n))
    B = int(D.min()) - guard
    d = np.empty((L, B))
    for s in range(0, n, B):
        m = min(B, n - s)
        k = np.arange(m)
        for i in range(L):
            pos = hlen + k - (D[i] + depth * np.sin(2 * np.pi * rate[i] * (s + k) / SR + phase[i]))
            i0 = np.floor(pos).astype(np.int64)
            fr = pos - i0
            h = hist[i]
            v0 = (1 - fr) * h[i0] + fr * h[i0 + 1]        # the line read at a moving point
            v1 = (1 - fr) * h[i0 - 1] + fr * h[i0]        # and one sample earlier, for the damping filter
            d[i, :m] = g[i] * ((1 - damp) * v0 + damp * v1)
        new = H @ d[:, :m] + b_l * x[0, s:s + m] + b_r * x[1, s:s + m]
        out[0, s:s + m] = c_l @ d[:, :m]
        out[1, s:s + m] = c_r @ d[:, :m]
        hist = np.concatenate([hist[:, m:], new], axis=1)
    out += 0.30 * x                                        # the diffused input itself: the first reflections
    return fft_filter(out, lambda f: hp_gain(180.0)(f) * lp_gain(6500.0)(f))


# ----------------------------------------------------------------------------- loudness (ITU-R BS.1770) and peaks


def k_weight(x):
    n = x.shape[-1]
    w = 2 * np.pi * np.fft.rfftfreq(n, 1.0)
    z1, z2 = np.exp(-1j * w), np.exp(-2j * w)
    shelf = (1.53512485958697 - 2.69169618940638 * z1 + 1.19839281085285 * z2) / \
            (1.0 - 1.69065929318241 * z1 + 0.73248077421585 * z2)
    high = (1.0 - 2.0 * z1 + z2) / (1.0 - 1.99004745483398 * z1 + 0.99007225036621 * z2)
    return np.fft.irfft(np.fft.rfft(x, axis=-1) * shelf * high, n, axis=-1)


def lufs(x):
    """Integrated loudness of a stereo signal, with the two gates of BS.1770."""
    y = k_weight(x)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    c = np.concatenate([np.zeros((2, 1)), np.cumsum(y ** 2, axis=1)], axis=1)
    idx = np.arange(0, x.shape[1] - blk + 1, hop)
    z = ((c[:, idx + blk] - c[:, idx]) / blk).sum(axis=0)
    l = -0.691 + 10 * np.log10(np.maximum(z, 1e-12))
    keep = l > -70.0
    if not keep.any():
        return -120.0
    rel = -0.691 + 10 * np.log10(z[keep].mean()) - 10.0
    keep &= l > rel
    return float(-0.691 + 10 * np.log10(z[keep].mean()))


def true_peak_db(x, over=4):
    """Peak of the 4x oversampled signal (ideal band-limited interpolation)."""
    pk = 0.0
    for ch in x:
        n = len(ch)
        up = np.fft.irfft(np.fft.rfft(ch), over * n) * over
        pk = max(pk, float(np.abs(up).max()))
    return db(pk)


def compress(x, thresh_db=-19.5, ratio=1.6, knee_db=8.0, attack=0.030, release=0.300):
    """Gentle stereo-linked bus compressor. The detector ignores the sub so the bass cannot pump the mix."""
    hop = 64
    det = fft_filter(x, hp_gain(110.0))
    nblk = x.shape[1] // hop
    p = (det[:, :nblk * hop] ** 2).reshape(2, nblk, hop).mean(axis=2).mean(axis=0)
    a_att = math.exp(-hop / (attack * SR))
    a_rel = math.exp(-hop / (release * SR))
    env = np.empty(nblk)
    e = 0.0
    for i, v in enumerate(p.tolist()):
        a = a_att if v > e else a_rel
        e = a * e + (1 - a) * v
        env[i] = e
    lvl = 10 * np.log10(np.maximum(env, 1e-12))
    over = lvl - thresh_db
    gr = np.where(over <= -knee_db / 2, 0.0,
                  np.where(over >= knee_db / 2, over * (1 - 1 / ratio),
                           (1 - 1 / ratio) * (over + knee_db / 2) ** 2 / (2 * knee_db)))
    gain = np.interp(np.arange(x.shape[1]), (np.arange(nblk) + 0.5) * hop, 10 ** (-gr / 20.0))
    return x * gain, float(gr.max()), float(gr[lvl > -50].mean())


def limit(x, ceiling_db, look=0.005, release=0.200):
    """Look-ahead peak limiter, stereo-linked. The gain is found on blocks of 16 samples, is already down
    before a peak arrives and comes back slowly, so it bends the wave very little."""
    hop = 16
    ceil = 10 ** (ceiling_db / 20.0)
    nblk = int(math.ceil(x.shape[1] / hop))
    pk = np.zeros(nblk * hop)
    pk[:x.shape[1]] = np.abs(x).max(axis=0)
    pk = pk.reshape(nblk, hop).max(axis=1)
    need = np.minimum(1.0, ceil / np.maximum(pk, 1e-12))
    la = int(round(look * SR / hop))
    # lowest gain needed anywhere from one block back to the look-ahead horizon
    ext = np.concatenate([[1.0], need, np.ones(la + 1)])
    win = np.lib.stride_tricks.sliding_window_view(ext, la + 2).min(axis=1)[:nblk]
    a_rel = math.exp(-hop / (release * SR))
    g = np.empty(nblk)
    cur = 1.0
    for i, v in enumerate(win.tolist()):
        cur = v if v < cur else min(v, 1.0 - (1.0 - cur) * a_rel)
        g[i] = cur
    # a short smoothing of the gain steps; it can only use gains that already cover the peak
    k = max(2, la // 2)
    gs = np.concatenate([np.full(k - 1, g[0]), g])
    gs = np.lib.stride_tricks.sliding_window_view(gs, k).mean(axis=1)
    gain = np.interp(np.arange(x.shape[1]), np.arange(nblk) * hop, gs)
    y = x * gain
    over = np.abs(y).max()
    if over > ceil:                                       # belt and braces: never above the ceiling
        y *= ceil / over
    return y, float(-20 * np.log10(gs.min()))


# ============================================================================= the score

def compose():
    rng = np.random.default_rng([SEED, 1])
    log('tempo %.1f to %.1f BPM, %d bars' % (BPM_MIN, BPM_MAX, len(REG)))

    # ---- pads, shimmer, sub -------------------------------------------------
    n1 = render_layer(BUS['pad'], 'pad', lambda r: CH[r['chord']][1], lambda r: r['pad'], rng)
    n2 = render_layer(BUS['shim'], 'shim', lambda r: CH[r['chord']][2], lambda r: r['shim'], rng)
    n3 = render_layer(BUS['sub'], 'sub', lambda r: [CH[r['chord']][0]], lambda r: r['sub'], rng)
    log('held notes: pad %d, shimmer %d, sub %d' % (n1, n2, n3))

    # the pad swells through the held bar before the hero moment, and into the end card
    tt = np.arange(NT) / SR
    r_hold = [r for r in REG if r['sec'] == 'hold'][0]
    BUS['pad'] *= curve(tt, [(0.0, 1.0), (r_hold['t0'], 1.0), (r_hold['t1'] - 0.05, 1.22), (r_hold['t1'] + 0.5, 1.0),
                             (S[14] - 1.2, 1.0), (S[14] - 0.05, 1.15), (S[14] + 0.6, 1.0)])

    # ---- the mallet motif, with two soft echoes that cross the stereo picture ---
    side = 1
    for sec, notes in MOTIF.items():
        for k, beat, midi, vel in notes:
            r = [x for x in REG if x['sec'] == sec and x['k'] == k][0]
            t0 = float(bt(r['b0'] + beat))
            pan = 0.18 * side
            side = -side
            pluck(t0, midi, vel, pan)
            if sec in OCTAVE_UP:
                pluck(t0, midi + 12, vel * 0.42, -pan)
            if sec != 'diff':
                d = float(bt(r['b0'] + beat + 0.75)) - t0     # dotted-eighth echo
                pluck(t0 + d, midi, vel * 0.36, -pan * 3.2)
                pluck(t0 + 2 * d, midi, vel * 0.20, pan * 3.2)

    # ---- her voice: the only sung line in the film ---------------------------
    t_voice = hit_time('her voice', S[8] + 0.8)
    t_send = hit_time('she presses send', S[8] + 2.15)
    span = t_send - t_voice
    hum([(t_voice, 71), (t_voice + span * 0.30, 74), (t_voice + span * 0.60, 76), (t_voice + span * 0.86, 74),
         (t_send + 0.10, 0)])

    # ---- percussion: enters after the title, always light --------------------
    rp = np.random.default_rng([SEED, 2])
    shakers = []
    for i in range(8):
        nz = band_noise(int(0.30 * SR), 5200.0, 10000.0, rp, top_order=7)
        tl = np.arange(len(nz)) / SR
        shakers.append(nz * ramp_in(tl, 0.006) * np.exp(-tl / (0.030 + 0.004 * (i % 3))) * ramp_out(tl, .18, .30))
    toks = []
    for i in range(4):
        nz = band_noise(int(0.25 * SR), 900.0, 2600.0, rp, tilt_db_oct=-3.0)
        tl = np.arange(len(nz)) / SR
        toks.append(nz * ramp_in(tl, 0.003) * np.exp(-tl / 0.024) * ramp_out(tl, .14, .25))
    duck = np.ones(NT)
    n_k = n_s = n_t = 0

    def one_kick(t0, vel, r):
        f = mtof(CH[r['chord']][0])
        f = f / 2 if f > 80 else f
        n0 = kick(t0, vel, f)
        EVENTS.append(('thump', round(t0, 4), None, None))
        e = min(NT, n0 + int(0.40 * SR))
        tl = np.arange(e - n0) / SR
        duck[n0:e] *= 1.0 - 0.38 * vel * ramp_in(tl, 0.008) * np.exp(-tl / 0.11)

    def one_noise(lib, t0, gain, pan):
        s = lib[int(rp.integers(len(lib)))] * gain * float(rp.uniform(.88, 1.0))
        EVENTS.append(('tok' if lib is toks else 'shaker', round(t0, 4), None, None))
        gl, gr = pan_lr(pan)
        put(BUS['perc'], int(round(t0 * SR)), gl * s, gr * s)

    for r in REG:
        mode, nb = r['perc'], r['nb']
        if mode == 0:
            continue
        if mode == 3:                                     # the end card: one soft thump, nothing else
            one_kick(r['t0'], 0.9, r)
            n_k += 1
            continue
        for beat in range(nb):
            t_b = float(bt(r['b0'] + beat))
            t_h = float(bt(r['b0'] + beat + 0.5))
            if beat == 0:
                one_kick(t_b, 1.0 if mode == 2 else 0.85, r)
                n_k += 1
            elif beat == 2 and nb >= 4:
                one_kick(t_b, 0.55 if mode == 2 else 0.45, r)
                n_k += 1
            if mode == 2 and beat in (1, 3):
                one_noise(toks, t_b, 0.9 if beat == 1 else 1.0, -0.22)
                n_t += 1
            if mode == 2:
                one_noise(shakers, t_b, 0.38, 0.30)
                n_s += 1
            one_noise(shakers, t_h, 1.0 if mode == 2 else 0.70, 0.30)
            n_s += 1
    BUS['sub'] *= duck
    log('percussion: %d thumps, %d toks, %d shakers' % (n_k, n_t, n_s))

    # ---- accents on the film's own moments (timeline.json hits) ---------------
    air = np.random.default_rng([SEED, 3])
    air_l = band_noise(NT, 700.0, 5500.0, air, tilt_db_oct=-3.0)
    air_r = band_noise(NT, 700.0, 5500.0, air, tilt_db_oct=-3.0)
    air_env = np.zeros(NT)

    def swell(t0, level, rise, fall):
        a = max(0.0, t0 - rise)
        n0, t = seg(a, t0 - a + fall)
        e = level * ramp_in(t, t0 - a) * ramp_out(t, t0 - a, t0 - a + fall) ** 2
        end = min(NT, n0 + len(e))
        air_env[n0:end] = np.maximum(air_env[n0:end], e[:end - n0])

    SWELLS = [                                            # starts-with -> (level, rise, fall, lead)
        ('the orb blooms', (.70, .45, 2.0, 0)), ('the wave wipes', (1.0, .12, 1.9, .10)),
        ('the wordmark is written', (.40, .40, 1.2, 0)), ('Unisay noticed rises', (.55, .60, 1.4, 0)),
        ('her note is read aloud', (.85, 1.5, 2.2, 0)), ('her voice', (.22, .40, 1.0, 0)),
        ('To pay', (.75, .80, 1.6, 0)), ('the orb looks', (.35, .50, 1.0, 0)),
        ('the tiles fly', (.50, .50, .50, 0)), ('the loop comes alive', (.80, .10, 1.9, .20)),
        ('358 dots', (.35, .30, 1.2, 0)), ('the dots gather', (.60, .50, .90, 0)),
    ]
    seq = dict(open=0, tile=0, proof=0)
    last = last_tap = -9.0
    used = dict(chime=0, tap=0, dull=0, swell=0, skipped=0)
    order = sorted(range(len(HITS)), key=lambda i: (HITS[i]['t'], HITS[i]['kind'] != 'land'))
    for i in order:
        h = HITS[i]
        t0, kind, what = float(h['t']), h['kind'], h['what']
        if t0 >= DUR - 0.5:
            continue
        if kind == 'swell':
            for key, (lvl, rise, fall, lead) in SWELLS:
                if what.startswith(key):
                    swell(t0 + lead, lvl, rise, fall)
                    used['swell'] += 1
                    break
            if what.startswith('To pay'):                 # the total: the brightest accent in the body of the film
                chime(t0, 74, .80, -.2)
                chime(t0, 81, .70, .2)
                chime(t0 + 0.09, 86, .40, 0.0)
                used['chime'] += 1
                last = t0
            continue
        notes = None
        if kind == 'land':
            if what.startswith('first note') or what == 'note' or what.startswith('fifth note'):
                j = min(seq['open'], 4)
                seq['open'] += 1
                notes = [(FIVE[j], .72 if j < 4 else .80, FIVE_PAN[j])]
                last = -9.0                               # the five opening notes may sit close together
            elif what.startswith('card: '):
                j = WHO.get(what[6:].strip(), 2)
                notes = [(FIVE[j], .78, FIVE_PAN[j])]
            elif what.startswith('note ') and 'arrives' in what:
                j = max(0, min(4, int(what.split()[1]) - 1))
                notes = [(FIVE[j], .74, FIVE_PAN[j])]
            elif what.startswith('tile:'):
                j = min(seq['tile'], 4)
                seq['tile'] += 1
                notes = [(FIVE[j], .66, FIVE_PAN[j])]
            elif what.startswith('proof:'):
                j = min(seq['proof'], 4)
                seq['proof'] += 1
                notes = [(FIVE[j], .64, FIVE_PAN[j])]
            elif what.startswith('the knot'):
                dull(t0, 52, .50, -.1)
                dull(t0 + 0.02, 40, .40, .1)
                used['dull'] += 1
                continue
            elif '204' in what:
                notes = [(74, .62, -.15), (81, .52, .15)]
            elif '5,500' in what:
                notes = [(74, .66, -.15), (81, .56, .15)]
            elif '500 drops' in what:
                notes = [(78, .62, .1)]
            elif what.startswith('the review sheet'):
                notes = [(74, .50, 0.0)]
            elif what.startswith('the Ledger'):
                notes = [(69, .58, -.1)]
            elif what.startswith('Paid leave'):
                notes = [(76, .66, -.1), (83, .56, .15)]
            elif what.startswith('through WhatsApp'):
                notes = [(81, .52, .2)]
            elif what.startswith('her words in English'):
                notes = [(74, .62, -.2)]
            elif what.startswith('the QR code'):
                notes = [(86, .50, .25)]
        elif kind == 'tick':
            if what.startswith('phone call'):
                j = used['dull']
                dull(t0, 66, .34 + .035 * j, -.25 + .12 * j)
                used['dull'] += 1
                continue
            if what == 'chip':
                notes = [((81, 83)[seq.get('chip', 0) % 2], .40, .2)]
                seq['chip'] = seq.get('chip', 0) + 1
            elif what.startswith('Salary'):
                notes = [(74, .42, -.1)]
            elif what.startswith('Advance'):
                notes = [(76, .42, 0.0)]
        elif kind == 'tap':
            # a tap is left out when something lands within 0.15 s after it: the landing is the event
            if t0 - last_tap < 0.12 or t0 - last < 0.12 or any(0 <= float(o['t']) - t0 < 0.15 and o['kind'] == 'land'
                                       and not o['what'].startswith('chapter') for o in HITS):
                used['skipped'] += 1
                continue
            tap(t0, .42)
            used['tap'] += 1
            last_tap = t0
            continue
        if not notes or t0 - last < 0.24:
            used['skipped'] += 1
            continue
        for m, v, p in notes:
            chime(t0, m, v, p)
        used['chime'] += 1
        last = t0
    BUS['air'][0] = air_l * air_env
    BUS['air'][1] = air_r * air_env
    log('accents:', used)


# The mild balance (11 Dec, when the voice-over was added): the struck sounds sit further back so the bed stays under a
# narrator. Before: pluck 0.400, chime 0.250, kick 0.300, perc 0.058, sub 0.160, shim 0.055.
GAIN = dict(pad=0.090, shim=0.048, sub=0.125, pluck=0.250, chime=0.170, hum=0.145, kick=0.130, perc=0.026, air=0.022)
SEND = dict(pad=0.32, shim=0.55, sub=0.0, pluck=0.34, chime=0.60, hum=0.55, kick=0.0, perc=0.16, air=0.45)
WET = 1.5


def mix_and_master():
    for k in BUS:
        BUS[k] *= GAIN[k]
    dry = sum(BUS.values())
    send = sum(BUS[k] * SEND[k] for k in BUS if SEND[k] > 0)
    log('reverb ...')
    wet = reverb(send) * WET
    mix = dry + wet

    tt = np.arange(NT) / SR
    # the two breaths, then the ring-out
    t_title, t_lift = S[2], T_LOOP
    breath = curve(tt, [(0.0, 1.0), (t_title - 0.95, 1.0), (t_title - 0.42, 0.030), (t_title - 0.075, 0.030),
                        (t_title - 0.005, 1.0),
                        (t_lift - 0.85, 1.0), (t_lift - 0.40, 0.10), (t_lift - 0.075, 0.10), (t_lift - 0.005, 1.0),
                        (DUR - 2.2, 1.0), (DUR - 0.30, 0.0)])
    mix *= breath
    mix = mix[:, :N + SR]                                  # one spare second, so the filters do not wrap around
    mix[:, N:] = 0.0

    # per-bus report (after the bus gains, before the master), so the balance can be read as numbers
    lo, hi = int(S[4] * SR), int(S[6] * SR)                # two full "groove" scenes
    rep = {}
    for k in BUS:
        b = BUS[k][:, lo:hi]
        rep[k] = (db(np.sqrt(np.mean(b ** 2))), db(np.abs(BUS[k][:, :N]).max()))
    rep['reverb'] = (db(np.sqrt(np.mean(wet[:, lo:hi] ** 2))), db(np.abs(wet[:, :N]).max()))
    log('bus levels in scenes 5-6 (RMS dB, peak over the film dB):')
    for k, (r, p) in rep.items():
        log('   %-6s %7.1f %7.1f' % (k, r, p))

    log('master ...')
    shelf = 10 ** (2.0 / 20.0)                             # a little air: +2 dB from about 2.5 kHz up, a smooth shelf
    mix = fft_filter(mix, lambda f: hp_gain(30.0)(f) * lp_gain(12000.0)(f)
                     * np.sqrt((1 + (shelf * f / 2500.0) ** 2) / (1 + (f / 2500.0) ** 2)))
    mix *= 10 ** ((-18.0 - lufs(mix[:, :N])) / 20.0)      # a known level into the compressor
    mix, gr_max, gr_mean = compress(mix)
    log('bus compressor: most %.1f dB, average %.1f dB' % (gr_max, gr_mean))
    pre = mix
    gain_db = TARGET_LUFS - lufs(pre[:, :N])
    ceiling = CEILING_DB
    for _ in range(6):
        out, lim = limit(pre * 10 ** (gain_db / 20.0), ceiling)
        out = out[:, :N].copy()
        # the last samples are a true zero (the fade already reached it; this removes float dust)
        out[:, N - int(0.28 * SR):] *= ramp_out(np.arange(int(0.28 * SR)) / SR, 0.0, 0.05)[None, :]
        l = lufs(out)
        tp = true_peak_db(out)
        log('   gain %+.2f dB, limiter up to %.2f dB -> %.2f LUFS, true peak %.2f dBTP' % (gain_db, lim, l, tp))
        if abs(l - TARGET_LUFS) < 0.03 and tp <= -1.6:
            break
        if tp > -1.6:
            ceiling -= (tp + 1.7)
        gain_db += TARGET_LUFS - l
    return out, dict(lufs=l, true_peak=tp, limiter_db=lim, comp_max_db=gr_max, comp_mean_db=gr_mean)


def write_wav(path, x):
    """48 kHz stereo 24-bit PCM, with flat (TPDF) dither of one step so the fades stay smooth."""
    rng = np.random.default_rng([SEED, 9])
    q = 2 ** 23 - 1
    y = x.T * q
    active = (np.abs(x).max(axis=0) > 0)[:, None]         # true silence stays true silence
    y = y + active * (rng.random(y.shape) - rng.random(y.shape))
    i = np.clip(np.round(y), -q, q).astype('<i4')
    raw = i.reshape(-1, 1).view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(raw)


def main():
    log('film %.3f s, %d samples at %d Hz' % (DUR, N, SR))
    if not (95.5 <= BPM_MIN and BPM_MAX <= 104.5):
        log('WARNING: the tempo leaves 96 to 104 BPM (%.1f to %.1f). The film timing changed: look at KNOTS.'
            % (BPM_MIN, BPM_MAX))
    compose()
    out, info = mix_and_master()
    wav = os.path.join(HERE, 'music.wav')
    write_wav(wav, out)
    log('wrote', wav, '(%.2f LUFS, %.2f dBTP)' % (info['lufs'], info['true_peak']))
    if '--no-encode' not in sys.argv and shutil.which('ffmpeg'):
        m4a = os.path.join(HERE, 'music.m4a')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '256k',
                        '-movflags', '+faststart', m4a], check=True)
        log('wrote', m4a)
    # the map: tempo, bars and every note, for anyone who cuts picture to the music and for music_check.py
    with open(os.path.join(HERE, 'music_map.json'), 'w', encoding='utf-8') as fh:
        json.dump(dict(
            duration=DUR, sample_rate=SR, seed=SEED, key='D major', bpm_min=round(BPM_MIN, 2), bpm_max=round(BPM_MAX, 2),
            measured_here=dict(lufs=round(info['lufs'], 2), true_peak_dbtp=round(info['true_peak'], 2),
                               limiter_db=round(info['limiter_db'], 2), compressor_max_db=round(info['comp_max_db'], 2)),
            beats=[round(float(bt(b)), 4) for b in range(int(KB[-1]) + 1)],
            bars=[dict(t=round(r['t0'], 4), end=round(r['t1'], 4), beats=r['nb'], chord=r['chord'], section=r['sec'],
                       bass=CH[r['chord']][0], pad=CH[r['chord']][1], shimmer=CH[r['chord']][2] if r['shim'] > 0 else [],
                       percussion=r['perc']) for r in REG],
            notes=[dict(voice=v, t=t, midi=m, end=e) for v, t, m, e in sorted(EVENTS, key=lambda x: x[1])],
        ), fh, indent=1)
    print('bars (time s, beats, chord, section):')
    for r in REG:
        print('  %7.3f  %d  %-5s %s' % (r['t0'], r['nb'], r['chord'], r['sec'] if r['k'] == 0 else ''))


if __name__ == '__main__':
    main()
