# Unisay - the finale film (final storyboard)

**Length 117.8 s. 15 scenes, no gaps. 3840 x 2160, 120 fps (14,136 frames). Music bed and, since 11 Dec, a voice-over.**
The on-screen text carries the whole story. The voice-over was added later without changing a frame: its lines and times are in `voice/script.json` (see `voice/README.md`).

This file is for the build team. It was brought up to date on 11 Dec after two independent reviews of the built film (see "After the review" below). For exact times, `timeline.json` is written from the film itself and is always right; where a "Motion" note below differs from it by a few tenths of a second, the timeline wins. The older files in this folder (`SCRIPT.md`, `composer.html`, `record.cjs`) belong to the Round 2 demo video: leave them as they are.

## Logline

You say it once, in your own mix of Tamil and English. Five helpers hear it, each in their own language. One of them answers in her own voice, and the month's bill writes itself. Other household apps keep the employer's books; Unisay is the conversation.

## How the three drafts were judged

| Draft | Strongest part | Weakest part | What the final takes |
|---|---|---|---|
| A - one morning in one home | The feeling: the same thing said five times, "22 days / 24 days", colour saved for the helper, the loop picture for "why it is different" | The product is not seen for 18 seconds; no proof beat | The problem beat, the people colours kept all film, lilac and coral voice colours, the loop, the sparks into the ₹204, the last frame as a poster |
| B - product first | The hook: one sentence becomes five scripts in the first seconds; the film follows the stage demo in order; "Both sides hear the same bill" | The opening sentence runs at 15 words a second (nobody can read it); the wordmark, the problem and the line then repeat the start | **The spine.** The hook (rebuilt so it can be read), the demo order, the top bubble that keeps the sentence on screen, the five separate WhatsApp taps, the reply passing through WhatsApp |
| C - the insight | The chapter rail, the date highlight that splits to milk and paper, the proof beat, the allowed competitor line | Opens on words only; "Hearing the words is solved" sits badly next to our own limit about noisy rooms; the 4.75 million line costs 4 seconds | The chapter rail, the date split, the proof beat, "None we found ...", the hand-off of one object from scene to scene |

Changes made for honesty while merging:

- The hook no longer shows the sentence as unreadable text. It shows one voice line becoming five notes, with two short lines to read.
- "Photo to notes" is not in the montage. It needs a paid AI key, was never run with a real key, and a judge who scans the QR code gets the keyless web app where the photo button does not appear. "Today at home" takes its place (it works with no key).
- The proof beat says "Public code", not "open source": the repository is public but has no licence file.
- The reply is shown coming back through WhatsApp and then being shared into Unisay. It is never shown as automatic.
- Sending says "One tap per helper. You press send."
- No market number, no pilot or user numbers, no bank or lender, no noisy-room claim, no competitor names or logos, no city.
- No real person's name anywhere. The website address is not printed as text (it holds a user name); the QR code carries it.

## Scene table

| # | Time (s) | Length | Scene | The one idea |
|---|---|---|---|---|
| 1 | 0.0 - 6.0 | 6.0 | Cold open | One voice becomes five notes in five languages |
| 2 | 6.0 - 13.4 | 7.4 | Today | Without it: call after call, and a month-end fight |
| 3 | 13.4 - 19.4 | 6.0 | The line | Wispr Flow removed typing. Unisay removes the work after. |
| 4 | 19.4 - 29.0 | 9.6 | 1 Speak once | The real sentence, said once |
| 5 | 29.0 - 39.6 | 10.6 | 2 Split by person | Four parts, four people, four languages |
| 6 | 39.6 - 50.0 | 10.4 | 3 Unisay noticed | It thinks past the sentence; the receipt |
| 7 | 50.0 - 55.8 | 5.8 | 4 Sent on WhatsApp | One tap per helper |
| 8 | 55.8 - 62.8 | 7.0 | 5 Heard in her language | She presses play and listens |
| 9 | 62.8 - 70.6 | 7.8 | 6 Answered in her voice | Her reply comes back, translated |
| 10 | 70.6 - 79.2 | 8.6 | 7 The books write themselves | Approve, and the bill is ₹5,500 |
| 11 | 79.2 - 85.4 | 6.2 | Ask your home | A question answered from the records |
| 12 | 85.4 - 91.8 | 6.4 | Also inside | Four more things, quickly |
| 13 | 91.8 - 103.4 | 11.6 | Why it is different | Others keep books; Unisay is the conversation |
| 14 | 103.4 - 111.4 | 8.0 | Proof | Tests, languages, offline, no account, no backend, real screens, public code |
| 15 | 111.4 - 117.8 | 6.4 | End card | Wordmark, tagline, QR code to the web app |

## After the review (11 Dec)

Two reviewers looked at the built film: one for the picture, one as a finale judge. What changed, scene by scene. Scene starts did not move, except that the proof scene and the end card each got 0.4 s more (the film went from 117.0 to 117.8 s and the music was rebuilt to it).

