# The film's voice-over

15 short lines, one per scene, spoken by an ElevenLabs voice and mixed over the music by `../voice.py`.

- `script.json`: every line, the film time (seconds) where it starts, and the clip it comes from.
  A `cut` takes one sentence out of a longer clip so that it can land on its picture
  (the four names in scene 5, "You approve", "Unisay is the conversation").
- `01.mp3` to `15.mp3`: the clips as ElevenLabs made them on 11 Dec 2026. One take each.
  Voice: **Jessica** (id `cgSgspJ2msm6clMCkdW9`, a ready-made ElevenLabs voice, the same one the app uses for its notes),
  model `eleven_v4`. About 1,300 characters in all. The owner asked for Jessica and for a little feeling, "not more,
  clean and neat": each clip was given one or two tone tags in square brackets (`[warmly]`, `[calm]`, `[confident]`, ...).
  The tags are not spoken. The exact text sent for each clip is under `sent` in `script.json`.
  (A first set, made an hour earlier with another voice, was replaced and is not kept.)
- `placed.json`: written by `voice.py`: where every clip really sits, and the measured levels.

## How the lines were written

Two writers (one telling the story, one writing for a finale judge), an editor who merged them, and a skeptic who
checked every line against the screen and against the "Known limits" in `CLAUDE.md`. So the voice never says
"automatic", never says "no other app", gives no results from real homes, and its numbers are the numbers on screen.
"Whisper Flow" is spelled that way so the voice says it right; on screen it is Wispr Flow.

## To change a line

1. Make a new clip for that line with the same voice and model (ElevenLabs website or API; copy the text from `sent`
   in `script.json`, tone tag included) and save it over the old file.
   Clips 05, 10 and 13 are cut into sentences: a new take of one of them ALWAYS needs new cut numbers.
   `python3 video/voice.py --check` lists the pauses of each cut clip. Take the middle of the pause after each sentence
   (in clip 05 the sentence pauses are the wide ones, about 0.4 s; the short ones, about 0.2 s, are the commas after the names).
   The script stops if a cut lands on sound, but it cannot tell a comma from a full stop: afterwards compare the piece
   lengths in the table with these (11 Dec): 5a 2.38, 5b 1.60, 5c 1.62, 5d 1.87, 5e 1.65, 10a 1.00, 10b 1.71, 10c 2.14, 13a 6.84, 13b 3.31 s.
2. If its length changed, look at `python3 video/voice.py --check`: the table shows where each line starts and ends.
   A line that runs into the next one is first moved a little earlier, then played up to 8 percent faster;
   past that the script stops and the line must be shortened.
3. `python3 video/voice.py` writes `sound.wav` and `sound.m4a`. Put it on all three films (4K 120, 1080p 60, the website copy) as `../README.md` shows.

## Honest note

The mix was measured (loudness -16 LUFS, peaks, the music 13 to 14 dB under the voice), not heard:
nobody can listen in the cloud session that made it. Whether the voice says "Unisay" and the names
(Ramesh, Manoj, Sunita, Raju, Lakshmi, Odia) the way you would is for a person to hear.
