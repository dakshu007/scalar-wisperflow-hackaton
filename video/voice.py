#!/usr/bin/env python3
"""
Unisay film - the voice-over and the final sound.

Reads   voice/script.json   the lines, the film time each one starts at, and the clip file of each
        voice/*.mp3         one spoken clip per line (made with ElevenLabs, see voice/README.md)
        music.wav           the music bed from music.py (falls back to music.m4a)
Writes  sound.wav           voice + music, 48 kHz stereo, the length of the film
        sound.m4a           the same as AAC 256k
        voice/placed.json   where every clip really sits, and the measured levels

    python3 video/voice.py            # place, mix, measure
    python3 video/voice.py --check    # only place the clips and print the table (no mix)

What it does
- Every clip is cut to its spoken part, set to one loudness, and put at its time.
  A clip that would run into the next one is first moved a little earlier, then
  played a little faster (at most 8 percent). If that is still not enough, the script stops:
  the line is too long for its scene and must be shortened by a person.
- The music is mild on purpose: set 10 dB down everywhere and a further 8 dB down under the
  voice, with slow ramps so the change is not heard as a pump. (The last step then raises the
  whole mix by about 3 dB, so in the finished file the music is about 7 dB lower between lines
  and about 15 dB lower under the voice than the music alone; about 13 dB under the voice itself.)
- The whole mix is set to -16 LUFS with the true peak under -1.5 dBTP (measured with ffmpeg).
- A "cut" must sit in a pause between two sentences. The script measures each cut and stops if
  it lands on sound, and --check lists the pauses of every cut clip, so new cut numbers can be
  chosen without a sound editor (a new take of clip 05, 10 or 13 always needs new ones).

Nobody listened to this in the cloud session that made it: it was measured, not heard.
"""
import json
import os
import re
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 48000
MUSIC_DB = -10.0         # the bed, everywhere
DUCK_DB = -8.0           # and this much more while someone speaks
VOICE_RMS_DB = -21.0     # every clip is set to this (spoken part only) before the master
GAP = 0.22               # at least this much silence between two clips
MAX_TEMPO = 1.08
TARGET_LUFS = -16.0
PEAK_DBTP = -1.5


def run(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, **kw)


def decode(path, channels):
    raw = run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', str(channels), '-ar', str(SR), '-']).stdout
    x = np.frombuffer(raw, dtype='<f4').astype(np.float64)
    return x.reshape(-1, channels).T if channels > 1 else x


def db(x):
    return 20.0 * np.log10(max(float(x), 1e-12))


def smooth(x, seconds):
    n = max(1, int(seconds * SR))
    k = np.hanning(n * 2 + 1)
    return np.convolve(x, k / k.sum(), mode='same')


def spoken(x):
    """Cut a clip to its spoken part (a short pad on both sides) and return it with its gated RMS."""
    env = smooth(np.abs(x), 0.010)
    on = np.where(env > env.max() * 10 ** (-38 / 20.0))[0]
    a, b = max(0, on[0] - int(0.03 * SR)), min(len(x), on[-1] + int(0.12 * SR))
    y = x[a:b].copy()
    f = int(0.008 * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    e = smooth(np.abs(y), 0.020)
    loud = y[e > e.max() * 10 ** (-30 / 20.0)]
    return y, db(np.sqrt(np.mean(loud ** 2)))


def level(x):
    """The level of the spoken part of a clip (quiet stretches left out), in dB."""
    e = smooth(np.abs(x), 0.020)
    loud = x[e > e.max() * 10 ** (-30 / 20.0)]
    return db(np.sqrt(np.mean(loud ** 2)))


def pauses(x, under_db=30.0, least=0.12):
    """The quiet stretches inside a clip: [(from, to)] in seconds, each at least `least` long."""
    win = int(0.020 * SR)
    hop = int(0.005 * SR)
    lim = level(x) - under_db
    quiet = [db(np.sqrt(np.mean(x[i:i + win] ** 2))) < lim for i in range(0, max(1, len(x) - win), hop)]
    out, start = [], None
    for k, q in enumerate(quiet + [False]):
        if q and start is None:
            start = k
        if not q and start is not None:
            a, b = start * hop / SR, ((k - 1) * hop + win) / SR
            if b - a >= least:
                out.append((round(a, 2), round(b, 2)))
            start = None
    return out


def cut_is_quiet(x, t, under_db=30.0):
    """True when the 60 ms around time t are at least `under_db` below the clip's spoken level."""
    a, b = max(0, int((t - 0.03) * SR)), min(len(x), int((t + 0.03) * SR))
    return b > a and db(np.sqrt(np.mean(x[a:b] ** 2))) < level(x) - under_db


def highpass(x, hz=75.0):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1.0 / SR)
    X *= (f / hz) ** 2 / np.sqrt(1 + (f / hz) ** 4)
    return np.fft.irfft(X, len(x))


