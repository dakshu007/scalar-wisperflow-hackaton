# Unisay - project handoff for Claude

Read this first. It is the full context for continuing work on this repo in a new Claude session.

## What this is

**Unisay - Speak once. Run the home.** A voice-first app for Indian households. The employer speaks once, in English, Tamil, Hindi or a mix (Tanglish, Hinglish, Kanglish). Unisay splits the sentence by person, writes each helper (cook, maid, milkman, newspaper, press-wala, driver) a short note in their own language (Hindi, Kannada, Bengali, Odia, Tamil, Telugu, English), reads it aloud for helpers who can't read, takes their voice replies, and keeps a monthly ledger both sides hear.

Built for the **Voice-First India hackathon (Scaler x Wispr Flow)**. Round 1 (idea, originally called GharBolo) and Round 2 (prototype, video, deck) are done.

**Status: shortlisted for the Finale, 13 December 2026, Scaler campus, Electronic City, Bengaluru.** Check-in 7:30 am, finale closes 8:00 pm. The demo is live, in person. Everything below serves that day.

## Links

| What | Where |
|---|---|
| Repo (public) | https://github.com/dakshu007/scalar-wisperflow-hackaton |
| Working branch (also the repo's default branch) | `claude/trusting-franklin-odomdo` |
| Website (GitHub Pages) | https://dakshu007.github.io/scalar-wisperflow-hackaton/ |
| Web app | https://dakshu007.github.io/scalar-wisperflow-hackaton/app |
| **Live stage (the finale demo)** | https://dakshu007.github.io/scalar-wisperflow-hackaton/stage |
| Android APK (rebuilt on every push) | https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk |
| Demo video | https://youtu.be/7w3tCbQ9ejs (also `public/demo/Unisay-Demo.mp4`) |
| Pitch deck | `public/Unisay-Pitch-Deck.pdf` (source `deck/deck.html`, render `node scripts/deck.cjs`) |
| Finale demo kit | `docs/finale/Unisay-Finale-Demo-Kit.pdf` (source `docs/finale/kit.html`, rendered with Playwright `page.pdf`, A4) |
| Finale preparation guide (for the owner) | `docs/finale/Unisay-Finale-Preparation-Guide.pdf` (source `docs/finale/guide.html`, pictures in `docs/finale/guide/`): how the app works, practice plan, demo script, 60 judge questions with answers, checklists |
| Listen page (opened from WhatsApp) | https://dakshu007.github.io/scalar-wisperflow-hackaton/n/#... |

## Rules (keep these)

1. **Never use em dashes or en dashes** in anything user-facing: UI text, README, deck, kit, commit messages, chat replies. Use a plain hyphen `-`. The owner asked for this explicitly. (The only allowed one is inside the date-range regex in `src/lib/dates.ts`, which parses user input.)
2. **Never print, log, commit or paste API keys.** Keys live only in GitHub secrets (below). The website and Docker builds must stay keyless: the hackathon rule is "app starts without any secret keys".
3. **Don't break the demo.** After any change to parsing, run `npm run test:parser` (must stay 118/118) and rehearse the stage flow (see "Verify the demo").
4. Push only to `claude/trusting-franklin-odomdo`. Every push triggers the APK build and the Pages deploy. Keep everything public and working at least until the finale results.
5. Don't commit changes to `tsconfig.tsbuildinfo` (it is rewritten by `tsc`); `git checkout -- tsconfig.tsbuildinfo` before committing.
6. Don't create pull requests unless asked.
7. **Talk to the owner in plain, simple English.** The owner is Tamil and does not know Hindi: don't use Hindi (or other Indian-language) phrases in chat replies unless quoting what the app says, and translate anything you quote.

## Stack

- React 18 + Vite 5 + TypeScript, Tailwind 4.1.11 (only on a few legacy pages), framer-motion, `qrcode`.
- Capacitor 7 Android app, package `app.unisay`. Plugins: `@capacitor/app`, local notifications, `@capacitor-community/speech-recognition`, text-to-speech. Custom native plugin `UnisayNative` (haptics, status-bar colours) in `android/app/src/main/java/app/unisay/`.
- Fonts bundled from `@fontsource-variable/*` (Google Sans + Noto Sans for Devanagari, Bengali, Oriya, Tamil, Telugu) so every script renders offline.
- No backend, no accounts. State is in `localStorage` (`unisay:v2`), synced across tabs and iframes with BroadcastChannel (that is how the stage page keeps 4 phones in sync).

## Commands

```bash
npm install
npm run dev            # http://localhost:5173 (Chrome or Edge for speech)
npm run build          # tsc + vite build
npm run build:pages    # Pages build under /scalar-wisperflow-hackaton/
npm run build:android  # build + cap sync android (then Android Studio)
npm run test:parser    # offline parser regression test, must pass
docker compose up --build   # keyless app on http://localhost:8080
```

## Where things are

```
src/main.tsx                 routes: /, /app (Home, /app/people, /app/ledger), /h/:id (helper phone), /stage, /n (listen page)
src/pages/Landing.tsx        landing page (+ landing.css)
src/pages/Stage.tsx          live projector stage (+ stage.css): employer phone + 3 helper phones in iframes, QR to APK, two-tap reset,
                             live line under the title (sent / heard / on WhatsApp / replies) and a glow when a note lands
src/pages/Listen.tsx         tap-to-listen page a helper opens from WhatsApp; the note is decoded from the link's #
src/app/shell/               Shell (top bar, page transitions, back rules), TabBar (glass, hold-and-slide), Drawer
src/app/flow/                Flow (understand -> review -> send, or -> add people), VoiceOverlay (talk panel), ReviewSheet, AddPeopleSheet
src/app/screens/             Home (chat, insights, composer, examples), People, Ledger, HelperPhone, HelperSheet
src/app/sheets/              SettingsSheet, ConnectAI (key status + paste field), ShoppingSheet, PhonesSheet
src/app/onboarding/          Welcome tour (handwritten "Super!"), Tips
src/app/ui/                  Art (line illustrations), Orb, Icons, kit (toasts, play), WhatsApp (per-note button + batch stepper)
src/app/app.css              design tokens (light + dark), all app styles
src/lib/parser.ts            OFFLINE parser: who gets what. findMentions -> one stretch per mention (readSegment) -> clauses (readUnit) -> actions.
                             Role words reach back inside their clause ("No milk tomorrow"); names read forward; people can share one instruction.
src/lib/people.ts            add people by voice: offline reader for name / job / language / pay / phone, AI version, looksLikeAddPeople
src/lib/dates.ts             dates (kal, naalaiku, naale, parso, weekday ranges, next week, weekend, N days / weeks)
src/lib/numbers.ts           spoken amounts (dhai sau, paanch hazaar, ainooru, fifteen hundred, 5k)
src/lib/whatsapp.ts          WhatsApp delivery: number clean-up, listen link (note inside the #), wa.me link, native share
src/lib/i18n.ts              verified message templates in 6 languages, LANGS, ROLES
src/lib/ai.ts                AI parse + translate (falls back to offline parser / free translation)
src/lib/brain.ts             AI connections: Claude/Gemini/OpenAI detected from key prefix, ElevenLabs voice, timeouts
src/lib/voice.ts, speech.ts  playback (ElevenLabs or device TTS) and speech recognition
src/lib/ledger.ts, insights.ts  monthly bill, "Summarise insights"
src/lib/store.ts, seed.ts    state, sample household (demoState), loadDemo/resetState
scripts/test-parser.mjs      regression test (esbuild bundle, 118 cases, clock fixed to the finale day): instructions, dates, amounts,
                             add-people, intent, and the demo line on all 7 weekdays. Add a case here BEFORE changing parser, dates, numbers or people.
docs/ROAST.md                the 8 Dec roast: every weakness found, its status, and what only the owner can test
scripts/check-submission.py  end-to-end check used by the Pages workflow against the Docker build
.github/workflows/android.yml   signed APK -> artifact + release `unisay-latest`
.github/workflows/pages.yml     Pages build + Docker check + deploy
```

## AI and keys

- The app works fully offline for everyday sentences (parser + verified templates + device voice).
- With keys: Claude for understanding/translation, ElevenLabs (Jessica voice, `eleven_multilingual_v2`, `eleven_v3` for bn/or/te) for natural voices.
- **Android build only** bakes keys from GitHub secrets: `UNISAY_BRAIN_KEY`, `UNISAY_VOICE_KEY`, optional `UNISAY_BRAIN_MODEL` -> `VITE_BRAIN_KEY` / `VITE_VOICE_KEY` / `VITE_BRAIN_MODEL`. Loaded on first launch, marked "built into this app" in Settings. The app never asks for keys on entry.
- Model in the app: `DEFAULT_MODEL.claude = 'claude-opus-5-5'` in `src/lib/brain.ts` (the owner asked for the best model, up to Opus 5.5, on 8 Dec; cost is not a concern). Settings has a picker: Opus 5.5 / Sonnet 5.5 / Haiku 5.5, as a safety valve if the network is slow. `CONFIG_VERSION` moves saved connections to a new default once. **Don't switch the in-app brain to Claude Fable 5.2** (`claude-fable-5-2`): turns are long, wrong for live JSON parsing on stage.
- Speed: Claude calls send `output_config: { effort: "low" }`, and Opus 5.5 also sends `speed: "fast"` (fast mode). If the API refuses a setting (400 / 429 / 529), `callClaude` retries with the next plainer one and remembers it for the session. The prompt tells Claude to leave `en` / `native` empty for clean structured actions; the app then writes them from the verified templates (`templatable` in `src/lib/ai.ts`), which halves the output and keeps the card equal to what is recorded.
- **This AI path was tested only against a fake API in this session (no key in the cloud session).** It must be tried once with the real key on the phone or laptop. If the review sheet says "Claude didn't answer", pick Sonnet in Settings and tell the next session.
- Timeouts (so the offline path takes over fast on bad Wi-Fi): brain 15 s, translation 10 s, ElevenLabs 7 s (a timeout goes straight to the device voice), free translation 7 s, key test 30 s.
- Voice clips: `recordVoices` (src/lib/voice.ts) fetches each note's ElevenLabs audio once at send time and stores it on the message (`audio`, data URL). Every screen, the stage iframes and the WhatsApp share reuse it. Only the newest 12 clips are kept; `persist` drops old clips when storage is full.
- Built-in keys follow the build (`upgrade` in brain.ts): a new APK with rotated keys replaces the old ones. Keys and prefs sync across tabs and the stage iframes through the `storage` event.
- The website has no keys. For the finale, keys are pasted once into Settings on the demo laptop's browser (stays in that browser's localStorage only).
- After the finale: remove keys from the laptop, revoke both keys, delete the `UNISAY_*` secrets.

