# Unisay - project handoff for Claude

Read this first. It is the full context for continuing work on this repo in a new Claude session.

## What this is

**Unisay - Speak once. Run the home.** A voice-first app for Indian households. The employer speaks once, in English, Tamil, Hindi or a mix (Tanglish, Hinglish). Unisay splits the sentence by person, writes each helper (cook, maid, milkman, newspaper, press-wala, driver) a short note in their own language (Hindi, Bengali, Odia, Tamil, Telugu, English), reads it aloud for helpers who can't read, takes their voice replies, and keeps a monthly ledger both sides hear.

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
| Finale demo kit | `docs/finale/Unisay-Finale-Demo-Kit.pdf` (source `docs/finale/kit.html`) |

## Rules (keep these)

1. **Never use em dashes or en dashes** in anything user-facing: UI text, README, deck, kit, commit messages, chat replies. Use a plain hyphen `-`. The owner asked for this explicitly. (The only allowed one is inside the date-range regex in `src/lib/dates.ts`, which parses user input.)
2. **Never print, log, commit or paste API keys.** Keys live only in GitHub secrets (below). The website and Docker builds must stay keyless: the hackathon rule is "app starts without any secret keys".
3. **Don't break the demo.** After any change to parsing, run `npm run test:parser` (must stay 12/12) and rehearse the stage flow (see "Verify the demo").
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
src/main.tsx                 routes: /, /app (Home, /app/people, /app/ledger), /h/:id (helper phone), /stage
src/pages/Landing.tsx        landing page (+ landing.css)
src/pages/Stage.tsx          live projector stage (+ stage.css): employer phone + 3 helper phones in iframes, QR to APK, two-tap reset
src/app/shell/               Shell (top bar, page transitions, back rules), TabBar (glass, hold-and-slide), Drawer
src/app/flow/                Flow (understand -> review -> send), VoiceOverlay (talk panel), ReviewSheet
src/app/screens/             Home (chat, insights, composer, examples), People, Ledger, HelperPhone, HelperSheet
src/app/sheets/              SettingsSheet, ConnectAI (key status + paste field), ShoppingSheet, PhonesSheet
src/app/onboarding/          Welcome tour (handwritten "Super!"), Tips
src/app/ui/                  Art (line illustrations), Orb, Icons, kit (toasts, play)
src/app/app.css              design tokens (light + dark), all app styles
src/lib/parser.ts            OFFLINE parser: who gets what (mentions, segments, actions)
src/lib/dates.ts             dates in English/Tanglish/Hinglish (kal, naalaiku, parso, weekday ranges)
src/lib/i18n.ts              verified message templates in 6 languages, LANGS, ROLES
src/lib/ai.ts                AI parse + translate (falls back to offline parser / free translation)
src/lib/brain.ts             AI connections: Claude/Gemini/OpenAI detected from key prefix, ElevenLabs voice, timeouts
src/lib/voice.ts, speech.ts  playback (ElevenLabs or device TTS) and speech recognition
src/lib/ledger.ts, insights.ts  monthly bill, "Summarise insights"
src/lib/store.ts, seed.ts    state, sample household (demoState), loadDemo/resetState
scripts/test-parser.mjs      parser regression test (esbuild bundle, 12 cases)
scripts/check-submission.py  end-to-end check used by the Pages workflow against the Docker build
.github/workflows/android.yml   signed APK -> artifact + release `unisay-latest`
.github/workflows/pages.yml     Pages build + Docker check + deploy
```

## AI and keys

- The app works fully offline for everyday sentences (parser + verified templates + device voice).
- With keys: Claude for understanding/translation, ElevenLabs (Jessica voice, `eleven_multilingual_v2`, `eleven_v3` for bn/or/te) for natural voices.
- **Android build only** bakes keys from GitHub secrets: `UNISAY_BRAIN_KEY`, `UNISAY_VOICE_KEY`, optional `UNISAY_BRAIN_MODEL` -> `VITE_BRAIN_KEY` / `VITE_VOICE_KEY` / `VITE_BRAIN_MODEL`. Loaded on first launch, marked "built into this app" in Settings. The app never asks for keys on entry.
- Model in the app: `DEFAULT_MODEL.claude = 'claude-sonnet-5-5'` in `src/lib/brain.ts`. Keep the in-app model fast: parsing must finish well inside the 15 s timeout. **Don't switch the in-app brain to Claude Fable 5.2** (`claude-fable-5-2`): thinking is always on, turns are long and it costs 4x Sonnet, which is right for coding sessions, wrong for live JSON parsing on stage.
- Timeouts (so the offline path takes over fast on bad Wi-Fi): brain 15 s, translation 10 s, ElevenLabs 10 s, free translation 7 s, key test 30 s.
- The website has no keys. For the finale, keys are pasted once into Settings on the demo laptop's browser (stays in that browser's localStorage only).
- After the finale: remove keys from the laptop, revoke both keys, delete the `UNISAY_*` secrets.

## The finale demo (see docs/finale/Unisay-Finale-Demo-Kit.pdf)

- Laptop on the projector shows `/stage`. Android phone in hand for the real app and Easy mode.
- Demo line (tested online and offline, with or without punctuation):
  `Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.`
  Result: Ramesh (Hindi) no milk Fri-Sun, Manoj (Telugu) no paper Fri-Sun, Sunita (Bengali) paid leave Fri+Sat, Raju (Odia) iron only the school uniform.
- Flow: Talk -> review 4 cards -> Send to 4 -> play Sunita's note -> Sunita "Demo replies" (gas + ₹500 advance) -> on employer side tap "Approve ₹500 advance" -> Ledger tab shows the bill.
- Backup if the mic fails: `+` -> Examples -> Tanglish.

### Verify the demo

```bash
npm run test:parser
npx vite build && npx vite preview --port 4173
```
Then drive `http://localhost:4173/stage` with Playwright (Chromium is preinstalled in cloud sessions): set `localStorage['unisay:prefs'] = {"onboarded":true,"tipsSeen":true}`, reset, type the demo line into the employer iframe's "Tell your home" box, Send, use Sunita's "Demo replies", approve the advance, open Ledger. Screenshot at 1920x1080 and 1366x768.

