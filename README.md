# Unisay — Speak once. Run the home.

Say it once, the way you talk at home — English, Tanglish, Hinglish. Unisay works out who needs to hear what, writes each person a short note in their own language (Hindi, Bengali, Odia, Tamil, Telugu, English), reads it aloud for helpers who don't read, and keeps a monthly ledger that both sides hear.

**Android app:** [Download Unisay.apk](https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk) (built by GitHub Actions on every push, same signing key every time).

## Try Unisay

- **Android:** install [Unisay.apk](https://github.com/dakshu007/scalar-wisperflow-hackaton/releases/download/unisay-latest/Unisay.apk).
- **Web:** open the [live site](https://dakshu007.github.io/scalar-wisperflow-hackaton/app).
- **Docker (one command, no keys, no `.env`):**

```bash
docker compose up --build
```

Then open http://localhost:8080. It lands on the app. Tap **+** → **Hinglish**, review the two notes and press **Send**.

## Develop

```bash
npm install
npm run dev            # web, http://localhost:5173 (Chrome or Edge for speech)
npm run build:android  # web build + Capacitor sync for Android Studio
```

## What's in the app

| Screen | What it does |
|---|---|
| **Home** | A conversation with your household. Tap **Talk** (or the orb) and speak in any language mix, or type. Review one card per person, in their language, read back aloud. Say “yes / seri / haan” or tap **Send**. 10-second undo. Helper replies arrive translated, with one-tap actions (add to shopping list, approve an advance, approve leave, log clothes, update a rate). |
| **People** | Everyone who helps at home: job, language, pay rule, UPI, today's status, this month so far. Add, edit or remove people. |
| **Ledger** | The month written by voice: calendar of leave, pauses, extras and advances, the bill, the bill as a voice note in the helper's language, UPI QR and a WhatsApp share. Every entry shows who said it and can be removed. |
| **Helper phones** (side button) | The helper's side: big play buttons, nothing to read, one big mic to reply, and their own bill read aloud. |
| **Menu / Settings** | Shared shopping list, month-end bills, AI keys, speaking language, light/dark/system theme, haptics and notifications. |

### AI is optional and stays on the phone

Paste a key in the **Give Unisay a brain** card. The app recognises the provider from the key and tests it before saving: **Claude**, **Gemini** or **OpenAI** for understanding and translation, **ElevenLabs** for natural voices in every language. Once a brain is connected the card disappears. Without keys, an offline parser and verified templates handle everyday English, Tanglish and Hinglish, and the phone's own voice reads messages aloud.

### When things go wrong

- **Mixed languages:** weekday ranges, *kal / naalaiku / parso*, *vendam / mat / nahi*, *dhai sau / ainooru* are understood offline.
- **Noise or silence:** “Sorry, I couldn't hear that. Come a little closer to the phone and try again.”
- **Misheard names:** “Did you mean Ramesh?” before anything is sent.
- **Money:** never guessed; you're asked for the amount.
- **Missing voice for a language:** falls back to Hindi with the text shown large, or use ElevenLabs.
- **Reply that can't be translated:** the original audio stays playable.

## Android build

GitHub Actions (`.github/workflows/android.yml`) builds a signed release APK on every push, uploads it as the **Unisay-Android** artifact and publishes it to the `unisay-latest` release for a direct download link. Every build is signed with the same key in `android/app/unisay-debug.keystore`, so new builds install over old ones.

Native pieces: Capacitor 7, a small `UnisayNative` plugin for haptics and status-bar colours, local notifications, on-device speech recognition and text-to-speech. Package `app.unisay`, Android 7+.