| Scene | What changed |
|---|---|
| All | Render "smooth" mode: slow drifts glide between pixels and every frame is drawn from a clean layer, so a frame never depends on the frames before it. The camera table is checked when the page loads (its rows must meet). |
| 1 | The orb is on screen in the very first frame. Line A is two rows: `At home,` / `you say it once.` It moves up before line B starts, so the two never touch. The labels say the job: `Ramesh · milk`, `Manoj · paper`, `Sunita · cook`, `Raju · ironing`, `Lakshmi · house help`, with the language in its own script. Note bubbles are larger (30 px). A small orb and wordmark sit top left through scenes 1 and 2, so the product has a name from the first second. |
| 2 | Each line is two balanced rows. The knot is a real scribbled tangle. The second line starts when the first has gone. |
| 3 | The block sits in the middle of the frame. Line 1 dims only after it has been read. The five threads pull back fully before scene 4. |
| 4 to 12 | Chapter titles are larger while they are new. `Ask your home` is chapter 8 and `Also inside` is chapter 9, so the rail never shows a title without a number. |
| 5 | The cards are tighter and their native lines larger (20 px, near-black). The yellow date highlight flies from `Friday to Sunday` in the sentence into the date words on each card. All four native boxes have one height. |
| 6 | Lakshmi's card lands large (1.3 times) on top of the noticed card, is held for a second, then takes its place in the row. The receipt pills stand still; only the amount counts, in a slot of fixed width. |
| 7 | The helper phones have a light screen and show the note in her script with a `Tap to listen` button, as on the page she opens. A tap ring lands on Sunita's button at 54.5: that tap is what takes the film into scene 8. The counter no longer jumps. |
| 8 | Lines and the Bengali block were moved so that nothing crosses the phone. `Paid leave. No pay cut.` comes at 59.5 and gets 2.85 s. |
| 9 | Honesty fix. The film no longer shows her words as typed Bengali text leaving her phone. She speaks (coral wave), a voice-note pill forms, goes through the WhatsApp mark to your phone, and a tap brings it into Unisay. A caption with the WhatsApp mark says `Her WhatsApp reply, shared into Unisay.` (46 px, 5.5 s). The quote starts at 65.3 and gets 5.0 s for its 12 words. |
| 10 | Every row comes 0.6 s earlier, so `Both sides hear the same bill.` gets 3.6 s. The total no longer pops at the end of its roll. |
| 11 | The number and its caption are centred under the question. |
| 12 | Four clean tiles with soft top and bottom edges and 44 px names: `Her pay slip`, `Her door`, `A word a day` (the person sheet, a real capture; it replaces Talk together, which needs the internet and was never run on a phone), `Today at home`. |
| 13 | Line 2 is three rows of 58 px: `None we found lets the` / `helper hear or reply` / `in her own language.` It comes at 94.0 (it used to come at 95.4) and stays readable to the end of the scene. On the right, a grey dot leaves `You` again and again and fades before it reaches Sunita: the picture of a message that is not heard. Line 3 comes at 100.0 after the grey half has finished sliding. |
| 14 | Five chips, one every 0.95 s from 104.1: `358 automated tests`, `Notes in 7 languages`, `Understands everyday sentences offline`, `No account. No backend.`, `Real app screens. Public code.` The last one gets 3.0 s. |
| 15 | The QR code is on screen from 111.5 and complete at about 112.3, so it can be scanned for 5.5 s. It opens the web app, not the front page. Two captions: `Scan to try it` and `No install. No account.` |
| Captures | Taken again. The wide soft shadow under the big buttons is left out of the captures (the software renderer drew it as blocks at 4 times size). Nothing else about the app's screens or words changed. |

Reading rule used everywhere: a line needs 0.35 s per word plus 0.8 s. "Needs / gets" is written beside each line below.

## The scenes

### 1. Cold open (0.0 - 6.0)

