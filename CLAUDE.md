# Unisay - project handoff for Claude

Read this first. It is the full context for continuing work on this repo in a new Claude session, on any surface (Claude Code in the cloud, on a laptop, or claude.ai with the repo attached). Nothing from earlier chats is needed: everything that matters is here or linked from here.

## Start here (new session checklist)

1. Read this whole file once. Then read `docs/ROAST.md` (what was wrong, what was fixed, what is still open).
2. `git checkout claude/trusting-franklin-odomdo && git pull`, then `npm install`.
3. `npm run test:parser` must print **797/797 passed**. If not, stop and find out why before changing anything.
4. Ask the owner what they saw on their phone for the "only the phone can prove" checks (section "Open: things only the owner can test"). That is the most likely next task.
5. Before every push: run the checks in "Verify before you push". Every push rebuilds the APK and redeploys the website the judges will use.

## What this is

**Unisay - Speak once. Run the home.** A voice-first app for Indian households. The employer speaks once, in English, Tamil, Hindi or a mix (Tanglish, Hinglish, Kanglish). Unisay splits the sentence by person, writes each helper (cook, maid, milkman, newspaper, press-wala, driver) a short note in their own language (Hindi, Kannada, Bengali, Odia, Tamil, Telugu, English), reads it aloud for helpers who can't read, delivers it on the helper's own WhatsApp, takes their replies, and keeps a monthly ledger both sides hear. People are added by voice too ("Sunita is my cook, she speaks Bengali, salary 6000").

Built for the **Voice-First India hackathon (Scaler x Wispr Flow)**. Round 1 (idea, originally called GharBolo) and Round 2 (prototype, video, deck) are done.

**Status: shortlisted for the Finale, 13 December 2026, Scaler campus, Electronic City, Bengaluru.** Check-in 7:30 am, finale closes 8:00 pm. The demo is live, in person. Everything below serves that day. Demo stability beats new features: after 11 Dec, change only what the owner reports as broken.

## Where things stand (last updated 10 Dec 2026)

