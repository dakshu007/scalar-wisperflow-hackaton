# GharBolo — one voice line for your home

> Don't call everyone, *just speak once.*

Speak one sentence in English, Tanglish or Hinglish. GharBolo splits it per helper (cook, maid, milkman, paper boy, press-wala), translates it into each helper's own language (Bengali, Odia, Hindi, Tamil, Telugu), delivers it as a voice note they can play without reading, and writes the monthly hisaab from everything both sides said.

Built for the Voice-First India hackathon (Scalar × Wispr Flow).

## Try GharBolo

[Open the live site](https://dakshu007.github.io/scalar-wisperflow-hackaton/) or start the web app from a clone with Docker Compose:

```bash
docker compose up --build
```

Visit http://localhost:8080. The published port opens Household directly. Choose the Hinglish example, review each note, and send. The local helper inbox and Hisaab reflect the confirmed changes. The container starts with no API keys and no `.env` file. Optional build and Worker settings are documented in `.env.example`.

[Watch the narrated product demo](https://dakshu007.github.io/scalar-wisperflow-hackaton/#demo) · [Pitch and workflow PDF](https://dakshu007.github.io/scalar-wisperflow-hackaton/demo/GharBolo-Pitch-and-Workflow.pdf)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173 in **Chrome or Edge** (they have the Web Speech API).

| Route | What it is |
|---|---|
| `/` | Landing page |
| `/app` | Claude chat and ElevenLabs live assistant |
| `/app/household` | Speak or type a household note and review the translations |
| `/app/tasks` | Local task list with dictation |
| `/app/studio` | Generate, copy, and save drafts |
| `/app/hisaab` | Monthly ledger: calendar, voice bill, UPI QR |
| `/app/helpers` | Add helpers, settings, optional AI key |
| `/h/:id` | A helper's phone (e.g. `/h/sunita`): big play buttons + one mic |
| `/stage` | **Demo stage**: the employer and 3 helper phones live, side by side |

Household screens sync across tabs and iframes on the same browser and origin. Android keeps household data on the phone. The helper inboxes are local views and cross-device delivery requires a shared household backend.

## 2-minute demo script

1. Open `/stage`.
2. On the employer phone, hold the mic and say:
   *"Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga."*
   (or tap the **Tanglish** example chip)
3. The confirm sheet shows 4 cards in 4 scripts and reads back a summary. Say **"seri"** (or tap Send).
4. Voice notes appear on Sunita's, Raju's and Ramesh's phones. Press play.
5. On Sunita's phone, open **Demo replies** and tap the Bengali one (or hold the mic and speak Bengali).
6. The employer sees *"Didi, the gas is almost finished, and I need a ₹500 advance"* with chips: **Add gas to shopping list**, **Approve ₹500 advance**.
7. Open **Hisaab**: leaves, pauses and the advance are already there. Tap **Send to Sunita** and she hears her bill in Bengali.
8. Show the error handling: the **Misheard** chip ("Ramessh…" → "Did you mean Ramesh?") and the **Money** chip (never guesses an amount).

## How it handles the messy real world

- **Mixed languages**: an offline parser understands everyday English/Hinglish/Tanglish (weekday ranges, *kal / naalaiku / parso*, *vendam / mat / nahi*, *dhai sau / ainooru*). With a free Gemini key it understands any sentence.
- **Noise**: recordings under 1 s or with an empty transcript get "Sorry, couldn't hear that, konjam closer to the phone", and a live volume meter shows you're being heard.
- **Misheard names**: fuzzy matching asks "Did you mean Ramesh?" before sending.
- **Money**: an amount is never guessed. If it's missing, you're asked.
- **Always confirm**: a spoken one-line summary, per-person cards with numbers and dates highlighted, voice "yes/seri/haan", and a 10-second undo.
- **Missing TTS voice** (e.g. Odia on many devices): it plays in Hindi and the text is shown large.
- **Untranslatable reply**: the original audio stays playable, marked "Couldn't translate, tap to listen".

## Free stack

- React + Vite + Tailwind + Framer Motion
- Browser Web Speech API for speech-to-text and text-to-speech (free, on-device / browser)
- Verified message templates in 6 languages for structured instructions
- Optional: Google Gemini free tier (key stays in the browser) for any-sentence understanding and translation
- MyMemory free translation API as a keyless fallback
- `qrcode` for UPI payment QR codes

## Android APK

Open the latest successful **Build Android APK** run in the repository's Actions tab and download **GharBolo-Android**. Unzip the artifact and install `app-debug.apk` on a phone for testing. Android may ask you to allow installs from the app that opens the APK. CI builds use debug signing. APKs from different runners may require uninstalling the earlier test build, which clears local data.

To build locally with Node 22, Java 21, and Android SDK Platform 35:

```bash
npm ci
npm run build:android
(cd android && ./gradlew assembleDebug)
```

The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

### Connect AI directly on Android

In version 1.1, tap the profile initial and open **AI connections**. For Claude, select **Add API key**, paste your key, and choose a model available to your account. For ElevenLabs, enter the API key and the voice agent ID. **Test & save** makes a small Claude request or requests a signed ElevenLabs session link, then saves the successful connection. You can retest or disconnect each provider independently. Provider keys stay encrypted on the phone using Android Keystore, and requests go directly to the selected provider. A saved device connection takes priority for that provider. The existing Worker connection remains available for the web app and for phones using a shared backend.

## Optional shared backend for Claude and ElevenLabs

Use a Cloudflare account with Workers enabled. From the repository root, run:

```bash
npx --yes wrangler@4 login && bash scripts/deploy-assistant.sh
```

Enter the Anthropic API key, the ElevenLabs API key, and the ElevenLabs agent ID at the prompts. Use an ElevenLabs agent configured for voice and signed-URL authentication. The script deploys a Worker with both provider keys stored as secrets, prints a Worker URL and generates an app access token if you leave that prompt blank. Enter the URL and token under **Settings → AI connection** on your phone, then tap **Connect**. Keep the access token private. Connections and drafts are saved on the current device. Claude chat and ElevenLabs live voice run as separate sessions. Choose Claude in your ElevenLabs agent's model settings to use Claude for live voice as well.

On Android, dictation and message playback use Android's speech services. Recognized replies can be read back with TTS. The browser demo also supports keeping the original microphone recording.

## Deploy the website

Live on GitHub Pages: https://dakshu007.github.io/scalar-wisperflow-hackaton/ — every push to the default branch redeploys via `.github/workflows/pages.yml` after checking the Docker container and publishing the built site to the configured `gh-pages` branch.

Also works as a static site on Vercel or Netlify: `npm run build` produces `dist/` (SPA rewrites in `vercel.json` and `public/_redirects`).
