#!/usr/bin/env python3
"""Turns the raw captures (assets/shots, 4x) into the pictures the film uses (assets/film, 3x of a 390 px phone)
and writes assets/data.js (the app's own words, tap positions, strip sizes, the QR code).
Run after capture.cjs:  python3 video/prep.py
"""
import json, os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, 'assets', 'shots')
OUT = os.path.join(HERE, 'assets', 'film')
os.makedirs(OUT, exist_ok=True)
data = json.load(open(os.path.join(HERE, 'assets', 'data.json'), encoding='utf-8'))
D = data['dsf']          # device scale of the captures
S = 3                    # device scale of the film pictures
BG = (244, 243, 239)

def load(name):
    return Image.open(os.path.join(SHOTS, name + '.png')).convert('RGB')

def down(im, s=S):
    if s == D:
        return im
    return im.resize((round(im.width * s / D), round(im.height * s / D)), Image.LANCZOS)

def save(im, name, s=S):
    down(im, s).save(os.path.join(OUT, name + '.png'))
    print('film', name, down(im, s).size)

def css(v):
    return int(round(v * D))

# Whole screens.
for src, dst in [('home', 'e-home'), ('talk-0', 'e-talk0'), ('wa-0', 'e-wa0'), ('wa-1', 'e-wa1'), ('wa-2', 'e-wa2'), ('wa-3', 'e-wa3'),
                 ('wa-4', 'e-wa4'), ('wa-5', 'e-wa5'), ('home-reply', 'e-reply'), ('home-approved', 'e-approved'), ('ledger', 'e-ledger'),
                 ('answer', 'e-answer'), ('listen', 's-listen'), ('listen-playing', 's-playing'), ('listen-hearing', 's-hearing')]:
    save(load(src), dst)
for src, dst in [('slip-tall', 't-slip'), ('door', 't-door'), ('person', 't-person'), ('ask-today', 't-today')]:
    save(load(src), dst, 2)

# The home screen as it looks behind the talk panel: the app blurs it by 6 px and lays its scrim (36 percent) on it.
from PIL import ImageFilter
home = load('home').filter(ImageFilter.GaussianBlur(6 * D))
save(Image.blend(home, Image.new('RGB', home.size, (18, 18, 16)), 0.36), 'e-blur')

# The answer sheet alone (it slides up in the film).
ans = load('answer')
save(ans.crop((0, int(data['rects']['answer']['y'] * D), ans.width, ans.height)), 'answer-sheet')

# The talk panel in pieces, so the film can let it grow as the words come (as the real panel does).
r = data['rects']
t0 = load('talk-0')
pt = r['talkPanel']['y']
t0.crop((0, css(pt), t0.width, css(r['talkOrb']['y']))).save(os.path.join(OUT, 'talk-top-raw.png'))
save(t0.crop((0, css(pt), t0.width, css(r['talkOrb']['y']))), 'talk-top')
save(t0.crop((0, css(r['talkText']['y']), t0.width, css(r['talkText']['y'] + r['talkText']['h']))), 'talk-hint')
row_y = r['talkText']['y'] + r['talkText']['h']
save(t0.crop((0, css(row_y), t0.width, t0.height)), 'talk-row')
os.remove(os.path.join(OUT, 'talk-top-raw.png'))

# The review sheet as one long strip (before and after "Add paid leave"), and its bottom bar.
strips = {}
for tag in ('reviewA', 'reviewB'):
    info = data[tag]['info']; end = data[tag]['end']; tops = data[tag]['tops']
    y0 = int(info['sheet']['y'] * D)             # sheet top, device px (the fraction is dropped the same way everywhere)
    total = css(info['scrollH'])
    strip = Image.new('RGB', (390 * D, total), BG)
    for i, top in enumerate(tops):
        im = load(f'{tag}-{i}')
        last = i == len(tops) - 1
        bar_top = css(end['sticky']['y']) if last else css(info['sticky']['y'])
        skip = 0 if i == 0 else 40 * D          # below the sheet's round top corners
        piece = im.crop((0, y0 + skip, im.width, bar_top))
        strip.paste(piece, (0, top * D + skip))
    name = 'strip' + tag[-1]
    save(strip, name)
    # The bar, from the last capture (nothing lies behind it there). Its top fades in, as the app's own bar does.
    im = load(f'{tag}-{len(tops) - 1}')
    bt = css(end['sticky']['y'])
    bar = im.crop((0, bt, im.width, bt + css(end['sticky']['h']))).convert('RGBA')
    bar = down(bar)
    px = bar.load(); fade = 12 * S
    for y in range(min(fade, bar.height)):
        a = int(255 * y / fade)
        for x in range(bar.width):
            p = px[x, y]; px[x, y] = (p[0], p[1], p[2], a)
    bar.save(os.path.join(OUT, 'bar' + tag[-1] + '.png'))
    strips[name] = {'h': info['scrollH'], 'client': info['clientH'], 'max': info['scrollH'] - info['clientH'], 'sheetY': info['sheet']['y'],
                    'barY': info['sticky']['y'], 'barEndY': end['sticky']['y'], 'barH': info['sticky']['h']}
data['strips'] = strips

qr = json.load(open(os.path.join(HERE, 'assets', 'qr.json')))
data['qr'] = qr
with open(os.path.join(HERE, 'assets', 'data.js'), 'w', encoding='utf-8') as f:
    f.write('// Written by prep.py from the capture. Do not edit by hand: the Indian-language text here is the app\'s own.\n')
    f.write('window.FILM_DATA = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n')
print('data.js written')