## The finale demo (see docs/finale/Unisay-Finale-Demo-Kit.pdf)

- Laptop on the projector shows `/stage`. Android phone in hand for the real app and Easy mode.
- Demo line (tested online and offline, with or without punctuation):
  `Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.`
  Result: Ramesh (Hindi) no milk Fri-Sun, Manoj (Telugu) no paper Fri-Sun, Sunita (Bengali) paid leave Fri+Sat, Raju (Odia) iron only the school uniform.
- Flow: Talk -> review 4 cards -> Send to 4 -> play Sunita's note -> Sunita "Demo replies" (gas + ₹500 advance) -> on employer side tap "Approve ₹500 advance" -> Ledger tab shows the bill.
- Then on the Android phone: tap the green WhatsApp button on a note for a person with a real number saved (a second phone), press send in WhatsApp, and the note lands on the second phone.
- Backup if the mic fails: `+` -> Examples -> Tanglish.

### Verify the demo

```bash
npm run test:parser
npx vite build && npx vite preview --port 4173
```
`python3 scripts/check-submission.py http://localhost:4173/app <chrome path>` is the same check CI runs before the Pages deploy (it must pass or the site does not deploy).

Then drive `http://localhost:4173/stage` with Playwright (Chromium is preinstalled in cloud sessions): set `localStorage['unisay:prefs'] = {"onboarded":true,"tipsSeen":true}`, reset, type the demo line into the employer iframe's "Tell your home" box, Send, use Sunita's "Demo replies", approve the advance, open Ledger. Screenshot at 1920x1080 and 1366x768.