def loudness(path):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    tail = out[out.rfind('Summary:'):]
    g = lambda p: float(re.search(p, tail).group(1))
    return g(r'I:\s+(-?[\d.]+) LUFS'), g(r'Peak:\s+(-?[\d.]+) dBFS')


def write_wav(path, x):
    pcm = np.clip(x.T, -1.0, 1.0).astype('<f4').tobytes()
    run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s24le', path], input=pcm)


def main():
    tl = json.load(open(os.path.join(HERE, 'timeline.json'), encoding='utf-8'))
    dur = float(tl['duration'])
    n = int(round(dur * SR))
    script = json.load(open(os.path.join(HERE, 'voice', 'script.json'), encoding='utf-8'))
    lines = [l for l in script['lines'] if l.get('file')]

    # ---- place the clips
    placed = []
    def take(l, tempo=1.0):
        # one line is a whole clip, or a piece of one ("cut": [from, to] in seconds, to = null for the end);
        # a cut always sits in a pause between two sentences
        x = decode(os.path.join(HERE, 'voice', l['file']), 1)
        a, b = (l.get('cut') or [0, None])
        for t in (a, b):                                            # a cut on a word would chop it, and nobody here can hear that
            if t and not cut_is_quiet(x, t):
                sys.exit('line %s: the cut at %.2f s of %s is not in a pause. Run "python3 video/voice.py --check" '
                         'to see the pauses of that clip and set new cut numbers in voice/script.json.' % (l['id'], t, l['file']))
        x = x[int(a * SR):(len(x) if b is None else int(b * SR))]
        if abs(tempo - 1.0) > 1e-6:
            pcm = run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'atempo=%.5f' % tempo,
                       '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=x.astype('<f4').tobytes()).stdout
            x = np.frombuffer(pcm, dtype='<f4').astype(np.float64)
        return spoken(x)

    for i, l in enumerate(lines):
        clip, rms = take(l)
        nxt = float(lines[i + 1]['at']) if i + 1 < len(lines) else dur - 0.6
        at, tempo = float(l['at']), 1.0
        room = nxt - GAP - at
        if len(clip) / SR > room:                                   # first: start up to 0.35 s earlier
            floor = (placed[-1]['end'] + GAP) if placed else 0.15
            at = max(floor, float(l.get('earliest', at - 0.35)), nxt - GAP - len(clip) / SR)
            room = nxt - GAP - at
        if len(clip) / SR > room:                                   # then: a little faster
            if room <= 0:
                sys.exit('line %s: the next line starts before this one can fit (are the "at" times in order?)' % l['id'])
            tempo = (len(clip) / SR) / room
            if tempo > MAX_TEMPO:
                sys.exit('line %s is too long: %.2f s for %.2f s of room (%.0f%% too fast). Shorten it.'
                         % (l['id'], len(clip) / SR, room, (tempo - 1) * 100))
            clip, rms = take(l, tempo)
        placed.append(dict(id=l['id'], at=round(at, 3), end=round(at + len(clip) / SR, 3), seconds=round(len(clip) / SR, 3),
                           tempo=round(tempo, 4), rms_db=round(rms, 2), text=l['text'], _clip=clip))

    print('%-4s %8s %8s %7s %6s  %s' % ('id', 'start', 'end', 'length', 'tempo', 'text'))
    for p in placed:
        print('%-4s %8.2f %8.2f %7.2f %6.3f  %s' % (p['id'], p['at'], p['end'], p['seconds'], p['tempo'], p['text']))
    for f in sorted({l['file'] for l in lines if l.get('cut')}):       # for whoever must set new cut numbers
        x = decode(os.path.join(HERE, 'voice', f), 1)
        cuts = sorted({t for l in lines if l['file'] == f for t in l['cut'] if t})
        print('%s  %.2f s  cuts at %s  pauses: %s' % (f, len(x) / SR, ', '.join('%.2f' % t for t in cuts),
                                                      '  '.join('%.2f-%.2f' % ab for ab in pauses(x))))
    if '--check' in sys.argv:
        return

    # ---- the voice track
    voice = np.zeros(n + SR)
    for p in placed:
        c = highpass(p['_clip']) * 10 ** ((VOICE_RMS_DB - p['rms_db']) / 20.0)
        a = int(round(p['at'] * SR))
        voice[a:a + len(c)] += c[:len(voice) - a]
    voice = voice[:n]

    # ---- the music, mild, and lower still under the voice
    wav = os.path.join(HERE, 'music.wav')
    music = decode(wav if os.path.exists(wav) else os.path.join(HERE, 'music.m4a'), 2)
    music = np.pad(music, ((0, 0), (0, max(0, n - music.shape[1]))))[:, :n]
    talking = np.zeros(n)
    for p in placed:                                                # down 0.25 s before the first word, back 0.45 s after the last
        talking[max(0, int((p['at'] - 0.25) * SR)):min(n, int((p['end'] + 0.45) * SR))] = 1.0
    duck = smooth(talking, 0.35)
    gain = 10 ** ((MUSIC_DB + DUCK_DB * duck) / 20.0)
    mix = music * gain + voice[None, :]

    # ---- master: loudness, then the peak
    tmp = os.path.join(HERE, '.tmp')
    os.makedirs(tmp, exist_ok=True)
    pre = os.path.join(tmp, 'sound-pre.wav')
    write_wav(pre, mix)
    i0, _ = loudness(pre)
    mix *= 10 ** ((TARGET_LUFS - i0) / 20.0)
    over = int((np.abs(mix) > 1.0).any(axis=0).sum())               # samples above full scale: write_wav cuts them flat before the limiter
    out = os.path.join(HERE, 'sound.wav')
    write_wav(out, mix)
    i1, tp = loudness(out)
    limited = False
    if tp > PEAK_DBTP:                                              # a few voice peaks: catch them softly, then measure again
        limited = True
        lim = 10 ** ((PEAK_DBTP - 1.7) / 20.0)                       # room for what the AAC encoder adds on top
        run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-af',
             'alimiter=limit=%.4f:attack=3:release=60:level=false,aresample=%d' % (lim, SR), '-c:a', 'pcm_s24le', pre])
        os.replace(pre, out)
        i1, tp = loudness(out)
    m4a = os.path.join(HERE, 'sound.m4a')
    run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', m4a])
    i2, tp2 = loudness(m4a)

    v_rms = db(np.sqrt(np.mean(voice[talking > 0] ** 2)))
    m_under = db(np.sqrt(np.mean((music * gain)[:, talking > 0.99] ** 2)))
    m_free = db(np.sqrt(np.mean((music * gain)[:, talking < 0.01] ** 2))) if (talking < 0.01).any() else None
    info = dict(duration=dur, voice=script.get('voice'), model=script.get('model'),
                music_db=MUSIC_DB, duck_db=DUCK_DB, limiter_used=limited, samples_cut_flat=over,
                measured=dict(lufs=round(i1, 2), true_peak_dbtp=round(tp, 2), m4a_lufs=round(i2, 2), m4a_true_peak_dbtp=round(tp2, 2),
                              voice_rms_db=round(v_rms, 1), music_under_voice_rms_db=round(m_under, 1),
                              music_between_lines_rms_db=None if m_free is None else round(m_free, 1),
                              seconds_spoken=round(sum(p['seconds'] for p in placed), 1)),
                clips=[{k: v for k, v in p.items() if not k.startswith('_')} for p in placed])
    json.dump(info, open(os.path.join(HERE, 'voice', 'placed.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(json.dumps(info['measured'], indent=1))
    print('samples cut flat before the limiter: %d (%.1f ms in all; more than 10 ms fails)' % (over, over * 1000.0 / SR))
    ok = abs(i1 - TARGET_LUFS) <= 0.7 and tp <= PEAK_DBTP + 0.05 and tp2 <= -1.0 and m_under <= v_rms - 10 and over <= 0.010 * SR
    print('sound: %s (measured, not heard)' % ('all ok' if ok else 'CHECK THE NUMBERS ABOVE'))
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
