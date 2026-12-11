# The Unisay film

A 117.8 second product film, drawn by a web page and rendered frame by frame to video.
The words on screen carry the story, so it still reads with the sound off. The sound is a voice-over (15 short lines, made with ElevenLabs, kept in `voice/`) over a mild music bed (`music.wav`, `music.m4a`, made on this machine by `music.py` and cut to the film's own scene times). `voice.py` mixes the two into `sound.wav` / `sound.m4a`, and that is added at render time.

- Story, scene by scene: `STORYBOARD.md`
- Scene times and the moments music can land on: `timeline.json`
- The music: `music.py` (makes it), `music_check.py` (measures it), `music_map.json` (the notes it wrote)
- The voice-over: `voice/script.json` (the lines and their times), `voice/*.mp3` (the clips), `voice.py` (places them, mixes them with the music, measures the result), `voice/README.md`
- The page: `film.html` (+ `film.css`, `js/`)
- Real app screens used inside the phone frames: `assets/film/` (made from `assets/shots/` by `prep.py`)

`SCRIPT.md`, `composer.html` and `record.cjs` belong to the older Round 2 video and are not used by the film.

## Preview

The page reads its fonts from the repo's `node_modules` and its pictures from `video/assets`, so serve the repo folder, not `video/`:

```bash
npm install                       # once (fonts, playwright, qrcode)
python3 -m http.server 8123       # from the repo root
```

- Play in real time: `http://localhost:8123/video/film.html?play`
- Start playing from a moment: `http://localhost:8123/video/film.html?play&t=50`
- Look at one moment: `http://localhost:8123/video/film.html?t=42.5`
- Add `&smooth` to see a moment exactly as the renderer draws it (see "Smooth mode" below)

The real-time preview is only a preview: a laptop may drop frames. The rendered file never does.

## Render

`render.cjs` starts its own small file server and a headless Chromium, calls `FILM.seek(frame / fps)` for every frame,
takes the picture with the browser's `Page.captureScreenshot` and pipes it straight into ffmpeg. No frames are written to disk.
It needs `ffmpeg` and `ffprobe` on the PATH. Run it from the repo root.

```bash
# quick look: 960 x 540, 30 fps, about 1 minute
node video/render.cjs --draft

# the master: 3840 x 2160, 120 fps, 14,136 frames, with the voice-over and the music
node video/render.cjs --width 3840 --height 2160 --fps 120 --workers 3 --audio video/sound.m4a --out video/out/Unisay-Film-4k120.mp4

# the copy for the website and for laptops that cannot play 4K 120: 1920 x 1080, 60 fps
node video/render.cjs --width 1920 --height 1080 --fps 60 --workers 3 --audio video/sound.m4a --out video/out/Unisay-Film-1080p60.mp4

# a part of the film (the music is cut to the same stretch)
node video/render.cjs --width 3840 --height 2160 --fps 120 --from 20 --to 23 --workers 3 --audio video/sound.m4a --out video/out/part.mp4

# one picture (the last frame is the poster)
node video/render.cjs --still 117.8 --width 3840 --height 2160 --out video/out/poster.png
```

| Option | Meaning | Default |
|---|---|---|
| `--width`, `--height` | picture size, must be 16:9 | 1920 x 1080 |
| `--fps` | frames per second | 60 |
| `--from`, `--to` | part of the film, in seconds | the whole film |
| `--out` | the file to write | `video/out/...` |
| `--workers` | browser pages rendering at the same time, each with its own ffmpeg | CPU cores minus 1, at most 3 |
| `--crf` | quality (lower is better and bigger) | 16 (h264), 18 (hevc), 23 (draft) |
| `--codec` | `h264` or `hevc` | h264 |
| `--preset` | encoder speed preset | medium (veryfast for draft) |
| `--audio <file>` | sound to put under the film (`video/sound.m4a` is voice and music, `video/music.m4a` is the music alone; any file ffmpeg can read; with `--from` it starts at the same moment; cut or padded with silence to the picture's length, AAC 256k) | none |
| `--still <seconds>` | write one PNG and stop | - |
| `--jpeg <quality>` | send JPEG frames to ffmpeg instead of PNG (faster, slightly softer; 95 or more) | PNG |
| `--draft` | 960 x 540, 30 fps, crf 23, veryfast | - |
| `--timeline` | write `timeline.json` from the film itself and stop | - |
| `--plain` | turn smooth mode off (see below) | smooth mode on |
| `--progress <seconds>` | how often the progress line is printed | 5 |

What it does and checks:

- The frame range is cut into one piece per worker. Each piece is encoded on its own (libx264 or libx265, yuv420p,
  one closed key frame a second, bt709 colour tags, the frame rate set exactly) and the pieces are joined with ffmpeg's concat, with no re-encode.
- It prints frames done, frames per second and the time left.
- It stops with `RENDER FAILED` if the page reports an error, if the first frame is not exactly the size asked for,
  if a piece has the wrong number of frames, or if the joined film has the wrong number of frames.
- The file is written with `+faststart`, so it starts playing on a web page before it has fully loaded.

### Smooth mode

Every frame is rendered in the film's "smooth" mode (`FILM.setSmooth(true)`): moving things get their own layer, so a slow drift is placed between pixels and glides instead of stepping one whole pixel at a time, and the layers are thrown away and built again for each frame, so a frame never depends on the frames drawn before it. That second part matters because the workers each start in a different place: measured on 11 Dec, a frame drawn after a walk through the film and the same frame drawn on a fresh page were the same picture, byte for byte, at 11 of 11 test moments in smooth mode (10 of 11 with `--plain`). The cost: capture is about a quarter slower, and edges are very slightly softer when one still is enlarged to single pixels (not visible at normal size). `--plain` turns it off.

### How long it takes

It depends on the machine. Measured on 11 Dec on a 4-core cloud machine with software rendering, PNG frames, smooth mode, three workers: a 3 second piece at 3840 x 2160 and 120 fps (360 frames, seconds 20 to 23) took 42.7 s, which is 8.4 frames a second, and made a 2.4 MB file. At that speed the 14,136 frames of the master take about 28 minutes; busier scenes are slower, so allow 30 to 40 minutes and expect a file of about 150 MB (the master made on 11 Dec is 147 MB). The 960 x 540 draft runs at about 53 frames a second (70 s for the whole film).
4K at 120 fps in H.264 is above what many laptops and projectors can play smoothly; test the file on the real machine,
and keep the 1080p 60 copy as the safe one. `--codec hevc` gives a smaller 4K file where the player supports it.

## How the page works

- A 1920 x 1080 stage (`#fit`) is scaled to the window. The renderer makes the window as large as the picture
  (3840 x 2160 for 4K), so every frame is drawn at full size.
- `window.FILM = { duration, ready, seek(t), timeline, scenes, hits }`.
  `ready` is a Promise: fonts loaded, scenes built, every picture decoded.
- `seek(t)` sets every element from `t` alone. There are no CSS transitions or animations, no timers, no video and no
  clock; "random" values come from a fixed seed. `seek(a)` then `seek(b)` gives the same picture as `seek(b)` alone.
- The camera is one table in `js/film.js`; when the page loads it checks that the rows meet and cover the whole film, and stops with an error if they do not.
- `js/lib.js` easing, springs, word reveals, curves. `js/parts.js` the orb, avatars, the phone frame, icons, the wordmark.
  `js/film.js` the clock, the camera and the scene list. `js/scenes-a.js` scenes 1 to 3, `scenes-b.js` 4 to 7 (and the
  chapter rail and the employer's phone), `scenes-c.js` 8 to 12, `scenes-d.js` 13 to 15. `js/start.js` loads fonts and starts.
- A scene registers itself with `FILM.add(name, from, to, build)`; `build` returns the function that draws it at time `t`.
  Music moments are registered with `FILM.hit(t, kind, what)`.

After changing any timing, write the timeline again so it stays equal to the film, then make the music again (it is cut to the scene times and to the named moments) and measure it:

```bash
node video/render.cjs --timeline
python3 video/music.py          # about 1 minute: writes music.wav, music.m4a, music_map.json
python3 video/music_check.py    # must end with "music check: all ok"; the music's length must equal the film's
```

Then mix the sound again (the voice clips are placed by the times in `voice/script.json`, so move those too if a scene moved):

```bash
python3 video/voice.py --check  # only the table: where every line starts and ends
python3 video/voice.py          # about 40 seconds: writes sound.wav, sound.m4a, voice/placed.json; must end with "sound: all ok"
```

To change only the sound of a film that is already rendered, no frame has to be drawn again:

```bash
ffmpeg -i video/out/Unisay-Film-4k120.mp4 -i video/sound.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -movflags +faststart video/out/new.mp4
```

(Use `video/music.m4a` in place of `video/sound.wav` for a film with music and no voice.)

The new sound has to go on three files: the 4K 120 master, the 1080p 60 copy and the website copy.

- **In a fresh clone** only the website copy is there. `video/out/` (the masters) and `video/*.wav` are not in the repo.
  `python3 video/voice.py` makes `sound.wav` again (it uses `music.m4a` when `music.wav` is missing; `python3 video/music.py` makes that one, about 1 minute).
  The masters: ask the owner for the files they were sent, or render again with `--audio video/sound.m4a` (30 to 40 minutes for 4K 120).
- **The website copy** (`public/demo/Unisay-Film.mp4`: 1080p 60, a smaller picture encode than the 1080p master, sound at 160k).
  Never write onto the file you are reading:

```bash
ffmpeg -i public/demo/Unisay-Film.mp4 -i video/sound.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 160k -movflags +faststart /tmp/film-new.mp4
```

```bash
mv /tmp/film-new.mp4 public/demo/Unisay-Film.mp4
```

- **A new voice clip** needs the owner's ElevenLabs account: the ElevenLabs connector in a cloud session (and the host
  `elevenlabsusercontent.com` allowed, to download the clip), or a clip the owner makes on the ElevenLabs website. See `voice/README.md`.

`music.py` expects 15 scenes and keeps the tempo between 96 and 104 beats a minute; if a scene's length changes a lot, its beat count in `KNOTS` has to change too. The end card may be longer than its seven beats: the last chord rings out under the hold.

## The real screens and the real words

Every phone screen is a capture of the built app, and every Indian-language line the film animates is read from the app's
own state after the demo line was sent. Nothing in those languages was typed or changed by hand.

```bash
npx vite preview --port 4173 &    # the built app (npm run build first if dist/ is missing)
node video/capture.cjs            # sample household, light theme, no keys, browser clock on Monday 7 Dec 2026
python3 video/prep.py             # crops and sizes the pictures, writes assets/data.js (words, tap positions, the QR code)
```

The clock is set to a Monday so that the notes say "Friday to Sunday" and not "today" or "tomorrow".
The QR code on the end card is made on this machine with the repo's `qrcode` package and opens the web app (`/app` on the website), so a scan lands in the thing the film showed.
`capture.cjs` leaves the wide soft shadow under the big round buttons out of the pictures: at 4 times size the software renderer drew it as blocks. Nothing else on the screens is touched.
If the app's wording or look changes before the finale, run the two commands again and render again.

## Honest notes

- The film shows the sample household. There are no results from real homes in it.
- Sending is shown as five separate taps, with the words "One tap per helper. You press send."
- Her reply is shown as a voice note that goes through WhatsApp and is then shared into Unisay with a tap. It does not arrive by itself, and the film does not show her speech turning into text on its own (that step needs the voice key and was never run with a real one).
- "Photo to notes" is left out: it needs a paid key and was never run with a real one.
- The last chip says "Real app screens. Public code.": the repository is public but has no licence file.
- "Talk together" is not in the montage (it needs the internet and was never run on a phone); the person sheet with "A word a day" takes its place. Those words are AI-written and not yet read by a native speaker.
- The film was checked as pictures and numbers on a cloud machine. Nobody has watched it play at 4K 120 on the finale laptop or projector. Neither the voice (an ElevenLabs voice, Jessica, not a person) nor the music was listened to: both were measured. Whether the voice says "Unisay" and the names right is for a person to hear (`voice/README.md`).
- The competitor line is the allowed one: tracker apps keep the employer's books; none we found lets her hear or reply in her language.