## Done so far (high level)

- Full Duet-style Android app: glass tab bar with hold-and-slide, haptics, dark/light, periwinkle palette, line-art illustrations, welcome tour + tips, Easy mode, back-gesture rules, insights summary, clear chat roles, empty household with "Add people".
- Offline parser for Tanglish/Hinglish; reads instructions forward from each name so speech without punctuation works.
- Landing page, README with banner/GIF/screens, pitch deck PDF, demo video, Docker one-command run, submission check in CI.
- Live stage for the finale, QR to APK, faster AI fallbacks, demo kit.
- 8 Dec, final pass: the real WhatsApp mark as the icon; a padding audit over 161 app screens, the landing page and the stage at five projector sizes (all clean); the stage scales to the room it measures; the finale preparation guide PDF.
- 8 Dec, roast (see `docs/ROAST.md`): add people by voice, Kannada as a helper language, replies from the listen page, saved voice clips, live words on Android, honest status line, parser rewrite with 108 tests, bill fixes (latest leave wins, rate change keeps old price, pro-rata "so far"), strict "say yes to send", checked AI answers.
- 8 Dec: WhatsApp delivery (number per person, per-note button, batch stepper, listen page `/n`, Android voice-file share in `UnisayNative.shareWhatsApp`), "Understood by ..." line on the review sheet, Opus 5.5 with low effort and fast mode, Kanglish and more dates / amounts in the parser, stage live line and landing glow, "Delivered to N phones" instead of "Heard by 0 of N".