- 10 Dec (Opus 5.5 session, after a founder's LinkedIn comment: "most voice products are excellent at transcription and weak at deciding what to do with the sentence"): **Unisay noticed** (forgotten helpers when the family is away), the **money receipt** (people, languages, ₹ off the bills, on the review sheet and the stage line), **Ask your home** (questions answered from the records, never sent), and a judge pass that fixed 11 parser problems and added 6 kinds of questions (see `docs/ROAST.md` 6c). Kit and guide updated with the new opening line and demo steps. All work is pushed.
- 10 Dec, later: the owner asked to fix all 33 remaining weaknesses (`docs/ROAST.md` 6d). Added: suggestions for guests, salary / price changes and cancelled leave (`noticeAll`), names in Tamil / Hindi / Kannada script (`src/lib/translit.ts`), "every Sunday", "20 la irundhu 27 varai", "is sick", clothes words in native script, stricter question detection, Opus -> Sonnet when slow (`isSwitchedForSpeed`), stage with 4 helpers + pre-flight status + QR to the web app, paste a WhatsApp reply (`src/lib/reply.ts`), introduction / consent note (`noteKey: 'intro'`), backup (`src/lib/backup.ts`), privacy switch (`localOnly`), app language en / ta / hi (`src/lib/uiText.ts`, `appLang`), home-screen web app (manifest), no fake UPI ids, sourced worker numbers, deck slide, landing features + screenshots + what's-new clip.
- 10 Dec, evening (Fable 5.2 session, the owner asked for custom jobs, an AI chat, one two-sided feature, smoother tabs, centred pictures and a full test): **custom jobs with an emoji** (`src/lib/jobs.ts`, `JobPicker`), the **Ask tab** (chat with Unisay: `src/lib/assistant.ts`, `src/app/screens/Ask.tsx`, streaming `chatClaude` in `brain.ts`), the **pay slip a helper keeps** (`src/lib/slip.ts`, `/p/#...`), **"Remember that ..."** (`src/lib/memory.ts`), smoother tab switching (CSS instead of framer-motion for the pill and the page change), `docs/WHY-VOICE-APPS-FAIL.md` + `docs/research/voice-apps-brief.md`, and `docs/ROAST.md` 6e (what was added, the bugs testing found, the bugs a second code review found and their fixes, what is still weak). Tests went 186 -> 250.
- **That evening's work is live.** The owner said yes on 10 Dec, so `claude/friendly-fermi-71fjug` was fast-forwarded into `claude/trusting-franklin-odomdo` (APK + website rebuilt). Both branches hold the same commits. Last added that night: **"Today at home"** (`homeBrief` in `src/lib/ask.ts`: "What is happening at home today?" gives who is off today and tomorrow, replies, notes not yet on WhatsApp, shopping, month-end bills; first starter in the Ask tab).
- **10 Dec, night** (same session; the owner asked "fix all the point" after a judge's-eye re-analysis, `docs/ROAST.md` 6f): the helper's side. **Hindi-voice fallback** (`toDevanagari` in `src/lib/translit.ts`, used by `speak`): a phone with no Odia / Bengali / Telugu / Kannada / Tamil voice reads the same words in Devanagari with its Hindi voice. **Spoken reply on the listen page** (mic -> her words -> hear back -> WhatsApp as text). **Her voice note into Unisay**: `transcribe` in `brain.ts` (ElevenLabs speech-to-text), `receiveVoiceReply` in `reply.ts`, "Add voice note" in the person sheet, and an **Android share target** (hold the message in WhatsApp -> Share -> Unisay -> tap the person: `handleOnNewIntent` in `UnisayNative.java`, `src/lib/inbox.ts`, `IncomingSheet`). Tests 250 -> 259, new check `scripts/qa/voice-reply.cjs` (27). None of it was run on a real phone or with a real key.
- **11 Dec** (same session; the owner asked "what else can make this unique" and then "build everything and push"): fourteen features that go past one note, `docs/ROAST.md` 6g. **Her door** (`/d`, `src/lib/door.ts`, `src/pages/Door.tsx`: a link she keeps, she speaks first by voice or six picture buttons), **thank you** (`noteKey: 'thanks'`, button + by voice), **sent, heard, understood** (`src/lib/understood.ts`), **festival sense** (`src/lib/festivals.ts`), **one word a day** (`src/lib/words.ts`), **the shop's number** on the shopping list, **Today at home at 7 am** and **timed reminders** (`src/lib/reminders.ts`), **her passbook** (`src/lib/passbook.ts`, on the slip page), **talk together** (`src/lib/talk.ts`, `TalkPanel`), **photo to notes** in the Ask tab (`src/lib/photo.ts`), **house guide** (`houseGuide` in `memory.ts`), **month end for everyone** on the Ledger, **language from her voice** (`src/lib/hearLang.ts`). An independent review then found 14 bugs in it (reminders eating days, a festival word taking over bill questions, false "understood" marks, the passbook adding another person's pay, private facts in the house guide); all are fixed with tests, listed in 6g. Tests 259 -> 349, new check `scripts/qa/more.cjs` (70). The stage script did not change. None of it was run on a real phone or with a real key.
- **11 Dec, later** (the owner asked "can we fix these issues" about the four things the voice-app analysis left unsolved; `docs/ROAST.md` 6h). Two could be helped in code: **Stronger listening** (`src/lib/ears.ts`, pref `strongEars`, off by default, needs both keys: record, then ElevenLabs reads the words instead of the phone's recogniser; one failure turns it off until the app is reopened) and **"How many notes have I sent?"** (`useSoFar` in `ask.ts`: the home's own numbers for a trial). Two cannot without a server and stay "next": a phone call for helpers with no smartphone, automatic WhatsApp sending. The Android manifest now asks for `MODIFY_AUDIO_SETTINGS` (recording inside the WebView needs it; "language from her voice" would likely have failed without it). Never run with a real key or in a noisy room. The owner then spotted two switches in the Settings "Notifications" row: the 7 am summary now has its own row ("Today at home"), and `more.cjs` fails if a Settings row holds two switches.
- **11 Dec, evening** (the owner asked "check the whole app for other bugs like this" after the two switches; `docs/ROAST.md` 6i). A new check, `scripts/qa/eyes.cjs`, walks every screen and sheet in five set-ups, takes scrolled pictures and runs rules on each (one switch per row, named controls, no "undefined", no empty box, nothing lying on another control, no cut text, no cut grey hint, nothing sticking out of its card, no cut list box, readable words on their box, no squeezed icon); every picture was then read by eye. Sixteen things fixed (table in 6i): grey hints cut in four boxes (`useFitHint` in `src/app/ui/fitHint.ts` sets `--hint`; the small mic in the Home box hides under 350 wide), "Her link" / "her message" shown for men, a stale insights summary after the numbers changed, "31 days worked" read aloud while the slip said 28 + 3 paid leave (`daysWorked` in `ledger.ts`), an error in the Ask tab signed "Answered on this phone", and narrow-phone / dark-mode / Easy-mode layout slips (the Ledger calendar falling off its card at 320 wide, cut list boxes on the add-people card, the review sheet's bottom bar in Tamil, the helper-phone title, black words on dark gold). Grid columns that hold text use `minmax(0, 1fr)`, never a bare `1fr`. Tests stay 349 (one slip test was made stronger). Seen in a browser only, not on a real phone.
- **11 Dec, night** (the owner uses Wispr Flow and asked for hearing as strong as that, "can we build our engine"; `docs/ROAST.md` 6j). A speech engine cannot be built in two days, but a dictation app's quality is a strong reader plus a personal dictionary plus a clean-up by a language model, and Unisay has all three places. Added to **Stronger listening**: the reader is told this home's own words (`listenTerms` in `ears.ts`: the people's names and the jobs made here, sent as ElevenLabs `keyterms`), and the newest reader `scribe_v3` is asked first, then `scribe_v2`, then `scribe_v1` (a refused model or word list is not asked for again in that session). Both were read in the ElevenLabs manual on 11 Dec and tested only against a fake server. Still off by default; never run with a real key.
- **11 Dec, late** (the owner turned on multi-agent review; `docs/ROAST.md` 6k). Ten reviewers ran the stage on a "bad day", checked the numbers and compared the papers with the app; a second reader tried to disprove each finding (46 found, 41 confirmed). The fixes were then reviewed again the same way (16 found, 15 confirmed, all fixed). **The one that mattered: on 13 Dec the stage demo would have ended with Sunita at ₹5,000, not ₹5,500** (a sample advance dated "the 12th" only showed from the 13th; every check ran on the real clock). The seeded advance is gone and the checks can now run on any day (`DAY=2026-12-13 node scripts/qa/layout-stage.cjs`; tests for 11, 12, 13, 14 and 31 Dec). Also: Cancel really cancels (`run` and `hearing` counters in `Flow.tsx`), a double tap on a demo reply sends once, the Ask tab answers from the records after 10 s of silence from Claude, one slow voice answer no longer makes every Play wait 7 s (`unisay:voiceDown`, one minute), the spoken bill says the right unit word (litres, cans), a toast when the browser cannot save, and the papers now say what the app does (with a key Claude reads every instruction; privacy answer; no loan claim). New check `scripts/qa/bad-day.cjs` (14). Tests 349 -> 358. Left on purpose (table in 6k): an advance above the month's pay is shown but not carried into the next month, and seven smaller things off the stage script. Browser and fake services only.
- **11 Dec, night, last** (the owner said: "I am doing it overall for India", so no pilot city, and asked for a 2-minute film, a landing page worthy of a finale and a better deck; `docs/ROAST.md` 6l). **The film**: `video/` is a web page that draws 117.8 seconds of motion graphics (15 scenes) from the real app screens, rendered frame by frame (`node video/render.cjs`, see `video/README.md`); the website copy is `public/demo/Unisay-Film.mp4` (1080p, 60 frames a second) with its poster, the 4K 120 master is rendered to `video/out/` (git-ignored, too big for the repo) and was sent to the owner. No voice-over; the music bed is made by `video/music.py` (numpy, measured, never heard by a person). **Landing page**: rebuilt (`src/pages/Landing.tsx`, `landing.css`, `src/pages/landing/`): the film first, a live "Try it here" block that runs the real offline engine on a sample home and saves nothing, a "why it is different" table, the helper's side, a judges strip. **Deck**: 14 slides, real screens from `deck/capture.cjs` in `deck/shots/`, a QR to the website on the last slide; `scripts/deck.cjs` now fails on any layout problem. **The plan is city-neutral everywhere** (deck, kit, guide question 43): one apartment community first, then city by city across India. Each piece was built, reviewed by a fresh reviewer and fixed. The film's QR opens the web app, the deck's QR opens the website (both read with a decoder program, not with a phone camera). Nobody watched the film play in real time or heard its music. `index.html` now carries link-preview tags (`public/og.jpg`).
- **11 Dec, night, the film's sound** (the owner asked: "using the eleven labs give the voice over to it", "let the tune in the video be mild", then "change the audio to jessica and add emotions, not more, clean and neat"). The film now has a **voice-over**: 15 short lines (`video/voice/script.json`, written by two writers, an editor and a skeptic against the honest limits), spoken by **Jessica** (ElevenLabs voice id `cgSgspJ2msm6clMCkdW9`, the app's own default voice; model `eleven_v4`; one take each with one or two light tone tags such as `[warmly]` or `[calm]`, the exact text sent is under `sent` in `script.json`; made through the owner's ElevenLabs connector in the cloud session; clips in `video/voice/`; a first set in another voice was replaced). **The music is milder** (`GAIN` in `video/music.py`: the struck sounds further back) and is set 10 dB down, 8 dB more under the voice (in the finished film, after the last loudness step: about 7 dB lower between lines and about 15 dB lower under the voice than the music alone; about 13 dB under the voice itself). `video/voice.py` places the clips, mixes and measures (`sound.wav` git-ignored, `sound.m4a` committed, "sound: all ok"). No frame was drawn again: the new sound was put on the 4K 120 master, the 1080p 60 copy (both sent to the owner again) and `public/demo/Unisay-Film.mp4` with `ffmpeg -c:v copy`. Measured, not heard. To download the clips the session needed the host `elevenlabsusercontent.com`: the owner approved a personal cloud environment named `scalar-wisperflow-hackaton` with that one host added.
- **13 Dec, finale day, midday** (the owner: the web app is what gets submitted; make it light, clean, desktop-ready; logos; a cleaner stage; `docs/ROAST.md` 6t). **Web app light by default** (`theme: 'light'` in `prefs.ts`; a one-time move from "system" to light, `lightV`; a chosen dark stays). **Laptop layout** at 1100 px and wider: a side menu (`src/app/shell/DeskNav.tsx`, only put on the page on wide screens) with the talk button, the four tabs, quick starts, Helper phones, Shopping, Settings; a centred 760 px column; sheets and the composer sit right of the menu; the page no longer shrinks behind sheets there; screens fade in (the "v11" block at the end of `app.css`). The phone layout is unchanged. **"Supported by"** strip on the landing page under the hero (Scaler, Wispr Flow, Emergent; `public/logos/`, cleaned to transparent PNGs). **The stage is light** (`stage.css`: warm ground with two slow glows, a glass header bar, black phone frames, a gradient on "Every language", the page can no longer scroll on a laptop). Checked in a browser only: 777/777, check-submission, stage at 5 sizes on 13 Dec (₹5,500), stage-demo, bad-day 14, hold 27, chat 26, more 73, voice-reply 27, eyes (en-390) 0 findings, landing at 5 sizes.
- **13 Dec, afternoon**: the stage's **Reset demo** now reloads all five phones from the start and turns green ("Fresh demo ready"); before, it cleared the data but the phones stayed where they were, so it looked broken (`gen` key in `Stage.tsx`). **Mark this month paid** on the Ledger bill card (the owner pays a helper monthly and must not remove them): writes an `advance` entry with `note: 'month-paid'` (`MONTH_PAID` / `isMonthPaid` in `ledger.ts`), counted as `settled`, shown as "Paid for the month", bill to ₹0, Undo takes it off; next month starts fresh by itself. Browser only.
- **13 Dec, afternoon, later** (the owner: "I marked as paid but the AI summary says nothing has been paid", and "if I say 7k, 5k paid by voice, let it update"; `docs/ROAST.md` 6u). **The summary counts salary paid**: `computeInsights` in `insights.ts` now has `salaryPaid`, `advances`, `paid` and each person's `fullyPaid`; the summary on this phone and the AI prompt both say it; the owe answer in `ask.ts` says "fully paid" or "still to give". **Payments by voice or typing** (`src/lib/payment.ts`: `paymentSaid` / `recordPayment` / `undoPayment`): "I paid Sunita 5000", "paid Sunita 5k", "Sunita ku 4000 kuduthen", "Raju ko 300 de diya", "Sunita's salary is paid" (whole month). One named person only; advance, paid leave, questions, future and "Pay Raju 300 for ..." are left alone. Written as a month-paid entry (source voice) right away, with a toast and Undo, and read aloud. Flow checks it after "Remember" and before questions. **Unisay AI** does it too: the same check runs before Claude, and Claude has a `record_payment` tool (the snapshot shows salary already paid). Tests 777 -> 797; `chat.cjs` now expects 4 tools. Browser and a fake Claude only.
- The latest APK (built from the live branch head) and the website are live; both GitHub Actions runs passed.
- **12 Dec** (the owner sent the judging rubric and said "pass every criterion"; `docs/ROAST.md` 6m). **Off-script sentences**: three sets written by testers who never saw the engine (120 + 80 + 80, in `scripts/offscript/`, run by `npm run test:parser`). Honest unseen score on the last set, scored once: old engine 60/80, new 70/80; then all fixed. Fixes in `parser.ts`, `dates.ts`, `people.ts`, `ask.ts`: "this weekend" on a Sunday is the coming weekend, a weekday equal to today is next week's, a clause with no day keeps the day said next to it, didn't/won't come, "absent" and "X is off" are leave only when said about the helper herself (`subjectIsHer` in `parser.ts`), money is never a quantity ("Pay Raju 300 for ..." is a payment note), two people in one sentence keep their own parts, notes speak to her ("can you", "your"), "cancel her leave" uses the ready-made note, handling and price complaints are not "no milk", "21 tarikh", "on 28 29 30", "till 1st January", "New Year day", more add-people forms, and a new answer "How many days did X work?". **Deck slide 10** (money and moat, sourced numbers: e-Shram 2.95 crore registered, PLFS 2017-18, ILO and IIHS 2022, StaffAround prices; 15 slides now), slide 9's market numbers, guide questions 25, 40, 48, 49, kit, README, landing updated. The film was not rendered again (it still shows 358 checks). Two reviewers then attacked the new rules (about 350 and 300 sentences; `scripts/offscript/review.json` holds 58 of them); about 14 of the last 300 still come out wrong or clumsy, listed in 6m. Tests 358 -> 765.
- **12 Dec, evening** (the owner sent a screen recording and a list; `docs/ROAST.md` 6o). **The menu bug**: opening the menu on a scrolled page moved the page aside with a transform, which carried the tab bar up to the middle of the screen (and it stayed there). Now the menu slides over the page and the document can never scroll. **Violet again** with a new mark (a U holding the voice), new app icons, the glass back on strong phones and solid on weak ones (`src/lib/lite.ts`), **the talk button beside the tab bar** (tap, or hold like Wispr Flow; slide to Add people or Ask), **no 30-second cut-off** (90 s; 4 s of pause allowed while naming people), a redrawn helper-phone icon, no text selection by holding. New check `scripts/qa/hold.cjs` (22). Seen in a browser with a fake microphone only.
- **12 Dec, night** (the owner: the hold opened the microphone before a choice; "try a mild, cool colour"; "no message logo"; `docs/ROAST.md` 6p). **Hold now only shows the choices** (Ask Unisay, Add people, Tell your helpers); the microphone starts after letting go on one. **New colour**: a cool sky-to-blue-to-indigo gradient (blue is the most liked colour in YouGov's 10-country survey). **New mark**: a bold U and two voice bars ("U say") on the gradient tile, no bubble; new app, launcher, splash, notification and web icons. Dark-mode messages and the bill card calmer, the "+1" extra label readable. `hold.cjs` 22 -> 27 checks. Every check in "Verify before you push" passed. Seen in a browser with a fake microphone only.
- **12 Dec, late night** (the owner sent a picture of the original look: "design get back to this design itself, hold feature remains"; `docs/ROAST.md` 6q). **The original look is back**: warm neutral and lavender, the orb with its voice line (in the top bar again, and moving with your voice while listening), the old icons everywhere (web, Android launcher, splash, notification), stage, landing, deck and kit. **Kept**: the hold-to-choose talk button (now the orb on a round glass button), the menu fix, no text selection, lighter effects on weak phones, the "+1" fix, 90 s listening. `hold.cjs` still 27 checks. Seen in a browser with a fake microphone only.
- **12 Dec, night, after the owner's phone test** (the owner sent the finale FAQ and welcome emails with the judging rubric, two phone screenshots and a list; `docs/ROAST.md` 6r). **Money read aloud as rupees** in her language, never "dollar" (`forSpeech` in `src/lib/sayNumbers.ts`, used by `elevenAudio` and `speak`). **Best voice**: `voiceModels` in `brain.ts`, eleven_v4 (Text to Dialogue API) first for notes recorded at send time, eleven_flash_v2_5 first for a live answer in en / hi / ta; a refused model is skipped for the session; pace 0.9 everywhere; 128 kbps; each WhatsApp voice file has its own name. **Photos** of each person and of you (tap a face: `photoPick.ts`, `Face.tsx`, `MyFace.tsx`; `photo` on `Helper` and `Settings`; never sent to the AI, not in the backup). **The person sheet's face is no longer cut. Sheets sit above the keyboard** (`--kb` in `Shell.tsx`, `interactive-widget=resizes-content`). **No Remove button** for the keys in Settings. **"Ask Unisay" is "Unisay AI"**. **Android home screen widgets**: Today at home, This month, Talk (`Widgets.java`, `TodayWidget` / `MonthWidget` / `TalkWidget`, `res/layout/widget_*.xml`, `src/lib/widgets.ts`, the "widget" event); the APK built on GitHub (a `workflow_dispatch` run on the harness branch was used to prove the Java compiles before pushing live). **The finale playbook** `docs/finale/Unisay-Finale-Playbook.pdf` (10 pages: the day, both rubrics point by point, the sprint, Emergent credits, jury, hard questions; render `node scripts/qa/render-playbook.cjs`). **A new light-mode landing page** (see the landing commit). Tests 765 -> 777, new check `scripts/qa/voice-models.mjs` (12). Nothing of this was run on a real phone or with a real key.
- All automated checks pass: 797/797 tests, the stage on a bad day (14 checks), the 11 Dec features in a browser against fake services (73 checks), the helper's side against a fake phone and a fake ElevenLabs (27 checks), the CI submission check, the stage demo at 5 projector sizes, the chat against a fake Claude (26 checks), the layout audit (203 app screens, 0 findings), the landing page at 5 sizes.
- **Next: the owner continues in a Claude Fable 5.2 session on another account** (cloud or local folder). Same repo, same branch. Only one session should push at a time.
- The owner has the finale preparation guide (`docs/finale/Unisay-Finale-Preparation-Guide.pdf`) and is practising with it.
- **Waiting on the owner:** results of the phone checks (now nineteen rows in "Open"), three real-user quotes, a Kannada speaker reading the Kannada notes. (The pilot city question is answered: all of India, no city named.) See "Open".

## Links

| What | Where |
|---|---|
| Repo (public) | https://github.com/dakshu007/scalar-wisperflow-hackaton |
| Working branch (also the repo's default branch) | `claude/trusting-franklin-odomdo` |
| Website (GitHub Pages) | https://dakshu007.github.io/scalar-wisperflow-hackaton/ |
| Web app | https://dakshu007.github.io/scalar-wisperflow-hackaton/app |
| **Live stage (the finale demo)** | https://dakshu007.github.io/scalar-wisperflow-hackaton/stage |
| Listen page (opened from WhatsApp) | https://dakshu007.github.io/scalar-wisperflow-hackaton/n/#... (the note is inside the #) |
| Pay slip page (opened from WhatsApp) | https://dakshu007.github.io/scalar-wisperflow-hackaton/p/#... (the slip is inside the #) |
| Her door (the link a helper keeps) | https://dakshu007.github.io/scalar-wisperflow-hackaton/d/#... (her name, language and where to reply are inside the #) |
| Android APK (rebuilt on every push) | https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk |
| **The film (2 minutes, with a voice-over)** | https://dakshu007.github.io/scalar-wisperflow-hackaton/demo/Unisay-Film.mp4 (`public/demo/Unisay-Film.mp4`, 1080p 60; source `video/film.html`, render `node video/render.cjs`, the 4K 120 command is in `video/README.md`) |
| Narrated demo video (Round 2) | https://youtu.be/7w3tCbQ9ejs (also `public/demo/Unisay-Demo.mp4`) |
| Pitch deck (11 slides, one per jury criterion, since 13 Dec) | `public/Unisay-Pitch-Deck.pdf` and `public/Unisay-Pitch-Deck.pptx` (the PowerPoint the rules ask for) (source `deck/deck.html`, render `node scripts/deck.cjs`: it reads `deck/shots/` and stops on any layout problem; new screen pictures: `node deck/capture.cjs` with the build served on port 4173) |
| Finale demo kit (6 pages, for stage) | `docs/finale/Unisay-Finale-Demo-Kit.pdf` (source `docs/finale/kit.html`, render `node scripts/qa/render-kit.cjs`) |
| **Finale playbook (10 pages, the rubric and the day)** | `docs/finale/Unisay-Finale-Playbook.pdf` (source `docs/finale/playbook.html`, render `node scripts/qa/render-playbook.cjs`, every page must report `over: 0`) |
| **Finale preparation guide (27 pages, for the owner)** | `docs/finale/Unisay-Finale-Preparation-Guide.pdf` (source `docs/finale/guide.html`, pictures `docs/finale/guide/`, render `python3 scripts/qa/render-guide.py`): how it works, practice plan, demo script, 78 judge questions with answers, honest limits, day-by-day plan, cheat sheet |
| The roast (every weakness found, and its status) | `docs/ROAST.md` |
| Why voice apps fail, and Unisay's answer to each reason | `docs/WHY-VOICE-APPS-FAIL.md` (sources: `docs/research/voice-apps-brief.md`, the 12 numbers quoted on that page were opened and confirmed on 10 Dec, the GSMA 39% only through a news report; other numbers in the brief were seen in search results only) |

## Rules (keep these)

1. **Never use em dashes or en dashes** in anything user-facing: UI text, README, deck, kit, guide, commit messages, chat replies. Use a plain hyphen `-`. The owner asked for this explicitly. (The only allowed one is inside the date-range regex in `src/lib/dates.ts`, which parses user input.) Check with: `git diff -U0 | python3 -c "import sys; print(sum(l.count(chr(0x2013))+l.count(chr(0x2014)) for l in sys.stdin if l.startswith('+')))"` (must print 0).
2. **Never print, log, commit or paste API keys.** Keys live only in GitHub secrets (below). The website and Docker builds must stay keyless: the hackathon rule is "app starts without any secret keys".
3. **Don't break the demo.** Run "Verify before you push" before every push.
4. **Tests first for the parser.** Before changing `parser.ts`, `dates.ts`, `numbers.ts` or `people.ts`, add the failing sentence to `scripts/test-parser.mjs`, then fix. The count only goes up.
5. Push only to `claude/trusting-franklin-odomdo`. Every push triggers the APK build and the Pages deploy. Keep everything public and working at least until the finale results.
6. Don't commit changes to `tsconfig.tsbuildinfo` (rewritten by `tsc`): `git checkout -- tsconfig.tsbuildinfo` before committing.
7. Don't create pull requests unless asked.
8. **Talk to the owner in plain, simple English.** The owner is Tamil and does not know Hindi: don't use Hindi (or other Indian-language) phrases in chat replies unless quoting what the app says, and translate anything you quote. Keep replies short, use steps, explain what to tap.
9. **Be honest about what was and was not tested.** Several parts can only be proven on the owner's real phone or with the real keys. Say so plainly; never report them as working.
10. Keep `README.md`, the deck, the kit, the guide and `docs/ROAST.md` consistent with any change that affects what the app does or what the owner says on stage. Re-render the PDFs after editing their HTML.

## Stack

- React 18 + Vite 5 + TypeScript, Tailwind 4.1.11 (only on a few legacy pages), framer-motion, `qrcode`, `lucide-react` (a few icons; most icons are our own in `src/app/ui/Icons.tsx`).
- Capacitor 7 Android app, package `app.unisay`. Plugins: `@capacitor/app`, local notifications, `@capacitor-community/speech-recognition`, `@capacitor-community/text-to-speech`. Custom native plugin `UnisayNative` (haptics, status-bar colours, WhatsApp share with a voice file) in `android/app/src/main/java/app/unisay/UnisayNative.java`.
- Fonts bundled from `@fontsource-variable/*` (Figtree + Noto Sans for Devanagari, Bengali, Oriya, Tamil, Telugu, Kannada) so every script renders offline.
- No backend, no accounts. State is in `localStorage` (`unisay:v2`), synced across tabs and iframes with BroadcastChannel (that is how the stage page keeps 4 phones in sync). On the phone the save follows about 30 ms after a change, once for a burst (`saveSoon` in `store.ts`: the screen changes first, the multi-MB write no longer blocks a tap); inside the stage iframes, and when the page is hidden or closed, it saves at once. AI keys in `unisay:ai`, preferences in `unisay:prefs`; both also sync through the `storage` event.

## Design (the original look, back since the evening of 12 Dec)

On 12 Dec the look was changed three times (a peacock look, then violet, then a cool blue with a "U say" mark). The owner then sent a picture of the original look and asked for it back, keeping the hold feature and the other fixes. So the look is again the one from before 12 Dec:
- **Colours** (tokens at the top of `src/app/app.css`): warm neutral ground (#f4f3ef light, #111110 dark), lavender accent (#5a60d8 light, #a8adff dark), black main buttons in light mode and white ones in dark mode, a coral warm colour. Orb colours: `--orb` #8c90f2 / #8f94ff, `--orb-line` black / off-white.
- **The mark** (`src/app/ui/Orb.tsx`): the orb, a lavender circle crossed by one hand-drawn voice line. The line is calm at rest, moves with your voice while listening (the "audio amplify" look), ripples while thinking, sways while speaking. Same mark on the favicon, web icons, Android launcher, splash, notification icon, stage, landing and deck. The orb sits in the middle of the top bar (tap to talk, label "Start talking").
- **Type**: Google Sans for Latin, Noto Sans for the Indian scripts; the handwritten "Unisay" and "Super!" on the welcome tour.
- **Shapes**: round buttons and pills; glass tab bar.
- **Kept from 12 Dec** (the "v9" block at the end of `app.css`): **the talk button beside the tab bar** (the orb on a round glass button; "Helper phones" is in the menu). **Tap**: Unisay listens and stops when you pause. **Hold** (340 ms): three choices rise above it (Unisay AI, Add people, Tell your helpers) and **nothing listens yet**. Slide onto one and let go: listening starts for that, and stops at a pause. Let go on the button itself: the same as a tap. Let go anywhere else: nothing happens (`TalkButton` / `dropAt` in `TabBar.tsx`, `HoldLayer.tsx`, `holdStart` / `holdEnd` in `Flow.tsx`). The menu slides over the page and the document can never scroll (`html.u-lock`; moving the page carried the tab bar to the middle of the screen). Text cannot be selected by holding on it (only boxes you type in). Weak phones get solid surfaces instead of glass (`data-lite`, `src/lib/lite.ts`). The "+1" extra label has dark words on the coral. Saving after a tap (`saveSoon`), 90 s of listening and 4 s of pause while naming people also stay.
- The hold-while-speaking code in `speech.ts` (`ListenControl.hold`, `release`) is no longer used by the button. The film (`video/`, `public/demo/Unisay-Film.mp4`) and `public/og.jpg` still show an older screen look.

## Commands

```bash
npm install
npm run dev            # http://localhost:5173 (Chrome or Edge for speech)
npm run build          # tsc + vite build
npm run build:pages    # Pages build under /scalar-wisperflow-hackaton/
npm run build:android  # build + cap sync android (then Android Studio)
npm run test:parser    # offline regression test, must pass (797/797)
docker compose up --build   # keyless app on http://localhost:8080
```

## Where things are

```
src/main.tsx                 routes: /, /app (Home, /app/people, /app/ledger, /app/ask), /h/:id (helper phone), /stage, /n (listen page), /p (pay slip), /d (her door)
src/pages/Landing.tsx        landing page (+ landing.css); its parts are in src/pages/landing/: Film (the film behind a poster, loaded only on a tap),
                             TryIt + engine.ts (the live "Try it here" block: the real offline parser, notice and ask on a sample home, nothing saved,
                             nothing sent), bits (small shared pieces)
src/pages/Stage.tsx          live projector stage (+ stage.css): employer phone + 4 helper phones (Sunita, Lakshmi, Raju, Ramesh) in iframes,
                             QR to the web app, two-tap reset, Preflight pills (AI / Voices / Online, orange = missing),
                             live line under the title (sent / ready or heard / on WhatsApp / replies), "New note" glow,
                             useFitScale measures the room under the header so the stage fits any projector without a scrollbar
src/pages/Listen.tsx         tap-to-listen page a helper opens from WhatsApp; note decoded from the link's #; "Okay" opens WhatsApp back to the
                             employer (number from Settings); the mic listens in her language (browser speech recognition), shows her words,
                             plays them back and sends them as WhatsApp text (falls back to a WhatsApp voice note); a phone with no voice
                             that can read the note gets an "ask for a voice message" button
src/pages/Slip.tsx           the pay slip a helper opens from WhatsApp (slip decoded from the link's #): numbers in their language, one play
                             button, "It is correct" / "Something is wrong" back to the employer on WhatsApp, Save or print
src/pages/Door.tsx           "her door": the page a helper opens from the link she keeps, to tell the home something first: one mic
                             (useDictation, shared with the listen page) and six picture buttons, each read aloud before it is sent
                             to the employer on WhatsApp in her words with the English beside it. A new route needs its name in
                             the list in `scripts/pages.mjs`, or the website will not serve it directly.
src/app/shell/               Shell (top bar, page change, back rules), TabBar (4 tabs, glass, hold-and-slide, and the talk button beside it; the pill and the page change
                             are CSS: never put a transform on `.u-tabpage`, it un-pins the composer), Drawer
src/app/flow/                Flow (understand -> answer a question, or review -> send, or -> add people; hold to talk), VoiceOverlay (talk panel), HoldLayer (while the talk button is held: three choices, no microphone),
                             ReviewSheet (+ ImpactLine receipt, "Unisay noticed" card), AddPeopleSheet, AnswerSheet
src/app/screens/             Home (chat, insights, composer, examples), People, Ledger (+ pay slip card, month end for everyone),
                             Ask (chat with Unisay, photo button with a Claude key), HelperPhone, HelperSheet (person + edit form:
                             word of the day, festival, thank you, her link, talk together, house guide, language from her voice),
                             TalkPanel (talk together; its styles are `.u-together` / `.u-talk-*`, `.u-talk` alone is the Ask mic button)
src/app/sheets/              SettingsSheet, ConnectAI (key status, Claude model picker), ShoppingSheet, PhonesSheet, IncomingSheet (a reply shared
                             into Unisay from WhatsApp: "Who is this reply from?")
src/app/onboarding/          Welcome tour (the name as a bold wordmark, `.u-wordmark`), Tips
src/app/ui/                  Art (line illustrations), Orb, Icons (incl. the real WhatsApp mark, filled), kit (toasts, play, Avatar,
                             Sheet), WhatsApp (per-note button + "Send on WhatsApp" batch stepper), JobPicker (built-in jobs, saved
                             custom jobs, "Custom job..." with a name and an emoji)
                             fitHint (useFitHint: a grey hint that is too wide for its box is set smaller until it fits; use it for any new
                             one-line input whose hint is a sentence)
src/app/app.css              design tokens (light + dark, --wa colours), all app styles
src/lib/parser.ts            OFFLINE parser: who gets what. findMentions -> one stretch per mention (readSegment) -> clauses (readUnit) -> actions.
                             Role words reach back inside their clause ("No milk tomorrow"); names read forward; people can share one
                             instruction ("Sunita and Lakshmi both ..."); "everyone" goes to the whole household; replyChips for helper replies.
src/lib/people.ts            add people by voice: offline reader for name / job / language / pay / phone, AI version, looksLikeAddPeople
src/lib/dates.ts             dates: kal / naalaiku / naale / parso / yesterday, weekday ranges and lists, "tomorrow to Friday", "till Wednesday",
                             "the 15th", "20 to 22", next week, weekend, N days / weeks
src/lib/numbers.ts           spoken amounts: dhai sau, paanch hazaar, rendu aayiram, eradu saavira, thirty five hundred, 5k; "do" is 2 only before a thing
src/lib/whatsapp.ts          WhatsApp delivery: number clean-up (waNumber), listen link (note inside the #), wa.me link, native share
src/lib/i18n.ts              verified message templates in 7 languages (en hi bn or ta te kn), LANGS, ROLES, UI strings, bill sentence
src/lib/ai.ts                AI parse + translate (falls back to offline parser / free translation); every AI answer is checked (cleanAction)
src/lib/brain.ts             AI connections: Claude/Gemini/OpenAI detected from key prefix, model picker, speed settings, ElevenLabs voice, timeouts;
                             chatClaude (streamed chat turn: SSE, tools, web search, steps down when the API refuses a setting), askText
src/lib/voice.ts             playback (saved clip, ElevenLabs or device TTS); recordVoices saves each note's voice at send time
src/lib/speech.ts            speech recognition: browser, Android classic, Android live words (nativeListenLive); strict yes/no (yesNo);
                             speak: device voice, with the Hindi voice + toDevanagari when the language has no voice; voiceState
src/lib/ledger.ts, insights.ts  monthly bill (latest leave wins, rate change keeps old price, pro-rata "so far"), "Summarise insights";
                             daysWorked: the one day count for the spoken bill and the slip (paid leave is its own line)
src/lib/store.ts, seed.ts    state, sample household (demoState), loadDemo/resetState
src/lib/notice.ts            thinking past the sentence: noticeForgotten (family away + a helper not mentioned -> offer leave / pause),
                             impactOf (people, languages, ₹ off the bills, extras, advances), draftFromNotice
src/lib/ask.ts               Ask your home: isQuestion / answerQuestion (bills, who is on leave, shopping list, who heard a note,
                             "Today at home" = homeBrief, "How many notes have I sent?" = useSoFar);
                             a question is answered from the records and never sent. Runs before AI and before the parser.
src/lib/assistant.ts         Ask tab: the chat store (`unisay:chat`, newest 60), what Claude is told (SYSTEM + homeSnapshot), tools
                             draft_notes / add_shopping / remember, the tool loop, plain-text history across turns, answers on this phone
                             with no key. Notes are only prepared: Flow's `review(drafts, about, onSent)` opens the usual review sheet.
src/lib/slip.ts              pay slip: makeSlip (from computeBill), encode / decodeSlip (every field checked), labels in 7 languages
src/lib/jobs.ts              custom jobs: known jobs with emoji and spoken words, guessEmoji, jobLabel / jobEmoji, customJobWords (parser:
                             only person words in `who` call a custom job, never thing words like "water" or "plants")
src/lib/memory.ts            "Remember that ...": factToRemember, readsAsInstruction (names a helper + changes the books or a day -> it is a note,
                             not a fact), remember, forgetFact (settings.memory, given to the AI every time)
src/lib/translit.ts          rough Latin spelling of Devanagari / Tamil / Kannada words, to match names said in those scripts;
                             toDevanagari: Bengali / Odia / Tamil / Telugu / Kannada text in Devanagari, so a Hindi voice can read it
src/lib/reply.ts             receiveReply: a WhatsApp reply pasted in the person sheet becomes a translated reply with chips;
                             receiveVoiceReply: her voice note -> words (transcribe in brain.ts) -> the same; asAudio names the file type
src/lib/inbox.ts             a reply shared into the app (Android share target, event "share" from UnisayNative): waits for the person to be picked
src/lib/backup.ts            makeBackup / restoreBackup: the household as one line of text (UNISAY1:...)
src/lib/door.ts              her door: encodeDoor / decodeDoor (fields checked), DOOR_SAYS (six sentences x 7 languages, AI-written), doorWaText
src/lib/understood.ts        sent, heard, understood: judgeReply (pure rules: an okay in 7 languages, a different day, a no; repeating a
                             "no milk" note back is an okay), noteAnswered (a reply after a bill marks nothing), settleUnderstood
                             (called from addReply; asks Claude only for a reply the rules cannot place and that has no chips)
src/lib/festivalDays.ts      FESTIVALS (Dec 2026 - Dec 2027, dates from timeanddate.com read on 11 Dec), FESTIVAL_WORDS, festivalNamed. No imports
                             from the app, so `dates.ts` can use it: "no milk on Christmas" is 25 Dec ("on" or "day" is needed: pongal is a dish)
src/lib/festivals.ts         festivalsSoon, festivalLine (in homeBrief), nextFestivalFor (person sheet), festivalAsked ("When is Diwali?").
                             The helper's language is a hint for where home is: it says "ask"
src/lib/words.ts             one word a day: 14 everyday words x 6 languages (AI-written), wordOfDay
src/lib/reminders.ts         reminderTime ("Remind Sunita at 5 pm to ...": the sentence must START with "Remind" and the time must sit right
                             after the name; a day or time later in the sentence belongs to the note; "remind me" is for the employer
                             only; a weekday or date -> null, sent as a normal note), scheduleReminder, planMornings / watchMornings (pref `morning`: the next three 7 am briefs,
                             rewritten when the records change). Notifications are Android only; a browser says so.
src/lib/passbook.ts          her passbook: the slip page keeps every slip it opens (`unisay:passbook` in HER browser), one entry per person,
                             home and month (the newest slip wins), bookFor (only her own slips), withSlip, monthTotal,
                             passbookSay in 7 languages (AI-written)
src/lib/talk.ts              talk together: interpret (Claude, else the free service), agreement (Claude, else plainAgreement: the employer's
                             statements, each addressed to her), then Flow's `understand` opens the usual review sheet
src/lib/photo.ts             photo to notes: photoForClaude (made small on the phone, JPEG), PHOTO_ASK; `ask(text, photo)` in assistant.ts sends
                             it with that one question and never stores it
src/lib/hearLang.ts          language from her voice: recordClip (6 s), hearLanguage (ElevenLabs transcript: its script, then its language code)
src/lib/ears.ts              the stronger listener: strongEars (when it is used), Loudness (pure: when the speaker has finished, in a quiet or
                             a noisy room), listenTerms (this home's names and jobs, sent to the reader as `keyterms`), listenStrong (record -> hearWords in brain.ts). useVoice in speech.ts calls it first; never for
                             `record: true` (the helper-phone view). Also the only listener on a browser with no speech recognition.
src/lib/sayNumbers.ts        forSpeech: text made ready to read aloud ("₹5,500" -> "5500 rupees" in her language, no commas in numbers); used by every voice
src/lib/photoPick.ts         pickPhoto / faceFrom (a picture cut square, a small JPEG), isFace; shown by Avatar (kit.tsx), FaceButton (ui/Face.tsx), MyFace (ui/MyFace.tsx)
src/lib/widgets.ts           Android home screen widgets: widgetData (Today at home, This month), WIDGET_ASK (what a tap asks, read aloud in the Ask tab),
                             watchWidgets; drawn by android/.../Widgets.java and TodayWidget / MonthWidget / TalkWidget
src/lib/lite.ts              lighter effects for older phones (useLite: device signals + a frame count after start)
src/lib/uiText.ts            app language (en / ta / hi) for the main buttons: useTr, sendTo, greetingIn
src/lib/payment.ts           payments said in a sentence: paymentSaid (one person, an amount or "salary paid"), recordPayment (a month-paid entry), undoPayment
src/lib/actions.ts           sendDrafts / undoSend / applyChip / sendBill (same bill twice is not re-sent) / markWhatsApp
scripts/test-parser.mjs      regression test (esbuild bundle, 797 cases, clock fixed to the finale day; 280 of them are the off-script sets in scripts/offscript/): instructions, dates, amounts,
                             add-people (custom jobs too), intent, roast and judge-pass cases, NOTICE (forgotten helpers + receipt),
                             ASK (questions), MEMORY, CHAT (cards the chat proposes), SLIP, MORE (the 11 Dec features), and the demo line on all 7 weekdays
scripts/check-submission.py  end-to-end check used by the Pages workflow against the Docker build (must pass or the site does not deploy)
scripts/qa/                  Playwright and render scripts, see "Verify before you push" (screenshots go to .qa-out/, git-ignored).
                             `eyes.cjs` is the walk-and-look check: a new screen or sheet should get a step there
docs/ROAST.md                every weakness found on 8 Dec, its status, and what only the owner can test
docs/finale/                 demo kit (kit.html -> PDF), preparation guide (guide.html -> PDF), their pictures
video/                       the film: film.html + film.css + js/ (every frame is a pure function of the time: `FILM.seek(t)`), assets/film (real
                             app screens, made by capture.cjs + prep.py), render.cjs (frames -> ffmpeg), music.py (the music bed), voice/ (the voice-over lines and clips) + voice.py
                             (places them, mixes them over the music into sound.m4a, measures), timeline.json,
                             STORYBOARD.md, README.md. SCRIPT.md, composer.html and record.cjs are the older Round 2 video: leave them.
deck/                        deck.html, arts.json, capture.cjs, shots/ (pictures and notes.json taken from the real app)
.github/workflows/android.yml   signed APK -> artifact + release `unisay-latest`
.github/workflows/pages.yml     Pages build + Docker check + deploy
```

## Verify before you push

```bash
npm run test:parser                                   # 797/797 passed
npm run build && git checkout -- tsconfig.tsbuildinfo # type-check + build
npx vite preview --port 4173 &                        # serve the build for the browser checks
python3 scripts/check-submission.py http://localhost:4173/app /opt/pw-browsers/chromium-1243/chrome-linux64/chrome
                                                      # same check CI runs; in a cloud session Chromium lives under /opt/pw-browsers
node scripts/qa/stage-demo.cjs        # Lakshmi noticed + Add, receipt ₹204, double tap sends 5 not 10, page fits,
                                      # Approve visible without scrolling (4 sizes)
node scripts/qa/layout-stage.cjs      # the whole stage demo at 5 projector sizes: "no layout problems", "bill ₹5,500"
DAY=2026-12-13 node scripts/qa/layout-stage.cjs   # the same with the browser clock on the finale day (any date works): still ₹5,500
node scripts/qa/bad-day.cjs           # the stage when things go wrong (Claude silent, voice service silent, double taps, Cancel): "bad-day: all 14 ok"
node scripts/qa/chat.cjs              # the Ask tab against a fake Claude: "chat: all 26 ok"
node scripts/qa/voice-reply.cjs       # the helper's side (no voice on her phone, spoken reply, voice note, shared reply): "voice-reply: all 27 ok"
node scripts/qa/more.cjs              # the 11 Dec features (her door, passbook, person sheet, talk together, understood, reminders,
                                      # shop, month end, photo, her voice, the stronger listener, the use numbers): "more: all 73 ok"
node scripts/qa/layout-app.cjs        # 203 app screens: "0 findings" (ONLY=320x568 for one size, about 1 minute each)
node scripts/qa/layout-landing.cjs    # landing page at 5 sizes
node scripts/qa/eyes.cjs              # every screen and sheet in 5 set-ups (about 25 minutes; ONLY=en-390 for one): scrolled pictures in
                                      # .qa-out/eyes/ and rules for mistakes a person sees at once; last line must say "0 findings ... 0 steps stopped"
                                      # (the "to look at" lines are for your eyes: text cut with "..." by design, same-named buttons)
node scripts/qa/live-words.mjs        # Android live listening logic against a fake plugin: 7 lines "ok"
node scripts/qa/voice-models.mjs      # which ElevenLabs model is asked, the request bodies, rupees said, against a fake service: "voice-models: all 12 ok"
node scripts/qa/hold.cjs              # the talk button (tap; hold shows choices with no microphone; slide to Ask / Add people / Tell your helpers), the menu, no text selection, against a fake recogniser: "hold: all 27 ok"
```

Look at the screenshots in `.qa-out/` with your own eyes too: the audits catch overflow and overlap, not ugliness.

If you edited `docs/finale/kit.html` or `guide.html`: `node scripts/qa/render-kit.cjs` (every page must report `over: 0`) and `python3 scripts/qa/render-guide.py` (it also writes the real page numbers into the guide's contents). Deck: `node scripts/deck.cjs` (must end with `0 layout problems`), then `python3 scripts/deck-pptx.py` (the PowerPoint). Film: see `video/README.md`; after any change to `video/`, render again and replace `public/demo/Unisay-Film.mp4` and its poster. Sound only (`video/voice/`, `voice.py`, `music.py`): `python3 video/music.py && python3 video/music_check.py && python3 video/voice.py` (must print "music check: all ok" and "sound: all ok"), then put `video/sound.wav` on the films with `-c:v copy`.

## AI and keys

- The app works fully offline for everyday sentences (parser + verified templates + device voice).
- With keys: Claude for understanding/translation, ElevenLabs (Jessica voice) for natural voices: `eleven_v4` (Text to Dialogue API) first for notes recorded at send time, `eleven_flash_v2_5` first for live answers in en / hi / ta, then v4 / v3 / multilingual v2 (`voiceModels` in `brain.ts`). Pace 0.9, mp3 128 kbps, money said as rupees (`forSpeech`).
- **Android build only** bakes keys from GitHub secrets: `UNISAY_BRAIN_KEY`, `UNISAY_VOICE_KEY`, optional `UNISAY_BRAIN_MODEL` -> `VITE_BRAIN_KEY` / `VITE_VOICE_KEY` / `VITE_BRAIN_MODEL`. Loaded on first launch, marked "built into this app" in Settings. The app never asks for keys on entry. Built-in keys follow the build (`upgrade` in brain.ts): a new APK with rotated keys replaces the old ones on a phone that already has the app.
- Model in the app: `DEFAULT_MODEL.claude = 'claude-opus-5-5'` in `src/lib/brain.ts` (the owner asked for the best model, up to Opus 5.5; cost is not a concern). Settings has a picker: Opus 5.5 / Sonnet 5.5 / Haiku 5.5, as a safety valve if the network is slow. `CONFIG_VERSION` moves saved connections to a new default once. **Don't switch the in-app brain to Claude Fable 5.2** (`claude-fable-5-2`): turns are long, wrong for live JSON parsing on stage.
- Speed: Claude calls send `output_config: { effort: "low" }`, and Opus 5.5 also sends `speed: "fast"` (fast mode). If the API refuses a setting (400 / 429 / 529), `callClaude` retries with the next plainer one and remembers it for the session. The prompt tells Claude to leave `en` / `native` empty for clean structured actions; the app then writes them from the verified templates (`templatable` in `src/lib/ai.ts`), which halves the output and keeps the card equal to what is recorded.
- The Ask tab's chat (`chatClaude`) is a separate, streamed call: effort `medium`, fast mode on Opus 5.5, the server-side refusal fallback (`fallbacks: "default"` + its beta header), the web search tool (`web_search_20260318`, at most 4 searches), our three tools. A refused setting (400 / 403) steps down to a plainer request (no fallbacks -> no fast mode -> no web search -> plain) and stays off for the session. A busy moment (429 / 529) is tried again once after about a second, then steps down for that answer only. A stream that closes before the answer ends is an error, not half an answer. Across turns only plain text is sent back (no thinking blocks); inside one turn's tool loop the assistant's blocks go back unchanged. Gemini / OpenAI keys get a plain, unstreamed answer with no tools.
- **The real Claude and ElevenLabs paths were tested only against fake servers** (no key in the cloud sessions). The owner must try them once. If the review sheet says "Claude didn't answer", pick Sonnet in Settings.
- Timeouts (so the offline path takes over fast on bad Wi-Fi): brain 15 s, translation 10 s, ElevenLabs 7 s (a timeout goes straight to the device voice), free translation 7 s, key test 30 s.
- Voice clips: `recordVoices` (src/lib/voice.ts) fetches each note's ElevenLabs audio once at send time and stores it on the message (`audio`, data URL). Every screen, the stage iframes and the WhatsApp share reuse it. Only the newest 12 clips are kept; `persist` drops old clips when storage is full.
- The website has no keys. For the finale, keys are pasted once into Settings on the demo laptop's browser (stays in that browser's localStorage only), then the stage page is reloaded.
- After the finale: remove keys from the laptop, revoke both keys, delete the `UNISAY_*` secrets.

## The finale demo

Full script, backups and judge answers are in the preparation guide (Parts 6 to 9) and the demo kit.

- Laptop on the projector shows `/stage`. Android phone in hand for the real app, with one person who has a real WhatsApp number (a second phone).
- Demo line (tested online and offline, with or without punctuation, on every weekday):
  `Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.`
  Result: Ramesh (Hindi) no milk Fri-Sun, Manoj (Telugu) no paper Fri-Sun, Sunita (Bengali) paid leave Fri+Sat, Raju (Odia) iron only the school uniform.
- Flow: Reset demo (twice) -> Talk -> review 4 cards + "₹204 off the bills" -> "Unisay noticed": **Add paid leave** (Lakshmi) -> **tap** Send to 5 -> play Sunita's note -> Sunita "Demo replies" (gas + ₹500 advance) -> employer side "Approve ₹500 advance" -> Ledger shows ₹5,500 -> `+`, Examples, **Ask** ("How much do I owe Sunita this month?", answered out loud). Then on the phone: green WhatsApp button -> send -> the second phone buzzes.
- Backup if the mic fails: `+` -> Examples -> Tanglish. If everything fails: the web app on the phone with Examples (offline). The finale rules say a recorded video does not count as a demo. The rules also ask for a PowerPoint: `public/Unisay-Pitch-Deck.pptx` (the 11 PDF slides as pictures, the slide text in the notes; remake it after any deck change: `python3 scripts/deck-pptx.py`).
- Stage rules from the roast: tap Send (don't rely on saying "yes" in a noisy hall); don't invite a scan of the UPI QR (sample UPI ids are made up); keep Settings on "English mix".

## WhatsApp delivery

- Judges ask "How does the note actually reach the helper's phone?" Answer: one tap per helper opens WhatsApp on that person's chat with the note ready; the user presses send. No backend, no keys. Fully automatic sending needs the WhatsApp Business API and is the honest "next step".
- Web and stage: `wa.me/<number>?text=<note + listen link>` opens in a new tab. No number saved: WhatsApp asks to pick the contact. The sample household has no numbers, so the stage demo never depends on WhatsApp.
- Android: `UnisayNative.shareWhatsApp` opens WhatsApp directly. With a voice clip and the Settings switch "Send the voice itself" on (pref `waAudio`), it attaches the MP3 with an `ACTION_SEND` intent and the `jid` extra. If WhatsApp ignores the chat or the file, turn the switch off (text + link then goes through `wa.me`).
- Replies: the listen page's "Okay" and voice-reply buttons open WhatsApp to the employer's number (Settings - "Your WhatsApp number"). Replies land in WhatsApp, not inside Unisay; the in-app reply on stage is the helper-phone view.
- The listen link always points at the public Pages site when made from the app or from localhost.

## Open: things only the owner can test

None of these could be run in a cloud session. Ask the owner for the result before assuming anything.

| Check | Where in the code | If it is wrong |
|---|---|---|
| **Live words while speaking** on Android: words appear, pauses don't end it | `nativeListenLive` in `src/lib/speech.ts`: plugin with `partialResults: true`, ending decided in JS (2.5 s no new words, 4 s while naming people, plugin "stopped", 8 s nothing, 90 s total; while the talk button is held none of these end it and the plugin is started again after it stops); falls back to the classic call if start fails or after two silent tries; tested only with `scripts/qa/live-words.mjs` | Owner: Settings - "Show words while I speak" off (pref `liveWords`). Us: fix from what the owner describes. |
| **WhatsApp voice file** opens the right chat with the audio | `UnisayNative.shareWhatsApp` | Owner: Settings - WhatsApp - "Send the voice itself" off. |
| **Claude speed** with the real key (read "Understood by Claude in ...") | `callClaude` in `src/lib/brain.ts` | Over about 5 s: Sonnet 5.5 in Settings. Consider streaming (idea 1 below). |
| **Kannada wording** | `kn` entries in `src/lib/i18n.ts` (written by AI, not yet read by a native speaker) | Replace with the words a Kannada speaker gives. |
| **Tamil / Hindi wording written on 10 Dec** | `src/lib/uiText.ts` (app language buttons) and the `intro`, `guests`, `leave_cancelled` notes in `src/lib/i18n.ts` (AI-written) | The owner is Tamil: ask them to read the Tamil once. |
| **The stage pre-flight pills** | `Preflight` in `src/pages/Stage.tsx` | With keys pasted on the laptop, "AI" and "Voices" must be grey, not orange. |
| **The demo laptop** with keys pasted and the stage reloaded | - | Whatever the owner reports. |
| **The Ask tab with the real key**: words stream in, a plan becomes a notes card, a web question shows "From the web" | `chatClaude` in `src/lib/brain.ts`, `ask` in `src/lib/assistant.ts` (tested only with `scripts/qa/chat.cjs` against a fake Claude) | "Could not reach Claude": Sonnet 5.5 in Settings. Wrong request shape: fix from the error the owner reads out (the console shows it). |
| **Tab switching feels smooth on the phone** | `Pages` in `Shell.tsx`, `.u-tabpage` / `.u-tab-pill` in `app.css`, `fresh()` in `Home.tsx` | Ask which tab stutters; look for heavy work on that screen's first render. |
| **Her voice note into Unisay**: hold the voice note in WhatsApp -> Share -> Unisay -> tap the person | Manifest SEND filter, `handleOnNewIntent` / `readShare` in `UnisayNative.java` (compiled in CI only), `onShare` in `native.ts`, `inbox.ts`, `transcribe` in `brain.ts` (request written from the ElevenLabs docs: `POST /v1/speech-to-text`, `model_id` `scribe_v3`, then `scribe_v2`, then `scribe_v1`, tested only with `scripts/qa/voice-reply.cjs`) | Unisay not in the Share list: check the manifest filter and the type WhatsApp sends. "Could not read": the error text says which. Backup that needs no native code: People - person - "Add voice note". |
| **Her spoken reply on the link page** and **the Hindi-voice fallback** on a second phone | `hear` in `src/pages/Listen.tsx`; `speak` / `voiceState` in `speech.ts`, `toDevanagari` in `translit.ts` | The mic button only opens WhatsApp: that phone cannot hear the language (old path, fine). Wrong sounds from the Hindi voice: add the letter to `FIX` in `translit.ts`. |
| **Her door on a second phone**: picture button -> read aloud -> WhatsApp to you; the mic | `src/pages/Door.tsx`, `useDictation.ts` | Mic only opens WhatsApp: that phone cannot hear the language (fine). Anything else: what the owner sees. |
| **Timed reminder and the 7 am notification** on Android | `scheduleReminder`, `planMornings` in `src/lib/reminders.ts` (`LocalNotifications.schedule` with `schedule.at`, never run on a phone) | No ring: Android notification permission, or exact alarms on Android 12+. The note itself is still made. |
| **Talk together on the phone** (two recognisers, one after the other) | `TalkPanel.tsx`, `useVoice` | Her side hears nothing: type instead. |
| **A photo with the real Claude key** | `ask(text, photo)` in `assistant.ts` (image block: base64 JPEG) | Read out the error; the console shows the API message. |
| **Language from her voice** with the real voice key | `hearLanguage` in `hearLang.ts` (uses the transcript's script first, then `language_code`) | Wrong language: pick it from the list (always possible). |
| **Stronger listening** in a noisy room with the real keys | `listenStrong` / `Loudness` in `src/lib/ears.ts`, `hearWords` in `brain.ts` (12 s wait; `scribe_v3` first, the home's names as `keyterms`: both from the manual, never sent to the real service); needs `getUserMedia` inside the Android WebView (`MODIFY_AUDIO_SETTINGS` added to the manifest, never run on a phone) | Worse than the phone, or "the stronger listener did not answer": switch it off (Settings). It is off by default; keep it off on stage unless the owner heard it be clearly better. |
| **Wording written on 11 Dec** (AI-written): door sentences, thank-you note, passbook labels, the 14 daily words | `DOOR_SAYS` / `DOOR_UI` in `door.ts`, `thanks` in `i18n.ts`, `PASS_UI` in `passbook.ts`, `WORDS` in `words.ts` | The owner can read the Tamil; a speaker for the rest. |
| **The film on the finale laptop**: the voice (does it say "Unisay" and the names right?), the music under it, smoothness, the 4K 120 file, both QR codes with a phone camera | `video/voice/script.json` + `video/voice.py` (voice by ElevenLabs, music by `video/music.py`, measured only); `public/demo/Unisay-Film.mp4` | A word said wrong: make that one clip again (it needs the owner's ElevenLabs connector and the host `elevenlabsusercontent.com`, or a clip the owner makes on the ElevenLabs website), run `python3 video/voice.py`, then put the new sound on the website copy and on both masters (`video/README.md`; the masters are not in the repo). Clips 05, 10 and 13 are cut into sentences: a new take needs new cut numbers (`video/voice/README.md`). Places to listen for a sharp "s": 50.7 s, 59.4 s, 86.4 s. Music too loud or too soft: `MUSIC_DB` / `DUCK_DB` in `voice.py`. No voice wanted: put `video/music.m4a` on the film (`video/README.md`). 4K stutters: use the website copy (1080p 60). |
| **The new landing page on a real phone** (the try-it block, play on a card, the film) | `src/pages/Landing.tsx`, `src/pages/landing/` | Whatever the owner sees. |
| **Hold to choose on the phone**: hold the orb button bottom right (the choices appear, the microphone must stay off), slide onto Unisay AI / Add people / Tell your helpers, let go, then speak | `TalkButton` / `dropAt` in `TabBar.tsx`, `holdStart` / `holdEnd` in `Flow.tsx`, tested only with `scripts/qa/hold.cjs` (browser, fake recogniser) | A choice not picked up when letting go: tap instead. Ask which step fails. |
| **The look on the owner's phone**: glass on the tab bar, the new launcher icon, smooth tabs | `src/lib/lite.ts` (glass only if the phone is not weak and draws fast in its first seconds) | Glass missing on a strong phone: the frame count judged it slow; clear the app's data or wait 3 days. Stutters: say which screen. |
| **Tonight's changes on the phone** (12 Dec, night): photos (tap a face), the keyboard in Settings, money said as "rupees" at a calmer pace, the WhatsApp voice file played twice, the three home screen widgets | `photoPick.ts` (file input inside the Android WebView), `--kb` in `Shell.tsx`, `forSpeech` + `voiceModels` in `brain.ts` (v4 via `/v1/text-to-dialogue`, written from the docs, tested against a fake server only), `shareWhatsApp` in `UnisayNative.java`, `Widgets.java` | Photo picker does not open: say so, the rest works. A widget blank: open the app once (it fills them). v4 refused: the app moves to v3 by itself. The voice file still plays once: the link in the same message always plays again. |
| **Pay slip wording** in Bengali, Odia, Telugu, Kannada, Hindi, Tamil (AI-written) | `SLIP_UI` in `src/lib/slip.ts` | Replace with a speaker's words. The owner can read the Tamil. |

Also waiting on the owner (not code): three real-user quotes for the pitch, and their own answers to the "You" questions in Part 8 of the guide. (The 4.75 million figure is now sourced: NSSO 2004-05, given by the Government in Parliament; an ILO study of the same survey counts 4.2 million. Never say "up to 50 million": it has no source.)

## Known limits (say them on stage, don't hide them)

- Sending is one tap per helper (no WhatsApp Business API).
- The stage's helper phones are a view inside one browser; the real path is WhatsApp + the listen page.
- Replies come back on WhatsApp; the employer brings them into Unisay by sharing the message (Android), pasting it, or adding the voice note. Not automatic.
- Everything is on one phone: backup is a copied line of text, there is no family sharing.
- No pilot with real homes yet. The plan names no city: one apartment community first, then city by city across India.
- The film's voice is an ElevenLabs voice (not a person) and its music is computer-made; the mix was measured, never heard by a person before the owner. It shows the stage flow on real screens; it is not a recording of a real home.
- An advance bigger than the month's pay is shown as "to adjust next month", but next month's bill does not take it off by itself.
- A helper needs a smartphone with WhatsApp; a phone-call version is the next step.
- Keys inside the APK can be extracted: spending limits, revoke after the finale.
- With no key, a free-text note goes to the free MyMemory translation service unless Settings - "Keep everything on this phone" is on.
- The pay slip is a record both sides agree on, not a bank document: never say a lender accepts it.
- The Ask chat needs the AI key and the internet for planning and web answers; with no key it only answers questions about the home.
- "Helpers carry Unisay to their other homes" is the plan, not a result.
- The home screen widgets are Android only, and show what the app last wrote: open the app once after a change made on another screen of the same phone.
- Hearing is still the phone's own by default. "Stronger listening" (ElevenLabs reads the recording) is a switch, untested with a real key: do not claim it works unless the owner tried it.
- The use numbers ("How many notes have I sent?") are one home's numbers. Say "my own home", never "our users".
- A timed reminder rings the employer's phone; it does not send by itself (no server, WhatsApp cannot hold a message).
- "Understood" is a reading of her reply (an okay, or a mismatch to check), not proof.
- Her passbook is kept by her phone's browser: clearing it clears the passbook. The slips on WhatsApp are the real record.
- Festival sense guesses home from the language she hears; dates set by the moon can move by a day. It says "ask", it never books leave.
- Talk together needs the internet to translate; with "Keep everything on this phone" on, it only keeps the words as said.
- **Competitors exist (checked on their own sites, 10 Dec):** MyGate Daily Help (attendance at the gate, salary), StaffAround and MaidCircle (attendance, salary, a payslip on WhatsApp), Pratyek (a family's WhatsApp notes become staff records). All keep the employer's books; none was found to tell the helper anything in her language. Never say the payslip is new or that "no other app" does the ledger. Say: Unisay is the conversation with the helper, the books are a by-product (guide questions 45 and 68).
- On the helper's own phone the link page reads with that phone's built-in voice. With no voice for her language, a Hindi voice reads the same words in Devanagari (a Hindi accent; roughest for Tamil). The voice file attached from the Android app is the main path (guide question 69). Not heard on a real second phone.
- A helper's voice note is understood only when the employer hands it to Unisay, and that needs the voice key and the internet (ElevenLabs speech-to-text; guide question 70). Never run with a real key.

## Done so far (high level)

- Full Android app: tab bar with hold-and-slide, haptics, dark/light, the original lavender look with the orb (back since the night of 12 Dec), glass on strong phones, see "Design", line-art illustrations, welcome tour + tips, Easy mode, back-gesture rules, insights summary, clear chat roles.
- Offline parser for Tanglish/Hinglish/Kanglish; landing page, README, pitch deck, demo video, Docker one-command run, submission check in CI; live stage, QR to APK, demo kit.
- 8 Dec, WhatsApp delivery: number per person, per-note button, batch stepper, listen page `/n`, Android voice-file share; "Understood by ..." line; Opus 5.5 with low effort and fast mode.
- 8 Dec, roast (see `docs/ROAST.md`): add people by voice; Kannada as a helper language; replies from the listen page; saved voice clips; live words on Android; honest status line; parser rewrite (29 -> 118 tests) after an independent review ran about 240 sentences through it; bill fixes; strict "say yes to send"; checked AI answers; double tap sends once; Approve button never hidden on stage.
- 10 Dec, thinking past the sentence: Unisay noticed, the money receipt, Ask your home, judge pass (118 -> 186 tests), new opening line "Wispr Flow removed typing. Unisay removes the work after you speak."
- 8 Dec, final pass: the real WhatsApp mark as the icon; layout audit over 161 app screens, the landing page and the stage at five projector sizes, all clean; the stage scales to the room it measures; the finale preparation guide PDF; QA scripts saved in `scripts/qa/`.

- 11 Dec, night, last: the 2-minute film (4K 120 master, 1080p 60 on the website), the rebuilt landing page with a live try-it block, the 14-slide deck, the city-neutral plan.

- 12 Dec: off-script sentences (three blind sets, 280 sentences, all now tests), the money and moat slide with sourced numbers (358 -> 765 tests).

- 11 Dec, late: an independent review before the finale and a review of its fixes (the ₹5,500 finale-day fix, the bad-day check; 349 -> 358 tests).

- 11 Dec, later: stronger listening for noisy rooms (a switch), the home's own use numbers, one missing Android audio permission (342 -> 349 tests).

- 11 Dec: fourteen features past one note (her door, thank you, understood, festivals, a word a day, the shop, 7 am brief, reminders, passbook, talk together, photo to notes, house guide, month end, language from her voice; 259 -> 349 tests).

- 10 Dec, night: the helper's side (Hindi-voice fallback, spoken reply on the listen page, her voice note into Unisay, Android share target; 250 -> 259 tests).

- 10 Dec, evening: custom jobs with an emoji, the Ask tab, the pay slip, "Remember that ...", smoother tabs, centred pictures, the voice-app failure analysis (186 -> 250 tests).

## Ideas, only if there is time before 13 Dec (demo stability first)

1. **Streaming the Claude answer** so cards appear one by one (only if the real-key test shows Opus is slow).
2. **Replies inside Unisay with no tap at all** (the share target exists since 10 Dec; fully automatic needs the WhatsApp Business API).
3. **More of the app in Tamil / Hindi** (today only the main buttons follow `appLang`).
4. **Undo by voice** and pay changes with a start date (a monthly salary change today applies from now).
5. **Things that need a server** (say them as "next" on stage): a phone-call version for helpers with no smartphone, automatic WhatsApp sending, family sharing, a substitute finder when someone is on leave, fair-pay data across homes, an income record a lender accepts.
6. **Pay slips for past months** (today the slip is for the current month).

Done on 10 Dec from the earlier list: names in Tamil / Hindi / Kannada script, the consent introduction, fresh landing pictures.