## Done so far (high level)

- Full Duet-style Android app: glass tab bar with hold-and-slide, haptics, dark/light, periwinkle palette, line-art illustrations, welcome tour + tips, Easy mode, back-gesture rules, insights summary, clear chat roles, empty household with "Add people".
- Offline parser for Tanglish/Hinglish; reads instructions forward from each name so speech without punctuation works.
- Landing page, README with banner/GIF/screens, pitch deck PDF, demo video, Docker one-command run, submission check in CI.
- Live stage for the finale, QR to APK, faster AI fallbacks, demo kit.

## Next priority (agreed on 8 Dec)

**Build real WhatsApp delivery first** (item 3 below). The biggest question judges will ask is "How does the note actually reach the helper's phone?" Today the helper screen is a simulation on the same device. Goal: after Send, each helper's note (text in their language, plus the voice note where possible) can be shared to WhatsApp in one tap, using the helper's phone number from People. Keep the demo flow on `/stage` unchanged and working.

The owner will separately show the app to 3 real people in Bengaluru and collect quotes for the pitch.

## Ideas to make it stronger before 13 Dec (pick carefully, demo stability first)

1. **Faster AI on stage**: send `output_config: { effort: "low" }` on the parse/translate calls in `src/lib/brain.ts` (Sonnet 5.5 thinks by default; low effort cuts latency). Test with a real key; keep the 15 s fallback.
2. **Show "understood offline" vs "understood by Claude"** subtly on the review sheet, so judges see both brains.
3. **WhatsApp delivery** for helpers: share each voice note/bill to WhatsApp (text share exists in Ledger; extend to per-note audio where possible).
4. **More parser coverage** with tests first in `scripts/test-parser.mjs`: Kannada-English mixes (Bengaluru judges), "day after tomorrow", amounts like "dhai sau", "next week".
5. **Stage polish**: a big "Heard by N of 4" counter or a subtle pulse on a helper phone when a note lands.
6. Keep `README.md`, the deck and the kit consistent with any change. No em dashes.