## WhatsApp delivery (built on 8 Dec)

- Judges ask "How does the note actually reach the helper's phone?" Answer: one tap per helper opens WhatsApp on that person's chat with the note ready; the user presses send. No backend, no keys. Fully automatic sending needs the WhatsApp Business API and is the honest "next step".
- Web and stage: `wa.me/<number>?text=<note + listen link>` opens in a new tab. No number saved: WhatsApp asks to pick the contact. The sample household has no numbers, so the stage demo never depends on WhatsApp.
- Android: `UnisayNative.shareWhatsApp` opens WhatsApp directly. With an ElevenLabs voice and the Settings switch "Send the voice itself" on (pref `waAudio`), it attaches the MP3 with an `ACTION_SEND` intent and the `jid` extra. **This native path could not be run in the cloud session. The owner tests it on the phone.** If WhatsApp ignores the chat or the file, turn the switch off (text + link then goes through `wa.me`).
- The listen link always points at the public Pages site when made from the app or from localhost.

## Android things that could not be run in the cloud session (the owner tests them on the phone)

- **Live words** (`nativeListenLive` in src/lib/speech.ts): the speech plugin runs with `partialResults: true` (dictation mode), words arrive as events, and the ending is decided in JS: 2.5 s with no new words, the plugin's "stopped" event, 8 s of nothing, or 30 s in total. Tested only against a fake plugin with a fake clock. Falls back to the classic one-shot call if start fails or after two silent tries. Switch: Settings - "Show words while I speak" (pref `liveWords`).
- **WhatsApp voice file** (`UnisayNative.shareWhatsApp`), see the WhatsApp section.
- **Kannada wording** in src/lib/i18n.ts was written by AI and not read by a native speaker.

## Next (after the owner tests the APK)

1. Fix whatever the owner reports from the phone test: live words, WhatsApp voice file, Opus speed with the real key, Kannada wording.
2. The owner will show the app to 3 real people in Bengaluru and collect quotes for the pitch.

## Ideas to make it stronger before 13 Dec (pick carefully, demo stability first)

Items 1 to 5 of the old list are done (see "Done so far"). Still open:

1. **Streaming the Claude answer** so cards appear one by one (only if the real-key test shows Opus is slow).
2. **Names in Tamil / Hindi / Kannada script** are not matched offline (speaking language set to Tamil or Hindi): the app asks "Who is this for?". A small transliteration table would fix it.
3. **Replies inside Unisay**: today a helper's WhatsApp reply lands in WhatsApp. An Android share target ("share to Unisay") could bring it into the chat.
4. Keep `README.md`, the deck and the kit consistent with any change. No em dashes.
