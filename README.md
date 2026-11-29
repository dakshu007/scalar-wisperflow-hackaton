# Unisay - Speak once. Run the home.

Say it once, the way you talk at home - English, Tanglish, Hinglish. Unisay works out who needs to hear what, writes each person a short note in their own language (Hindi, Bengali, Odia, Tamil, Telugu, English), reads it aloud for helpers who don't read, and keeps a monthly ledger that both sides hear.

**Android app:** [Download Unisay.apk](https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk) (built by GitHub Actions on every push, same signing key every time).

## Try Unisay

- **Android:** install [Unisay.apk](https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk).
- **Landing page:** https://dakshu007.github.io/scalar-wisperflow-hackaton/
- **Demo video (2:12):** https://youtu.be/7w3tCbQ9ejs (also at https://dakshu007.github.io/scalar-wisperflow-hackaton/demo/Unisay-Demo.mp4) (script and shot list: `video/SCRIPT.md`; rendered by `video/record.cjs`)
- **Pitch deck (PDF):** https://dakshu007.github.io/scalar-wisperflow-hackaton/Unisay-Pitch-Deck.pdf (source: `deck/deck.html`, render with `node scripts/deck.cjs`)
- **Web app:** open the [app in your browser](https://dakshu007.github.io/scalar-wisperflow-hackaton/app).
- **Docker (one command, no keys, no `.env`):**

```bash
docker compose up --build
```

Then open http://localhost:8080. It lands on the app: skip the welcome tour, tap **Try a sample household**, then **+** → **Hinglish**, review the two notes and press **Send**.

## Develop

```bash
npm install
npm run dev            # web, http://localhost:5173 (Chrome or Edge for speech)
npm run build:android  # web build + Capacitor sync for Android Studio
```

## What's in the app

| Screen | What it does |
|---|---|
| **First launch** | A five-step welcome tour with a handwritten “Super!” finish, your name, optional Easy mode, then three in-app tips. The household starts empty with “Add your first person” (or “Try a sample household”). |
| **Home** | Month at a glance (total, already paid, still to give) with **Summarise insights**, then a conversation with your household. Tap **Talk** (or the orb) and speak in any language mix, or type. Review one card per person, in their language, read back aloud. Say “yes / seri / haan” or tap **Send**. 10-second undo. Clear **You**, **Unisay** and helper bubbles. Helper replies arrive translated, with one-tap actions (add to shopping list, approve an advance, approve leave, log clothes, update a rate). |
| **People** | Everyone who helps at home: job, language, pay rule, UPI, today's status, this month so far. Add, edit or remove people. |
| **Ledger** | The month written by voice: calendar of leave, pauses, extras and advances, the bill, the bill as a voice note in the helper's language, UPI QR and a WhatsApp share. Every entry shows who said it and can be removed. |
| **Helper phones** (side button) | The helper's side: big play buttons, nothing to read, one big mic to reply, and their own bill read aloud. |
| **Menu / Settings** | Left drawer with shopping list and month-end bills; Settings for AI status, speaking language, light/dark/system theme, Easy mode, haptics, notifications, sample household and fresh start. |

### AI is built in

The Android app ships with **Claude** (understanding and translation) and **ElevenLabs** (natural voices in every language) already connected, so it never asks for a key. Settings → AI shows both as "built into this app". Settings also accepts your own **Claude**, **Gemini**, **OpenAI** or **ElevenLabs** key: the provider is recognised from the key and tested before saving. Without keys, an offline parser and verified templates handle everyday English, Tanglish and Hinglish, and the phone's own voice reads messages aloud.

### When things go wrong

- **Mixed languages:** weekday ranges, *kal / naalaiku / parso*, *vendam / mat / nahi*, *dhai sau / ainooru* are understood offline.
- **Noise or silence:** “Sorry, I couldn't hear that. Come a little closer to the phone and try again.”
- **Misheard names:** “Did you mean Ramesh?” before anything is sent.
- **Money:** never guessed; you're asked for the amount.
- **Missing voice for a language:** falls back to Hindi with the text shown large, or use ElevenLabs.
- **Reply that can't be translated:** the original audio stays playable.

## Built-in AI keys (Android build only)

The Android workflow bakes AI keys into the APK from repository secrets, so testers never paste anything:

| Secret | Value |
|---|---|
| `UNISAY_BRAIN_KEY` | A Claude (`sk-ant-…`), Gemini (`AIza…`) or OpenAI (`sk-…`) key |
| `UNISAY_VOICE_KEY` | An ElevenLabs key (`sk_…`), read aloud with the Jessica voice |
| `UNISAY_BRAIN_MODEL` | Optional model override |

The keys are loaded on first launch; the app never shows a key prompt. The website and Docker builds never receive them. Anyone who unpacks the APK can read them, so use keys with spending limits and rotate them after testing.

## Android build

GitHub Actions (`.github/workflows/android.yml`) builds a signed release APK on every push, uploads it as the **Unisay-Android** artifact and publishes it to the `unisay-latest` release for a direct download link. Every build is signed with the same key in `android/app/unisay-debug.keystore`, so new builds install over old ones.

Native pieces: Capacitor 7, a small `UnisayNative` plugin for haptics and status-bar colours, local notifications, on-device speech recognition and text-to-speech. Package `app.unisay`, Android 7+.