**Visuals.** Warm off-white. The periwinkle orb blooms at the left third. One near-black hand-drawn voice line (a waveform, as if you are speaking) flows out of it to the right. The line splits into four coloured threads, one per person, in the people's own app colours. Each thread reaches an avatar disc on a wide arc and opens into a small note bubble in that person's script (the app's own notes, see "Capture notes"). A fifth thread, dotted periwinkle with a small spark, reaches Lakshmi a moment later: a first hint of "Unisay noticed". Under each disc: the name and the language name in its own script (texture, not for reading).

**Text.**
- `At home,` / `you say it once.` (6 words, needs 2.9 s, gets 5.0 s; full strength for 2.2 s, then dimmed)
- `Five helpers hear it.` / `In five languages.` (7 words, needs 3.25 s; the rows get 2.8 s and 2.5 s, each needs 2.2 s and 1.85 s)
- Labels beside the discs: `Ramesh · milk हिन्दी` `Manoj · paper తెలుగు` `Sunita · cook বাংলা` `Raju · ironing ଓଡ଼ିଆ` `Lakshmi · house help தமிழ்`
- `Unisay` (small wordmark, top left, from 0.7 to the end of scene 2)

**Motion.** 0.0-0.5 orb springs up from a dot, its wave draws. 0.5 line A rises 24 px and sharpens. 0.5-1.6 the voice line flows right, redrawn every frame. 1.6-2.4 it splits into four threads with a soft elastic stretch. 2.4-3.4 threads land 0.2 s apart; each disc pops 0.1 s before, each bubble unfurls with a small overshoot. 2.7 line A moves up and dims to 50 percent, line B comes in word by word, holds to 6.0. 3.4-4.2 the dotted thread draws to Lakshmi, the spark twinkles. Slow push-in (scale 1.00 to 1.03) all scene; threads carry a travelling highlight. 5.6-6.0 the colours start to drain for scene 2.

### 2. Today (6.0 - 13.4)

**Visuals.** The same five discs, now grey, around a small dot marked `You`. The threads are gone. Beat a: a phone-call ring leaves `You` for one helper, then the next, then the next: five calls, each with a small recoil on the `You` dot. At two of the helpers the call turns into a question mark (the language does not match). Beat b: the call lines pull into a knot. Two tally cards slide in from left and right and do not agree. A rupee sign with a small question mark sits between them. This is the only grey moment in the film.

**Text.**
- `You` (label)
- `Today, every change is another phone call.` (7 words, needs 3.25 s, gets 3.3 s)
- `At month end, nobody agrees on the bill.` (8 words, needs 3.6 s, gets 3.7 s)
- `22 days` and `24 days` (numbers, on screen 2.6 s)

**Motion.** Line a in at 6.4, out at 9.7. Call rings fire at 6.6, 7.1, 7.6, 8.1, 8.6 along curved paths; question marks pop at 7.8 and 8.8. 9.4-10.2 lines pull into the knot (spring). Line b in at 9.7, holds to 13.4. Tally cards slide in at 10.5 and 10.8 and nudge each other; the rupee question mark pulses once a second. Camera drifts right 2 percent. Nothing leaves until the wipe of scene 3.

### 3. The line (13.4 - 19.4)

**Visuals.** The orb's hand-drawn wave sweeps across the frame left to right and wipes the knot away. Clean off-white, colour returns. Line 1 large, near-black, centred. A small line-art keyboard above it: its keys lift off and melt into one wave line (typing is gone). Line 2 in periwinkle under it, with `Unisay` as the handwritten wordmark, written stroke by stroke. As line 2 lands, the wave fans into five thin coloured threads that run off the right edge (the work is gone) and lead into scene 4.

**Text.**
- `Wispr Flow removed typing.` (4 words, needs 2.2 s, gets 2.2 s alone, then stays dimmed)
- `Unisay removes the work after you speak.` (7 words, needs 3.25 s, gets 3.3 s)

**Motion.** Wipe 13.4-13.9. Line 1 word by word from 13.9 (0.08 s apart). 14.2-15.6 keys lift and melt. 16.1 line 1 moves up and dims to 55 percent; line 2 from 16.1, wordmark writes in 0.6 s, complete at 16.7, holds to 19.4. Threads flow right from 16.9. Orb breathes (scale 1.00 to 1.04). 19.0-19.4 both lines slide left as the threads pull the camera right.

### 4. Chapter 1 - Speak once (19.4 - 29.0)

**Visuals.** The chapter rail appears top-left and stays until scene 12: a tiny orb, a chapter title and a thin progress line that always moves. The real app in a phone frame rises at the left third: Home, a tap on Talk, the talk panel with the orb. On the right two thirds the demo sentence appears word by word in large type, in three breaths, and the same words appear inside the phone. Tamil words are periwinkle, English words near-black; a small pill under the sentence says so. The five threads from scene 3 wait at the right edge.

**Text.**
- `1 Speak once` (chapter title: large for 1.3 s, then it docks into the rail and stays all scene)
- `Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.` (26 words, needs 9.9 s; on screen from 20.7 to 39.6, so it gets 18.9 s)
- `Tamil + English` (pill, all scene)

**Motion.** 19.4-20.0 phone springs up with a 4 degree tilt that eases flat. 19.6 chapter title in, docks at 20.9. 20.2 tap ripple on Talk, panel rises. 20.7-27.3 the sentence streams at speaking pace (about 4 words a second, a 0.35 s pause after each full stop); each word rises 14 px and goes from 30 percent to full. The orb's wave follows the word rhythm. 27.7 tap ripple on the round Finish button. 28.2-29.0 the sentence shrinks and glides to the top of the frame as a pale periwinkle bubble (still readable: text height at least 2.6 percent of the frame), the phone's review sheet slides up. Slow push toward the sentence, 3 percent.

### 5. Chapter 2 - Split by person (29.0 - 39.6)

**Visuals.** The sentence bubble sits across the top. All its words turn near-black and four underlines draw under its four parts in the people's colours: `paal vendam` mint, `paper vendam` sky, `Sunita akka ku two days paid leave` lilac, `Raju, school uniform mattum iron pannunga` yellow. `Friday to Sunday` gets the app's soft yellow date highlight, which copies itself and travels to both the milk part and the paper part: the moment that shows understanding, not transcription. Then four large cards deal out of the bubble into a row, each tied to its part by a thin thread. Each card is the app's review card rebuilt large: avatar, a big English caption, and under it the note in the helper's own script with a round play button (native lines captured from the app, never retyped). On the left the phone shows the real review sheet scrolling through the same four cards.

**Text.**
- `2 Split by person` (chapter title, large 1.6 s, then docked)
- Card 1: `Ramesh · Hindi` / `No milk, Friday to Sunday` (7 words, needs 3.25 s)
- Card 2: `Manoj · Telugu` / `No paper, Friday to Sunday` (7 words)
- Card 3: `Sunita · Bengali` / `Paid leave, Friday and Saturday` (7 words)
- Card 4: `Raju · Odia` / `Iron only the school uniform` (7 words)
- Native lines on the cards (texture, from the capture): see "Capture notes".

Each card is the newest for 2.1 s; the last one holds 2.7 s; all four stay on screen until 50.6, so the shortest stay is 13.7 s.

**Motion.** 29.2 chapter title in, docks at 30.8. 29.4-30.4 underlines draw, one every 0.25 s; the date highlight splits with a small stretch. Cards land at 30.6, 32.7, 34.8 and 36.9: each slides out of its phrase along its thread, turns 4 degrees to flat and lands with a soft bounce; the newest card is at full size, earlier ones ease to 88 percent. Each play button pulses once and a short waveform draws beside the native line as the card lands. The phone's sheet scrolls slowly the whole time; camera drifts right 1.5 percent.

### 6. Chapter 3 - Unisay noticed (39.6 - 50.0)

**Visuals.** The sentence bubble fades. The four cards rise into one tidy row with an empty fifth slot that glows softly in peach (Lakshmi's colour). Below the row the app's real "Unisay noticed" card rises, enlarged, with its spark icon, its sentence and its black button. A tap lands on the button and it turns into a tick. Lakshmi's card flies into the empty slot. Then the app's receipt line prints under the row like a till roll; two small sparks, mint and sky, travel from Ramesh's and Manoj's cards into the green amount, so it is clear the ₹204 is the milk and the paper. The phone shows the same thing on the real review sheet, ending with the real `Send to 5` button.

**Text.**
- `3 Unisay noticed` (rail)
- `Unisay noticed` / `You're away from Friday to Sunday. Lakshmi wasn't mentioned.` / `Add paid leave` (14 words, needs 5.7 s; the title is also in the rail; the sentence and button are 12 words, need 5.0 s, get 5.4 s)
- Card 5: `Lakshmi · Tamil` / `Paid leave, Friday to Sunday` (7 words, needs 3.25 s, gets 5.4 s)
- `1 sentence · 5 people · 5 languages · ₹204 off the bills` (10 words, needs 4.3 s, gets 5.2 s; it stays until 51.0)

**Motion.** 39.6-40.2 cards re-flow into the row (spring), slot pulses. 40.2 noticed card rises 80 px, glow breathes. 43.6 the button brightens. 44.8 tap ripple, button presses 4 percent and becomes a tick. 44.8-45.2 Lakshmi's card arcs into the slot with a small bounce and a peach glow. 45.4-45.8 the noticed card folds away. 45.8 the receipt strip prints left to right; `5`, `5` roll in like a counter by 46.6. 46.4-46.9 the two sparks fly; 46.6-47.3 the amount counts from ₹0 to ₹204 and settles with a 5 percent overshoot. Push in 3 percent on the noticed card, ease back as the fifth card lands.

### 7. Chapter 4 - Sent on WhatsApp (50.0 - 55.8)

**Visuals.** A tap on the real `Send to 5` button in the phone. The camera pulls back: five small helper phones stand in a shallow arc on the right, each with its person's avatar. On the employer phone the green WhatsApp stepper is tapped five separate times; with each tap one note travels along its coloured thread through a small real WhatsApp mark, and one helper phone lights up with a voice-note bubble in its script. A counter beside the stepper ticks from 1 of 5 to 5 of 5. Nothing here looks automatic.

**Text.**
- `Send to 5` (the real button)
- `4 Sent on WhatsApp` (chapter title, large 2.0 s, then docked)
- `One tap per helper. You press send.` (7 words, needs 3.25 s, gets 3.6 s)
- `1 of 5` ... `5 of 5` (counter)

**Motion.** 50.2 chapter title in, docks at 52.2. 50.6 tap ripple on `Send to 5`; the five cards fold into the phone. 50.8-51.4 camera pulls back (scale 1.0 to 0.86) as the five phones slide in, staggered. Taps at 51.4, 52.0, 52.6, 53.2, 53.8: a green ring on the stepper, the counter ticks, a bright dot shoots along the thread (0.35 s, this is where 120 fps shows), the target phone gives a 3 px buzz and lights up. Caption in at 52.2, holds to 55.8. 54.6-55.8 the camera starts pushing toward Sunita's phone.

### 8. Chapter 5 - Heard in her language (55.8 - 62.8)

**Visuals.** The heart of the film. The camera lands on Sunita's phone, large, right of centre: the real page she opens from WhatsApp, in Bengali, with the big periwinkle play button and her note. A tap on play. A wide soft lilac waveform flows out of the phone across the frame and the Bengali words light up one by one as they are read. The background takes a very soft lilac wash: the first warm colour since the grey scene. On the left, one line; then, directly under the Bengali note, its meaning in English.

**Text.**
- `5 Heard in her language` (chapter title, large 2.0 s, then docked)
- `Nothing to read. She just listens.` (6 words, needs 2.9 s, gets 3.2 s)
- `Paid leave. No pay cut.` (5 words, needs 2.55 s, gets 2.85 s)
- On her phone (from the capture): `বাড়ি থেকে বার্তা` and her note in Bengali.

**Motion.** 55.8-56.6 the push-in finishes; the other four phones slide away with parallax. 56.2 chapter title in, docks at 58.2. 57.4 tap ripple on play, the button becomes a pause mark, a ring expands. 57.4-62.6 waveform bars move every frame; the Bengali highlight glides word to word from 57.6 to 61.8. Line 1 in at 58.0, out at 61.2. Meaning in at 60.2, holds to 62.8. The phone floats 2 px up and down.

### 9. Chapter 6 - Answered in her voice (62.8 - 70.6)

**Visuals.** Sunita's phone stays on the right. She taps the mic. Her voice is a warm coral waveform (coral is used only for a helper speaking). Her reply is a voice note: a small coral pill with a play mark and bars (no typed words: the film must not look as if her speech turns into text by itself). The pill passes through a small green WhatsApp mark to the employer's phone, which slides in on the left, and a tap ring brings it into Unisay. There it becomes the real reply card, `Sunita · in Bengali`, and the English line is lifted out and set large in the centre. Two action chips appear under it.

**Text.**
- `6 Answered in her voice` (chapter title, large 2.0 s, then docked)
- `Her WhatsApp reply, shared into Unisay.` (6 words, needs 2.9 s, gets 5.5 s; with the WhatsApp mark)
- `Sunita · in Bengali` (card label)
- `"Didi, the gas is almost finished, and I need a ₹500 advance."` (12 words, needs 5.0 s, gets 5.0 s)
- Chips: `Add gas cylinder to shopping list` and `Approve ₹500 advance`

**Motion.** 63.0 chapter title in, docks at 65.0. 63.2 tap ripple on her mic, rings expand. 63.6-65.4 the coral ribbon travels right to left; the Bengali bubble types in 63.8-64.8. 64.6 the employer phone springs in. 65.0-65.4 the bubble passes the WhatsApp mark (the mark pulses); 65.2 the tap ring and its label appear, label out at 67.4. 65.6-66.4 the Bengali words cross-fade into the English quote word by word; `₹500` gets the app's soft yellow highlight; the quote holds to 71.0. 69.0 and 69.3 the two chips pop in. Camera slides left 4 percent with the ribbon.

### 10. Chapter 7 - The books write themselves (70.6 - 79.2)

**Visuals.** The employer phone moves to centre left. The `Approve ₹500 advance` chip is enlarged and tapped; it becomes a tick. A small `- ₹500` lifts out of the chip. The phone changes to the real Ledger tab with Sunita's bill. On the right, three large lines build like a receipt being written by an invisible pen; the `- ₹500` drops into the second line and the total rolls down to ₹5,500, big and periwinkle. Then two small speaker icons with waveforms appear at the two ends of the receipt, one for you, one for Sunita in Bengali (the real strip "Sunita hears, in Bengali" with its Play button is ringed on the phone).

**Text.**
- `Approve ₹500 advance` (3 words, on screen from 69.3, gets 2.7 s)
- `7 The books write themselves` (chapter title, large 2.0 s, then docked)
- `Salary ₹6,000` / `Advance - ₹500` / `To pay ₹5,500` (8 words, need 3.6 s, get 5.6 s)
- `Both sides hear the same bill.` (6 words, needs 2.9 s, gets 3.6 s)
- `You` and `Sunita · বাংলা` (speaker labels)

**Motion.** 70.8 the chip scales to 1.15. 71.8 tap ripple, chip presses and becomes a tick. 72.0 chapter title in, docks at 74.0. 72.0-72.6 the screen slides to the Ledger. Receipt lines write on at 73.6, 74.3 and 75.0 with a stroke reveal. 74.4-74.9 the `- ₹500` arcs from the phone into line two along a thin lilac thread. 75.0-75.8 the total rolls digit by digit from 6,000 to 5,500 and settles with a small overshoot. 76.2 the last line comes in and the two speaker waveforms play in turn until 79.2. Slow push toward the total.

### 11. Ask your home (79.2 - 85.4)

**Visuals.** The receipt slides up and away. Centre stage: a large rounded ask box with a mic; the question appears in it word by word as if spoken. The orb above it thinks: its wave speeds up and three thin threads dip into a small ledger icon and come back. The answer lands very large in periwinkle with a speaker and sound arcs beside it. The phone on the left shows the app's real answer sheet.

**Text.**
- `8 Ask your home` (chapter title, then docked)
- `How much do I owe Sunita this month?` (8 words, needs 3.6 s, gets 5.8 s)
- `₹5,500` / `Answered out loud, from your own records.` (8 words, needs 3.6 s, gets 3.6 s)

**Motion.** 79.2-79.5 the box springs in. 79.6-80.8 the question streams, holds to 85.4. 80.9-81.8 the orb thinks. 81.8 `₹5,500` drops in with a bounce, the line under it fades up, the sound arcs ripple outward until 85.4. 85.0-85.4 everything eases back 3 percent for the montage.

### 12. Also inside (85.4 - 91.8)

**Visuals.** Four rounded tiles spring into a row, each a real screen crop with a tiny live detail: (1) the pay slip page in Bengali with its green "It is correct" button; (2) her door, the page with six picture buttons and one mic; (3) the person sheet with today's word in her language and the next festival; (4) the Ask tab showing "Today at home". The orb sits small above the row with a thread to each tile.

**Text.**
- `9 Also inside` (chapter title, then docked)
- `Her pay slip`
- `Her door`
- `A word a day`
- `Today at home`

11 words in all; the tiles come at 86.0, 87.2, 88.4 and 89.6 and stay to 91.7; the last one gets 2.15 s for its 3 words (needs 1.85 s).

**Motion.** 85.6 the rail label changes. Tiles spring in at 86.0, 87.2, 88.4 and 89.6 (scale 0.8 to 1.0 with overshoot), each with a slight tilt that eases flat; the row drifts left 40 px the whole time. Loops inside the tiles (1.5 s): the slip total ticks in, a picture button is pressed, the bubbles swap, a line of the brief fades up. 91.3-91.8 the tiles fly along their threads into the orb; the rail fades out.

### 13. Why it is different (91.8 - 103.4)

**Visuals.** Clean canvas, split in two. Left half, cool grey and almost still: a line-art ledger grid, a calendar tick and a rupee sign as icons, ticks filling its rows one by one. No app names, no logos. Right half, warm and alive: the orb at the centre of a loop between `You` and Sunita's lilac avatar. Your near-black voice line goes out, her coral line comes back, and each time the loop closes, a small ledger page under it gains one line. On the loop sit three icons already known from the film: the orb's wave (said once), an ear with the lilac wave (heard), a mic with the coral wave (answered). For line 3 the grey half slides back and the loop takes most of the frame; a thin thread runs from the loop into the grey ledger, which now fills from the conversation.

**Text.**
- `Household tracker apps keep the employer's books.` (7 words, needs 3.25 s, gets 3.3 s alone)
- `None we found lets the helper hear or reply in her own language.` (13 words in three rows, needs 5.35 s; at full size from 94.0 to 99.6, which is 5.6 s from its first row, then smaller but still readable to the end of the scene: about 9 s in all)
- `Unisay is the conversation. The books follow.` (7 words, needs 3.25 s, gets 3.3 s)

Lines 1 and 2 stay on the left until the end of the scene, smaller and dimmed to 72 percent: still readable.

**Motion.** 91.8-92.4 the divider draws top to bottom, the grid draws in. Line 1 in at 92.1; a tick fills a row every 0.4 s. Line 2 in under it at 95.4. 99.6 the right half wipes in with the orb; the loop turns once every 2.4 s with a bright dot travelling on it. 100.1 line 3 in word by word, in large periwinkle type; the divider slides left until the right side has 70 percent of the frame. 101.0-103.0 the thread draws into the grey ledger and its rows fill. Slow push-in on the loop. 103.0-103.4 the loop tightens toward the centre.

### 14. Proof (103.4 - 111.4)

**Visuals.** The loop becomes a field of 358 small dots that sweep from grey to periwinkle in one diagonal wave (each dot is a test). Five plain chips then set in a calm two-row layout, near-black on white cards, each with a small line-art icon: a tick, a speech bubble with scripts, a crossed-out cloud, a house with no cable, an open bracket. The most sober screen of the film.

**Text.**
- `358 automated tests`
- `Notes in 7 languages`
- `Understands everyday sentences offline`
- `No account. No backend.`
- `Real app screens. Public code.`

19 words in all. The first chip is up for 6.7 s and the last one (5 words, needs 2.55 s) for 3.0 s; each chip gets more than it needs on its own.

**Motion.** 103.4-105.0 the dot wave runs corner to corner, then keeps a slow shimmer behind the chips at 25 percent. Chips rise at 104.1 (the number counts up to 358), 105.05, 106.0, 106.95 and 107.9, each with a soft spring and its icon drawing itself. Camera drifts up 2 percent. 110.8-111.35 every dot flows to the centre and gathers into the orb.

### 15. End card (111.4 - 117.8)

**Visuals.** Calm off-white. The orb at centre left with its hand-drawn wave, the handwritten `Unisay` wordmark writing itself beside it, the tagline under it in Google Sans. On the right, a QR code to the web app in a white rounded card (near-black on white, a clear quiet zone, at least a fifth of the frame height), with a short pointer under it. Five tiny dots in the five people colours rest in a row at the very bottom: a last quiet reminder of the home. The music resolves on the wordmark.

**Text.**
- `Unisay` (wordmark)
- `Speak once. Run the home.` (5 words, needs 2.55 s, gets 4.95 s)
- `Scan to try it` (4 words, needs 2.2 s, gets 4.95 s)
- `No install. No account.` (4 words, needs 2.2 s, gets 4.5 s)

**Motion.** 111.3 the orb settles. 111.45 the QR card comes in on a spring and its modules fade in as a diagonal wave from 111.6 to about 112.3; from 113.2 the card is pinned perfectly still and sharp so it can be scanned (5.5 s with the code complete). 111.6-112.4 the wordmark is drawn as a pen stroke. 112.4 the tagline rises word by word. 112.5 and 112.95 the two captions under the code. To the last frame the orb breathes, its wave keeps travelling, the five dots bob in a slow wave and the camera pushes in 1 percent. No fade to black: the last frame is the poster for the website.

## Look and feel

- **Canvas.** 3840 x 2160, 120 fps, 117.8 s, 14,136 frames. Render from a frame-number clock (frame / 120), never from real time, so every frame is exact.
- **Colours (the app's own, from `src/app/app.css` and `src/lib/seed.ts`).** Background `#f4f3ef`. Type `#1b1b1a`. Accent periwinkle `#5a60d8`, soft accent `#ecedfc`. WhatsApp green `#1fa855`. Coral `#e5775c` only for a helper's voice. Lilac wave for Sunita hearing. People: Sunita `#F0D7FF`, Ramesh `#CFF5DC`, Raju `#FFE58A`, Lakshmi `#FFD1C2`, Manoj `#C9E4FF`. Each person keeps their colour from the first second to the last frame.
- **Type.** Google Sans for Latin; the bundled Noto Sans fonts for Devanagari, Telugu, Bengali, Odia and Tamil (all in `node_modules/@fontsource-variable/`, no web fonts). The wordmark is the app's handwritten one. Headline lines 7 to 9 percent of frame height. Captions at least 4 percent. Small labels never under 2.6 percent. Never more than two new lines to read at once. Native-script text is texture: the meaning is always in a large English line.
- **Chapter rail.** Top-left from scene 4 to scene 12: tiny orb, title, a thin progress line that always moves. A new chapter title first shows large (about 2 s), then docks into the rail and stays readable there.
- **Phones.** One phone frame design for all phones (thin near-black bezel, 9 percent corner radius, soft shadow). Screens are real captures of the built app, taken at 4x device scale so they stay sharp when the camera pushes in.
- **Motion.** Calm and continuous. Every scene has a slow camera push or drift, a breathing orb or a travelling wave, so nothing is still for more than about a second: that is what makes 120 fps visible. Spring easing on every entrance (overshoot 4 to 6 percent). No hard cuts: each scene hands one object to the next (voice line to threads, threads to phone, sentence to cards, cards to notes, play button to mic, the ₹500 into the bill, tiles into the orb, loop to dots, dots to orb). Light motion blur only on fast moves (thread dots, counters, card flights). Taps are a finger-size ring that expands and fades; no cursor.
- **Sound.** One soft music bed made on this machine (no downloads, no outside services), with gentle accents on the taps, the card landings and the ₹5,500. A calm voice-over was added on 11 Dec (15 short lines, `voice/script.json`); the music sits well under it. It must still read perfectly with the sound off.
- **Dashes.** Plain hyphen only, in every text, comment and file name.

## Capture notes (checked on 11 Dec against the code)

- **Fix the browser clock before capturing.** Today is a Friday, so the app writes "today" and "tomorrow" on the cards. With the clock on Monday 7 Dec 2026 (`ctx.clock.install({ time: new Date('2026-12-07T10:00:00') })`, the same way `scripts/qa/layout-stage.cjs` does it with `DAY=`), the offline parser gives exactly this for the demo line:
  - Ramesh: `Ramesh, no milk needed from Friday to Sunday.` / `Ramesh, शुक्रवार से रविवार तक दूध मत देना।`
  - Manoj: `Manoj, no newspaper needed from Friday to Sunday.` / `Manoj, శుక్రవారం నుండి ఆదివారం వరకు పేపర్ వద్దు.`
  - Sunita: `Sunita, you have paid leave on Friday and Saturday - no salary cut.` / `Sunita, শুক্রবার থেকে শনিবার পর্যন্ত আপনার ছুটি, টাকা কাটা হবে না।`
  - Raju: `Raju, iron only the school uniform.` / `Raju, କେବଳ ସ୍କୁଲ ୟୁନିଫର୍ମ ଇସ୍ତ୍ରି କରନ୍ତୁ।`
  - Noticed: `You're away from Friday to Sunday. Lakshmi wasn't mentioned.` with the button `Add paid leave`
  - Lakshmi (after Add): `Lakshmi, you have paid leave from Friday to Sunday - no salary cut.` / `Lakshmi, வெள்ளி முதல் ஞாயிறு வரை உங்களுக்கு லீவு, சம்பளம் பிடிக்க மாட்டோம்.`
  - Receipt: 4 people, 4 languages, ₹204 before Add; 5 people, 5 languages, ₹204 after Add (3 days x 2 packets x ₹30 plus 3 papers x ₹8).
  These lines are listed so the capture can be checked. In the film, take the native text from the capture itself; do not retype it.
- Sunita's demo reply in the app: `দিদি, গ্যাস প্রায় শেষ, আর আমার ৫০০ টাকা অ্যাডভান্স লাগবে।` / `Didi, the gas is almost finished, and I need a ₹500 advance.`
- The Ask answer in the app reads: `Sunita's bill for December is ₹5,500. That is monthly salary ₹6,000, minus ₹500 advance already paid.` The real Ledger rows are `Monthly salary` and `Advance already paid`; the three big receipt lines in scene 10 are the film's own short form.
- Capture with the sample household only (Reset demo twice on `/stage`, or the app's sample home). The page a helper opens from WhatsApp can show the employer's name from Settings: leave it empty or neutral. Do not reuse the pictures in `docs/finale/guide/`: some show a real first name or an initial.
- Capture from the build already served on `http://localhost:4173` (light mode, Settings on "English mix", no keys). Do not run `npm run build`, do not stop that server.
- The QR code is made on this machine with the repo's `qrcode` package and opens the web app (`.../app`), so a scan lands in the thing the film just showed. The address is not printed as text.
- In scene 7 the counter `1 of 5` to `5 of 5` is the film's own graphic (the real button reads `Send on WhatsApp · 5`, then `Next: <name> · 2 of 5`). In scene 9 the hop "her voice note, through WhatsApp, then shared into Unisay" is drawn as a graphic; the reply card and chips on the employer phone are a real capture. Turning her voice note into words needs the voice key and the internet and was never run with a real key: the film shows the sharing, it does not show a transcript appearing by itself.

## Claims checked against "Known limits"

| On screen | Why it is safe |
|---|---|
| `One tap per helper. You press send.` | The exact limit: no automatic sending |
| `Her WhatsApp reply, shared into Unisay.` | Replies come back on WhatsApp and the employer brings them in; a tap is shown, nothing is automatic |
| `Both sides hear the same bill.` | The Ledger reads the bill to the employer and has "Sunita hears, in Bengali" |
| `Household tracker apps keep the employer's books.` / `None we found lets the helper hear or reply in her own language.` | The allowed competitor line; no names, no "no other app" |
| `358 automated tests` | `npm run test:parser` prints 358/358 |
| `Notes in 7 languages` | English, Hindi, Bengali, Odia, Tamil, Telugu, Kannada templates |
| `Understands everyday sentences offline` | The offline parser; not claimed for everything, and nothing about hearing |
| `No account. No backend.` | State is on the phone; there is no backend. ("No server" was dropped: the website itself is served from one.) |
| `Real app screens. Public code.` | Every phone screen is a capture of the built app; the repository is public; there is no licence file, so not "open source" |
| `No install. No account.` (under the QR code) | The code opens the web app in the browser; it has no sign-in |
| `A word a day` tile | A capture of the person sheet with the sample household; the words are AI-written and not yet read by a native speaker |
| Pay slip tile | Shown only as "Her pay slip"; nothing about banks or lenders |
| Left out on purpose | Market numbers, pilot or user results, noisy-room hearing, photo to notes, any city |
