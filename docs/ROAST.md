# Unisay roast - 8 December 2026

An honest list of what was wrong with the app five days before the finale, where each problem came from, and what was done about it. Three passes were made:

1. **The owner's pass** - using the app and asking "why do I have to do this by hand?"
2. **A judge's pass** - what a skeptical judge would attack in the product and the pitch.
3. **Two independent reviews** - one ran about 240 real sentences through the offline parser and read the logic line by line; one walked through every screen as a first-time user.

Status words used below:

- **Fixed** - changed, tested here, pushed.
- **Test on your phone** - built, but it needs a real Android phone or a real API key to prove.
- **Open** - not fixed, with the reason.

---

## 1. Product weaknesses a judge would attack

| # | The roast | Status |
|---|---|---|
| 1.1 | **"You call it voice-first, but I have to fill a form to add each person."** | **Fixed.** Say who helps at home: "Sunita is my cook, she speaks Bengali, salary 6000. Ramesh is the milkman, Hindi." One card per person, then Add. A language is never guessed; the card asks. The form is still there as "Fill a form instead". |
| 1.2 | **"The finale is in Bengaluru and it does not speak Kannada."** | **Fixed.** Kannada is a helper language (wording, font, voice setting), and Kannada-English input is understood. The Kannada wording was written by AI: ask one Kannada speaker to read the six sentences before the finale. |
| 1.3 | **"The helper can hear the note. How do they answer?"** | **Fixed.** The listen page has two big buttons, "Okay" and a voice reply, that go back to you on WhatsApp. Add your own number in Settings. Replies arrive in WhatsApp, not inside Unisay: that is the honest limit until the Business API. |
| 1.4 | **"Delivered to 4 phones" - delivered how?** The status line claimed delivery before anything left the phone. | **Fixed.** It now says "4 voice notes ready", then "On WhatsApp: 2 of 4", then "Heard by ...". |
| 1.5 | **Voice notes could stall for up to 20 seconds on bad Wi-Fi**, exactly when you tap play on stage. | **Fixed.** Each note's voice is fetched once at send time and saved with the note. Play is instant on every screen and works after the network drops. The wait before the device voice takes over is 7 seconds, not 20. |
| 1.6 | **On the phone, nothing appears while you speak**, and a pause between sentences could end the recording. | **Test on your phone.** Words now appear as you speak and short pauses are allowed. If the mic stops too early or misses words, turn off Settings - "Show words while I speak". |
| 1.7 | **"No server" is not the whole truth.** With AI on, the sentence goes to Claude and the note text to ElevenLabs. | **Fixed** in the demo kit answer: no Unisay server, AI providers only when AI is on, nothing leaves the phone offline. |
| 1.8 | **Saying "Okay, so here are four cards" near the mic could send the notes.** After the read-back the app listened for yes or no, and "ok", "done", "wait", "stop" all counted. | **Fixed.** Only a short clear answer counts (yes, send, seri, haan / no, cancel). A sentence never does. |
| 1.9 | Sending is one tap per helper, not automatic. | **Open, by choice.** Automatic sending needs the WhatsApp Business API, a server and Meta approval. Say it as the next step. |
| 1.10 | The API keys inside the APK can be pulled out by anyone who unpacks it. | **Open, known.** Use keys with a spending limit and revoke them after the finale (already in the checklist). A new APK with new keys now replaces the old keys on a phone that already had the app. |
| 1.11 | Everything lives on one phone: no backup, no second family member. | **Open.** Honest answer: family sharing and backup are on the roadmap. |

## 2. The offline parser said the wrong thing (found by the code review)

The connected AI handles free sentences, so these only showed when Claude was off or slow. But "works offline" is a claim on the slide, so the offline answers must not be wrong. The test file grew from 29 to 118 cases, written before the fixes.

| # | What was said | What came out before | Status |
|---|---|---|---|
| 2.1 | "No milk tomorrow" | "Ramesh, milk tomorrow" (the "No" was lost). Same for "Two extra packets of milk tomorrow" and the app's own hint "Kal guests aa rahe hain, 6 roti extra" (Hindi: guests are coming tomorrow, 6 extra rotis). | **Fixed** |
| 2.2 | "Ramesh, leave the milk packets outside the door" | Paid leave for the milkman. "Sunita, don't add too much salt" became "no need to come tomorrow". | **Fixed** - these are plain notes now. |
| 2.3 | "Sunita 2 days leave, no salary cut" | Unpaid. And "cut salary" came out as paid. | **Fixed** |
| 2.4 | "Don't give leave to Sunita tomorrow" | Paid leave tomorrow. | **Fixed** - never grants leave; the card is marked Unsure. |
| 2.5 | "Sunita and Lakshmi both leave tomorrow" | Lakshmi fine, Sunita got a broken card "Sunita, sunita and". | **Fixed** |
| 2.6 | "Sunita 2 days leave and 500 advance" | Only the advance; the leave vanished. | **Fixed** - one person can get several instructions. |
| 2.7 | "Lakshmi, wash the clothes tomorrow" | A second card for the press-wala: "Raju, clothes tomorrow". | **Fixed** |
| 2.8 | "rendu aayiram" (Tamil: two thousand), "eradu saavira" (Kannada: two thousand), "thirty five hundred" | ₹1000, ₹1000, ₹500. | **Fixed** |
| 2.9 | "Sunita's number is 9876543210, give her advance" | ₹9876543210 advance. "please do so" became ₹200. | **Fixed** - it asks for the amount. |
| 2.10 | "Sunita, come at 7 tomorrow and make 2 extra rotis" | 7 extra rotis. | **Fixed** - a clock time or a head-count is never a quantity. |
| 2.11 | "from tomorrow to Friday", "till Wednesday", "the 15th", "next 2 weeks", "Saturday and Sunday" said on a Sunday | Wrong days, or just tomorrow. | **Fixed** |
| 2.12 | "Sunita leave for 10 days" | The note said "from tomorrow to Wednesday", which sounds like 3 days. | **Fixed** - far days carry their date: "Wednesday 23". |
| 2.13 | "Laxmi 500 advance" (the usual spelling from speech) | "Who is this for?" | **Fixed** - Laxmi is Lakshmi, Sunitha is Sunita. |
| 2.14 | Speaking language set to Tamil or Hindi, and a name is said | Nothing at all: no card, no question. | **Fixed halfway.** It now asks "Who is this for?". Matching a name written in Tamil or Hindi script to "Sunita" still needs the AI. |
| 2.15 | A helper named "C++" or "A*" | The parser crashed and the app stayed on "thinking" until reload. | **Fixed** - names are safe, and a failed parse always frees the mic. |
| 2.16 | Any free note | The name twice: "Raju, raju took 8 shirts today". | **Fixed** |

## 3. Bill and ledger

| # | The roast | Status |
|---|---|---|
| 3.1 | Say "leave", then correct it to "unpaid leave": the bill kept the first one. | **Fixed** - the latest word for a day wins. |
| 3.2 | A milk rate change re-priced the days already delivered. | **Fixed** - the old price stays for days up to today; the bill shows both lines. |
| 3.3 | "So far" for a cook showed the whole month's salary on the 13th. | **Fixed** - it counts the paid days up to today. |
| 3.4 | An advance larger than the salary just disappeared. | **Shown, not yet carried over** - the bill shows "Advance to adjust next month", but next month's bill does not take it off by itself yet (found in the review of 11 Dec, see 6k). |
| 3.5 | The UPI link sent an amount of 0 when nothing was due. | **Fixed** |
| 3.6 | The sample UPI ids (sunita@upi) are not real, so a judge who scans the Pay QR sees an error. | **Open.** Do not offer the QR for scanning on stage, or put a real UPI id on one person. |

## 4. Review screen and AI answers

| # | The roast | Status |
|---|---|---|
| 4.1 | Editing a card changed the words but not what was recorded (say Friday, record tomorrow). | **Fixed** - the edited words are read again. |
| 4.2 | Answering "Who is this for?" for someone who already had a card added the sentence in English only. | **Fixed** |
| 4.3 | Setting an advance on an AI-written card left the helper's message without it. | **Fixed** |
| 4.4 | An amount question could not be skipped, and with a bad AI answer could not be answered at all. | **Fixed** - "No advance - skip". |
| 4.5 | The "Advance requested - set amount" button on a reply was dead, and kept "1 waiting" on Home for ever. | **Fixed** - it asks for the amount. |
| 4.6 | A sloppy AI answer could put the word "undefined", an empty card, a past date or text instead of a number into the ledger. | **Fixed** - every AI answer is checked before it becomes a card. |
| 4.7 | Keys pasted in one phone of the stage did not reach the other three until reload. | **Fixed** |
| 4.8 | The real Claude and ElevenLabs path has only been tested against fake servers in the cloud session. | **Test on your phone or laptop.** Say the demo line once with the real keys and read the "Understood by Claude in ..." line. |

## 5. Add people by voice (new, then roasted)

| # | The roast | Status |
|---|---|---|
| 5.1 | "Add 2 extra milk packets tomorrow" opened the add-people screen with nobody in it. | **Fixed** |
| 5.2 | "Mom is the cook today so Sunita take leave" offered to add "Mom". | **Fixed** - a sentence that names someone already at home is an instruction. |
| 5.3 | After "Add people by voice", the next typed message was still treated as adding people. | **Fixed** |
| 5.4 | "both speak Hindi, 6000 each" reached only the last person. | **Fixed** |

## 6. First-time user walkthrough (found by the second review)

| # | The roast | Status |
|---|---|---|
| 6.1 | **On the stage, the "Approve ₹500 advance" button landed under the tab bar** after Sunita's reply. The key step of the demo needed an unplanned scroll, and a miss switched tabs. | **Fixed.** The newest bubble now stops above the composer. Checked at 1920x1080, 1366x768, 1280x720 and 1024x768 with no scrolling. |
| 6.2 | **A double tap on Send sent everything twice:** 8 notes, doubled ledger rows. | **Fixed** - a second tap does nothing. |
| 6.3 | The stage's big line read "Heard by 0 of 4" right after sending, which looks like a failure. | **Fixed** - "4 voice notes ready" until the first play. |
| 6.4 | The stage did not fit small projectors: at 1024 wide the QR card sat on the title; at 1366x768 the page was a few pixels too tall. | **Fixed** - the QR moves below the phones on narrow screens and the phones scale a little smaller. Still, ask the venue for 1920x1080. |
| 6.5 | Toasts piled up three deep and the "Sent ... Undo" toast stayed 10 seconds over other screens. | **Fixed** - two at most, never the same line twice, 7 seconds. |
| 6.6 | An unpaid leave note said only "Leave noted", hiding the pay cut. | **Fixed** - it says "unpaid" in every language. |
| 6.7 | The person form saved a bad phone number and a second person with the same name. | **Fixed** - Save is blocked with a plain reason. |
| 6.8 | "Send to Sunita" tapped three times sent the bill three times. The newspaper man's bill counted "packets". | **Fixed** |
| 6.9 | Removing a person left their notes and ledger rows behind. | **Fixed** |
| 6.10 | "Everyone, we are away next week" gave "I couldn't tell who that was for". | **Fixed** - it goes to the whole household. |
| 6.11 | The landing page said replies "come back translated" and "one tap sends each note", and left Kannada out. | **Fixed** in the text. **Open:** the phone pictures on the landing page are from November and do not show the WhatsApp buttons. |
| 6.12 | With no key, a free-text sentence is sent to the free MyMemory translation site. | **Open, now stated** in the privacy answer of the demo kit. |
| 6.13 | The Talk panel showed a crossed-out mic next to "Listening"; Escape did not close it; no-name greeting said "Good evening, there." | **Fixed** |
| 6.14 | The demo line's Odia card keeps "school uniform" in English letters, and names stay in English letters. | **Open.** The words are kept exactly as you said them; the AI path translates them. |
| 6.15 | A browser with no voice for a language reads the note with a Hindi voice. | **Open.** Paste the ElevenLabs key on the demo laptop, then every language has its own voice. |

## 6b. Padding and layout test (second pass)

A script visits 23 app screens at 5 sizes (320, 360, 412 and 820 wide, light, dark and Easy mode: 161 screens), the landing page at 5 sizes and the whole stage demo at 5 projector sizes. It measures what a person would notice: anything running off the screen or out of its card, text cut off or squeezed, tap targets under 34 px, and content hidden under the bottom bars.

| # | Found | Status |
|---|---|---|
| 6b.1 | The WhatsApp logo was a hand-drawn outline that turned into a blob at small sizes. | **Fixed** - the real WhatsApp mark, solid, crisp at every size. |
| 6b.2 | On a 320 px phone the "Tell your home..." hint wrapped onto two lines and was cut. | **Fixed** |
| 6b.3 | The long action under a reply ("Add gas cylinder to shopping list") stuck out of its bubble on small phones and in Easy mode. | **Fixed** - it wraps inside the bubble. |
| 6b.4 | "Pay ₹6,000" and "You said" wrapped inside their one-line pills on small phones. | **Fixed** |
| 6b.5 | In the person sheet, the status pill and the WhatsApp number sat at different heights. | **Fixed** - one centred row. |
| 6b.6 | On People, the last card sat under the round + button. | **Fixed** |
| 6b.7 | The tip's close button was 18 px, the WhatsApp number pill 30 px. | **Fixed** - 36 px or more. |
| 6b.8 | The stage was 3 to 11 px taller than the screen after sending, and the QR card needed scrolling at 1024 wide. | **Fixed** - the stage measures its own room and always fits; the QR shrinks on narrow projectors. |
| 6b.9 | Small avatars (in the Ledger chips) had the job badge covering the letter. | **Fixed** |

Result after the fixes: 161 app screens, 5 landing sizes and 5 stage sizes, 0 findings.

## 6c. The judge pass (10 December)

A LinkedIn comment from a founder put it well: most voice products are excellent at transcription and weak at deciding what to do with the sentence afterwards. So this pass asked two things: does Unisay visibly *decide*, and what does a judge break when they speak to it live? About 50 judge-style sentences and questions went through the app, in two rounds. The test file grew from 118 to 168 cases, written before the fixes.

| # | The roast | Status |
|---|---|---|
| 6c.1 | **"It's just speech-to-text plus translation."** The deciding was invisible. | **Fixed.** Every review now shows a receipt: 1 sentence, 4 people, 4 languages, ₹204 off the bills. The stage line shows the money too. |
| 6c.2 | **"We're away Friday to Sunday" named four helpers; the fifth was silently forgotten.** | **Fixed.** "Unisay noticed: Lakshmi wasn't mentioned" with **Add paid leave** / **No** (milk and paper get "no milk" / "no paper"). Only when "we" are away, with a date; "keep the milk away from the sun" does not count. Works for the offline parser and for Claude. |
| 6c.3 | **"How much do I owe Sunita this month?" was sent to Sunita as a message.** Any question became a note. | **Fixed.** Questions are answered out loud from your own records: bills, who is on leave, the shopping list, who heard a note. Nothing is sent. "Sunita, what time will you come?" is still a message to Sunita. |
| 6c.4 | "Lakshmi leave tomorrow, but Sunita should come" gave Sunita leave too: the opposite of what was said. | **Fixed** - nothing crosses "but" (and aana, lekin, magar, aadre). |
| 6c.5 | "Stop milk and paper" stopped only the milk; "on Friday for three days" became one day. | **Fixed** |
| 6c.6 | "Cancel the milk for tomorrow, actually no, keep it" still cancelled the milk. | **Fixed** - "keep it", "never mind", "ignore that", "forget that", "scratch that" take back the instruction just before. |
| 6c.7 | "Everyone, Diwali bonus 1000 each" asked "Who is this for?" | **Fixed** - a note for everyone. |
| 6c.8 | "From the 20th we are on vacation till the 27th" read as one day. | **Fixed** for the suggestion (20 to 27). |
| 6c.9 | **"Sunita's leave is cancelled, she will come tomorrow" gave Sunita leave**: the opposite again. | **Fixed** - "leave is cancelled" followed by a comma is read as no leave. |
| 6c.10 | "Sunita and Lakshmi, we are away next week so take leave" gave a jumble: "no need to come next week" plus "paid leave tomorrow". | **Fixed** - paid leave for the days away. |
| 6c.11 | "Paper stop from next month" stopped the paper only tomorrow. | **Fixed** - "next month" is every day of next month. |
| 6c.12 | "We are back on Monday, resume milk and paper" gave nothing at all: an empty instruction was copied between "milk" and "paper". | **Fixed** - both hear the clause as a note, and nothing empty is ever shared. |
| 6c.13 | Questions it could not answer yet: "Who heard my last message?", "What did I tell Ramesh?", "How many days of leave did Sunita take?", "How much advance did I give Lakshmi?", "Lakshmi ku evlo kudukanum?" (Tamil mix: how much do I give Lakshmi?), "Is anyone on leave this week?" | **Fixed** - all answered from the records. |
| 6c.14 | "Sunita is sick so Lakshmi will cook tomorrow" gives two clumsy notes offline. | **Open.** Claude handles it; offline, edit the cards before sending. |
| 6c.15 | "Cancel Sunita's leave tomorrow" sends a note, but the leave stays in the ledger. | **Open.** Remove the day in the Ledger. "Undo by voice" is a good next step. |
| 6c.16 | "Increase Sunita's salary to 7000" is sent as a note, the pay rule does not change. | **Open.** Change pay in People. A judge may ask: "pay changes by voice" is a good next step. |
| 6c.17 | Tamil dates like "20 la irundhu 27 varai" (from the 20th to the 27th) are not read offline. | **Open.** Claude handles it. |

## 6d. All 33 negatives (10 December, round 3)

The owner asked for every weakness still visible, then "fix all 33". Each one below is either fixed, made safer, or cannot be fixed in code (and is said honestly).

| # | Weakness | Status |
|---|---|---|
| 1 | Real Claude and ElevenLabs never tested with the owner's keys | **Made safer.** If Claude Opus takes over 6 s (or times out), the rest of the session uses Sonnet 5.5 by itself, and the review line says so. The stage shows "AI: Claude Opus / Sonnet" at the top. **Still: test once with the real keys.** |
| 2 | Hall noise confuses the laptop mic | **Cannot fix in code.** Tap Send; + -> Examples -> Tanglish is the backup. |
| 3 | No ElevenLabs key on the laptop = Bengali / Odia in a Hindi voice | **Made safer.** The stage header warns "Voices: this laptop" in orange until the key is pasted. |
| 4 | Venue Wi-Fi | **Made safer.** The stage header shows Online / Offline; offline still understands everyday sentences. |
| 5 | Lakshmi (the one Unisay notices) had no phone on the stage | **Fixed.** The stage shows 4 helpers: Sunita, Lakshmi, Raju, Ramesh. Checked at 5 projector sizes. |
| 6 | The QR downloaded an APK (iPhone: nothing; Android: warnings) | **Fixed.** The QR opens the web app, which works on any phone; the APK is linked from the site. |
| 7 | Saying "yes" after the read-back skipped the suggestion | **Fixed.** The read-back says what Unisay noticed before "Say yes to send". |
| 8 | Instructions swallowed as questions ("What a day, no milk tomorrow"; "Are you coming tomorrow, Sunita?") | **Fixed.** A sentence with an instruction, or one that talks to a helper ("you"), is never treated as a question. |
| 9 | "Guests are coming tomorrow, 10 people" gave nothing | **Fixed.** Unisay noticed: "Sunita wasn't told", one tap sends "Guests are coming tomorrow, 10 people. Please cook a little more" in her language. |
| 10 | "Unisay noticed" only knew "we're away" | **Fixed.** It also notices guests, a new salary or price, and leave being cancelled. |
| 11 | "Every Sunday no paper" stopped only one Sunday | **Fixed.** The next four Sundays. (Unisay keeps days, not rules.) |
| 12 | Salary changes and "cancel leave" did nothing to the ledger | **Fixed.** "Increase Sunita's salary to 7000" offers **Change salary to ₹7,000**; "Milk rate is 32" offers the new price from tomorrow; "Cancel Sunita's leave tomorrow" offers **Remove it** and her card says, in Bengali, that the leave is cancelled. |
| 13 | Names in Tamil / Hindi / Kannada script and Tamil / Hindi date ranges not understood offline | **Fixed.** "சுனிதா", "सुनीता", "ರಮೇಶ" match by sound; "20 la irundhu 27 varai" and "20 se 27 tak" are read. |
| 14 | "Sunita is sick so Lakshmi will cook" gave clumsy notes | **Fixed.** Sunita gets paid leave; Lakshmi's card says she will cook. Nothing crosses "so". |
| 15 | The Odia card kept "school uniform" in English letters | **Fixed** for common clothes words (school, uniform, shirt, saree, pant, kurta, bedsheet, dress, office) in all 6 scripts. Names stay in English letters. |
| 16 | A helper needs a smartphone and WhatsApp | **Cannot fix in code** before the finale. Say it: a phone-call version is the next step. |
| 17 | One tap per helper, not automatic | **Cannot fix without** the WhatsApp Business API. Said as the next step. |
| 18 | Replies only arrived in WhatsApp | **Fixed.** Person sheet -> "Got a reply on WhatsApp?": paste or type it, and it arrives in the chat, translated, with one-tap actions. |
| 19 | Consent: the helper was never asked | **Fixed.** Person sheet -> "Introduce Unisay": one note in their language saying what Unisay is, how to reply by voice, and that saying no is fine. (Wording written by AI: read it with a native speaker.) |
| 20 | Kannada wording unchecked | **Owner:** ask one Kannada speaker. |
| 21 | Keys can be pulled out of the APK | **Cannot fix without a server.** Keys with spending limits, revoked after the finale. |
| 22 | One phone, no backup | **Fixed (backup).** Settings -> "Copy a backup" (one line of text, no account) and "Restore from a backup". Family sharing is still a next step. |
| 23 | Without keys, free text went to an online translator | **Fixed.** Settings -> Privacy -> "Keep everything on this phone": no AI, no online translation, no online voices. |
| 24 | Fake UPI ids in the sample household | **Fixed.** No made-up ids; the Pay QR shows only for a real UPI id. |
| 25 | No real users yet | **Owner:** three quotes this week. |
| 26 | "4.75 million" had no source; "up to 50 million" had none either | **Fixed.** NSSO 2004-05 (61st round), workers in private households, given by the Government in Parliament; an ILO study of the same survey counts 4.2 million. "Up to 50 million" was removed everywhere; we now say "unofficial estimates run to tens of millions" (sources quote 20 to 90 million). |
| 27 | Employer screens only in English | **Fixed for the main screens.** Settings -> App language: English / Tamil / Hindi for the tab bar, Easy mode's big button, the greeting, Talk, Review, Send and Done. The rest stays English. (Tamil and Hindi words written by AI: check them.) |
| 28 | No iPhone app | **Made better.** The web app can be added to the home screen on iPhone and Android (app icon, opens full screen). No App Store app. |
| 29 | No repeating schedules, no view for a maid in 5 homes | **Partly.** "every Sunday" works (next 4); the multi-home view is a next step. |
| 30 | No proof people will pay | **Owner / pitch:** next step after the pilot. |
| 31 | Deck out of date | **Fixed.** Opening line on slide 1, a new slide "It thinks past the sentence", sourced numbers, consent on the risk slide. |
| 32 | YouTube video shows the old app | **The submitted video stays.** A new 32-second "what's new" clip (no sound) is on the landing page. |
| 33 | Landing pictures from November | **Fixed.** New screenshots (WhatsApp, Unisay noticed, receipt), three new feature cards, two new FAQ answers. README pictures re-made. |

## 6e. Evening of 10 December: new features, tested, then roasted again

The owner asked for custom jobs, an AI chat, one feature that makes Unisay two-sided, smoother tab
switching, centred pictures, and "think how the app can fail and fix all".

**Added**

| What | Where | Tested how |
|---|---|---|
| Custom jobs with an emoji (form and voice: "Mani is my gardener") | Add person - Job - Custom job | 17 parser tests; form checked at 320 px and 390 px |
| Ask tab: chat with Unisay (streams the answer, knows the home, plans an event into notes + shopping, remembers facts, web sources) | 4th tab | `scripts/qa/chat.cjs`, 26 checks against a **fake** Claude |
| Pay slip the helper keeps, in their language, with "It is correct" / "Something is wrong" | Ledger - Pay slip | 13 tests (link survives, edited links are cleaned, days add up to the month), screenshots |
| "Remember that ..." | say it on Home or in Ask; list in Settings | 21 tests |
| Smoother tabs: no two pages moving at once, the pill moves with CSS, Home no longer re-plays every note when you come back, the drawings no longer repaint through a filter 60 times a second, lighter glass on Android | whole app | Layout audit; **real-phone smoothness can only be felt on the phone** |
| Pictures centred on the empty People and Ledger screens | - | Screenshots |
| "Today at home": ask "What is happening at home today?" and hear who is off today and tomorrow, who replied, notes not yet on WhatsApp, what to buy, month-end bills | Home (say it) or Ask tab (first starter) | 8 tests; worked out on the phone, no key needed |
| The 12 research numbers quoted in `docs/WHY-VOICE-APPS-FAIL.md` | - | Each source page opened and read with Firecrawl. Two wordings corrected (mixed-language error rate is about 32%, not 31%; the "SMS for every entry" claim is OkCredit's). The GSMA 39% is second-hand (a news report of the study). |

**Bugs my own testing found in this work (all fixed before pushing)**

1. The new tab animation left a transform on the page, which un-pinned the typing bar: it scrolled away with the page.
2. The chat page reused a style name (`u-ask`) and turned pink with red text.
3. The custom-job form was wider than a 320 px phone (the sheet scrolled sideways).
4. After Claude refused a question, the next question carried the refused one inside it and could be refused too.
5. With no key, "What is a fair salary for a cook?" was answered with Sunita's bill.
6. A pay slip sent mid-month looked final. It now says "Whole month, if nothing changes".

**Bugs a second, independent code review found (all fixed, each with a test; tests went 224 -> 242, then 250 with "Today at home")**

1. **Pay slip counted paid leave twice.** Sunita's slip said "Days worked 31" and "Paid leave 1" in a 31-day month. Now days worked + paid leave + unpaid leave add up to the month, and the spoken line says the same number.
2. **A custom job stole other people's notes.** With a gardener or a water-can man at home, "Lakshmi, do not water the plants tomorrow" also told the water-can man not to come and took money off his bill. Now only person words ("gardener", "water can", "dog walker") call a custom job, never thing words ("water", "plants", "dog", "garden"). A one-letter job name, or a job typed as "Cook", no longer matches ordinary words.
3. **Chat gave this home's bill as the answer to a question about the world** when Claude was down ("What is a fair salary for a cook in Bengaluru?" -> "Sunita's bill is ..."). Fixed for every path, and that wrong line is no longer handed to Claude either.
4. **"Don't forget that Lakshmi has leave on Friday" was stored as a fact and never sent.** Now, if a "remember that ..." sentence names a helper and changes the books or is about a particular day, it goes to the review sheet as a note.
5. **Work the chat had already done was hidden when the answer then failed** (shopping added, fact kept, notes prepared, but the bubble said only "could not reach Claude"). The cards are now shown with "The answer stopped half way. This much was done:".
6. **"New chat" while an answer was on its way** left one orphan bubble "Stopped." Now the chat stays empty. The same on a stage reset.
7. **One busy moment (429 / 529) switched off fast mode, the fallback model and web search for the whole session.** Now a busy moment is tried again once after a second, and only a setting the API really refuses (400 / 403) stays off.
8. **An answer whose connection dropped half way was shown as a finished answer.** Now it says "The answer was cut off."
9. Smaller: a malformed tool call showed raw program text (now Claude is told and can retry); Stop did nothing with a Gemini / OpenAI key; a question left unanswered was glued to the next one; an edited pay slip link could show "Invalid Date" or a number that overflowed the card.

**What I still think is weak (honest list)**

| # | Weakness | Status |
|---|---|---|
| 1 | The chat's real path (Claude streaming, web search, fast mode, the fallback model) ran only against a fake server. | **Owner:** ask three questions with the real key (section 7, point 6). If a setting is refused, the app steps down by itself to a plainer request. |
| 2 | Chat answers about the world can be wrong, like any AI answer. | For money and dates of this home, the app works the answer out itself and hands Claude the exact numbers. Web answers show their sources. |
| 3 | Chat costs more than a spoken instruction (longer answers, web search). | A few cents per question at most (estimate, not measured). Sonnet 5.5 in Settings is cheaper. |
| 4 | The pay slip wording in six languages was written by AI. | **Owner:** read the Tamil; ask a speaker for the others. Numbers and the play button carry most of the meaning. |
| 5 | "Helpers bring Unisay to their other homes" is a hope, not a result. | Say it as the plan. No pilot yet. |
| 6 | A bank does not accept the pay slip as income proof. | Never claim it. "A record both sides agree on is the first step." |
| 7 | Four tabs on a 320 px phone in Tamil are tight. | Fits (checked); words are 10.5 px there. |
| 8 | The chat is kept on the phone (last 60 messages) and goes to Claude when a key is connected. | "Keep everything on this phone" in Settings turns it off. |
| 9 | Speech recognition is still the phone's. In a loud hall the Ask tab's mic can mishear. | Type the question, or use the starter buttons. |
| 11 | With web search, the API notes say to send back a "container" id on later requests of the same answer. The chat does not. | Not provable without the real key. The notes say the search then simply starts fresh, so an answer should still come. If a web question fails with the real key, read out the error. |
| 12 | A fact that names a helper and a day ("Remember that Lakshmi's daughter has an exam on Friday") now opens the review sheet as a note instead of being remembered. | Chosen on purpose: a lost leave is worse than an extra review sheet. Press Cancel, then say it without the day. |
| 10 | More features = more to go wrong on stage. | The stage script is unchanged. Show Ask and the pay slip only if time allows (demo kit, "If there is time"). |

## 6f. Night of 10 December: the two weak points on the helper's side, fixed in code

A fresh look from a judge's chair found two real holes (the other three were answers, not code: the pay slip is not
new, "we manage in broken Hindi", "why not a WhatsApp bot"). Both holes were on the helper's side.

| Hole | What was built | Tested how |
|---|---|---|
| **Her phone may have no Odia or Bengali voice**, so the link page read badly or stayed silent. | If the phone has no voice for the note's language but has a Hindi voice, the same words are written in Devanagari (the Indian scripts share one layout) and the Hindi voice reads them. Her words, a Hindi accent. In the Android app too. If the phone has no voice at all, a button on the link page asks the sender for a voice message. | 9 tests (5 languages, 150 ready-made notes carry over whole); `scripts/qa/voice-reply.cjs` with a fake phone. **Not heard by ear on a real phone.** |
| **A helper who cannot read answers with a voice note, and Unisay could not understand it.** | (a) On the link page the mic button now listens in her language, shows her words, lets her hear them back, and sends them to the employer on WhatsApp as text. (b) The employer can give Unisay her WhatsApp voice note: People - the person - "Add voice note", or on Android hold the message in WhatsApp - Share - Unisay - tap her name. ElevenLabs speech-to-text turns it into words, then it is translated like any reply, with the one-tap actions. Her own voice stays on the reply. A typed reply can be shared in the same way. | `scripts/qa/voice-reply.cjs`, 27 checks against a **fake** ElevenLabs and a fake speech recogniser. The Android share code compiles in CI but **was never run on a phone**. |

**Bugs an independent review of this work found (all fixed before going live)**

1. A reply shared while Unisay was closed could come back a second time after Android closed the app in the background.
2. The Bengali letter য় (in very common words) reached the Hindi voice as a letter Hindi does not have. It is now plain "ya".
3. On a browser whose speech recogniser never starts, the link page stayed on "Listening" with no way to send a voice note. After 10 seconds the button is the WhatsApp voice note link again. Two fast taps no longer start two recognisers.
4. A second reply shared while the first was still being read was thrown away. Shares now wait in a line.
5. Voice clips on replies were never trimmed. Now: short clips only, the newest 6, and only kinds every phone can play (otherwise the play button reads her words).
6. A file ElevenLabs cannot read said "check billing". It now says to send a normal voice note.
7. Another app could ask Unisay to read one of Unisay's own files as a "voice note". Only files another app hands over are read now.

The review also compiled the Android code against hand-written stand-ins for the Android classes: no errors. The real build is the GitHub Action.

**Still weak here (honest)**

| # | Weakness | Status |
|---|---|---|
| 1 | The Hindi voice reading Odia or Tamil words will sound like a Hindi speaker reading them. Tamil will be the roughest (one Tamil letter stands for several sounds). | A fallback only. The attached recording from the Android app is the proper path. |
| 2 | Reading a voice note needs the voice key and the internet, and sends her voice to ElevenLabs. | "Keep everything on this phone" blocks it and says so. With no key the sheet says what is needed. |
| 3 | The ElevenLabs speech-to-text request was written from their documentation, not run with a real key. If the newest model or her language is refused, the app tries plainer requests by itself. | **Owner:** section 7, point 9. |
| 4 | Speech recognition on the helper's phone is her phone's own. Some phones cannot hear Odia. | Then the mic button goes back to opening WhatsApp for a voice note, as before. |
| 6 | Selecting two WhatsApp messages and sharing them together does not offer Unisay. | Share one message at a time. |
| 7 | The Hindi voice says ja-sounds of Bengali and Odia as "ya", and numbers as Hindi number words. | Part of the same fallback: understandable, not native. |
| 5 | Unisay now shows up in every app's Share list for text and audio. | Expected for a share target; anything shared still needs a tap on a person before it is used. |

## 6g. 11 December: fourteen things past "one note", built, tested, reviewed

The owner asked what else would make Unisay different and easy to use every day, then said: build all of it.
The stage script did not change. Everything here is extra, for the questions after the demo and for daily use.

| # | What | Where to tap | Tested how |
|---|---|---|---|
| 1 | **Her door: she speaks first.** A link she keeps. One mic and six picture buttons (I will be late, I am not well, I cannot come tomorrow, gas is finishing, I need an advance, call me). Each is read aloud in her language, then goes to you on WhatsApp in her words with the English beside it. | People - the person - "Send Sunita's link" (her name is on the button) | Browser check at two phone sizes. **Not opened on a real second phone.** |
| 2 | **Thank you.** One tap, or say "Thank Sunita for the lunch". A ready-made note in her language. | People - the person - "Say thank you" | Unit tests + browser check. Wording is AI-written. |
| 3 | **Sent, heard, understood.** When her reply comes in, Unisay reads it against your note: an okay is "Understood"; a reply about a different day, or a no, is "Check this". | Shown under the reply on Home and in the person sheet | Unit tests for the rules in 7 languages. The Claude check for unclear replies was **never run with a real key**. |
| 4 | **Festival sense.** "Today at home" says which festival is coming for which helper (Pongal for a Tamil speaker, Durga Puja for a Bengali speaker) and tells you to ask about leave. | Ask - "What is happening at home today?", or the person sheet | Unit tests. Dates read from timeanddate.com on 11 Dec. It guesses home from her language. |
| 5 | **One word a day** in her language, with how to say it. | The person sheet | Unit tests. Words are AI-written. |
| 6 | **The shopping list to the shop.** Save the shop's WhatsApp number once; one tap sends the list. | Shopping list - "Send to the shop" | Browser check. |
| 7 | **Today at home at 7 am** as a phone notification. | Settings - "Today at home, every morning at 7" | The text: unit tests. The notification: **Android only, never run on a phone.** |
| 8 | **Her passbook.** The slip page remembers every slip she opens, from every home that uses Unisay, and adds them up for the month in her language. | She opens two slips on her phone | Browser check with two slips. Kept in her browser only. |
| 9 | **Talk together.** You and she stand at one phone; each side speaks, the other side hears it in their language; at the end, what you agreed becomes the usual notes to review. | People - the person - "Talk together" | Browser check with typed lines and no key. **Two microphones in turn were not tried on a phone.** |
| 10 | **Photo to notes.** Photograph a school circular or a bill in the Ask tab; Claude says what it means for the home and prepares the notes. | Ask - camera button (needs the Claude key) | Browser check against a **fake** Claude. |
| 11 | **House guide.** Everything you asked Unisay to remember, minus other people's matters and codes, as one message for a new helper in her language. | People - the person - "House guide" | Unit tests + browser check. |
| 12 | **Month end for everyone.** One list, one WhatsApp tap per person for the pay slip. | Ledger - "Month end, everyone" | Browser check. |
| 13 | **Timed reminders.** "Remind Sunita at 5 pm to switch on the motor": the note is made now and your phone rings at 5 to send it. "Remind me at 6 to pay the milkman" rings only for you. | Say it | Unit tests for the time and the sentence. The ring: **Android only, never run on a phone.** |
| 14 | **Language from her voice.** When adding a person, she says a few words and Unisay picks the language. | Add a person - "Not sure? Let them say a few words" (needs the voice key) | Browser check against a **fake** ElevenLabs. |

**Bugs my own testing found (fixed)**

1. The Talk together panel used a style name the Ask tab's mic button already owned, so the panel collapsed into a small circle. The automatic "not wider than the screen" check passed while it was broken; looking at the screenshot caught it. Renamed, and a width check added.
2. A pattern for "does this fact name another helper" was written with doubled backslashes and matched nothing. Fixed, with a test.
3. The plain (no key) summary of Talk together made a second sentence with no name, which the app then asked "Who is this for?" about. Each sentence now starts with her name, and questions are left out.

**Bugs an independent review of this work found (all fixed before going live, each with a test)**

The review ran the old and new code side by side. It found nothing that breaks the stage demo. It found these:

1. **Reminders ate days and times that belonged to the note.** "Remind Sunita at 5 pm that she has leave tomorrow and day after" lost "tomorrow" and rang a day late. "Remind Sunita to come at 7 tomorrow" became a note that only said "come". Now the time must come right after "Remind (name)"; anything else in the sentence stays in the note. "At 12" is noon. A reminder for "Friday" or "the 15th" is left as a normal note (Unisay only rings today or tomorrow).
2. **"Remember that the reminder for the gate code is at 9"** was saved as a broken fact, and "Sunita, 500 advance. Remind me at 8 pm to pay Ramesh" lost the advance. A reminder is now only a sentence that starts with "Remind".
3. **A festival word took over other questions.** "How much do I owe everyone before Christmas?" answered with a list of festivals. Festival questions are now answered last, and "When is Diwali?" names Diwali.
4. **"No milk on Christmas" meant "no milk tomorrow".** A festival said with "on" (or "Diwali day") is now its date from the calendar. "Pongal" alone is not a date, because it is also a breakfast.
5. **"Understood" was wrong in both directions.** "Okay, no milk tomorrow" (repeating the note back) was flagged as a refusal. A Hindi sentence about vegetables was marked "Understood" because it contains the letters for "ji". Tamil and Kannada "not right" contain the word for "okay". The Bengali "no" was never matched. All fixed; short sounds like "k" and "ji" count only when they are nearly the whole reply.
6. **A reply after a bill was pinned on an older note.** Now a reply after a bill marks nothing. An "ok" followed later by "sorry, I cannot" now changes the mark to "Check this".
7. **Her passbook added another person's pay.** A husband's slip opened on the same phone was added to hers. Two homes with no name became one. Opening an old link put the old number back. The passbook is now per person and per home, the newest slip wins, and it is not printed with a home's slip.
8. **Talk together did nothing under `npm run dev`** (it worked in the real build). Fixed.
9. **The house guide let private things through**: where the spare key is, the wifi, the alarm number, the driver's pay, and names written in Tamil script. The filter now drops keys, wifi, alarm, pay, any long number, and other helpers' names and jobs in any script.
10. **On her door page, a picture tapped while the mic was on was replaced by the heard words.** The pictures are locked while it listens.
11. **A photo with the words "what is this bill?"** could be answered from the home's ledger. With a photo, the ledger answer is skipped.
12. **"Say thanks to everyone"** sent five broken notes; now it is the thank-you note for each person. "Tell Sunita to thank Lakshmi" no longer thanks Sunita.
13. **In Talk together, a translation voice that was still loading could play into the other person's open mic.** A voice that is stopped while loading now stays silent, everywhere in the app.
14. Small: a browser recording was sent to ElevenLabs with the wrong file ending; two reminders could share an id and replace each other; the 7 am brief could raise Android's permission question by itself.


**Still weak here (honest)**

| # | Weakness | Status |
|---|---|---|
| 1 | Nothing in this section was run on a real phone or with a real key. | **Owner:** section 7, points 11 to 16. |
| 2 | A timed reminder rings your phone; it does not send the note by itself. | True until there is a server (WhatsApp cannot hold a message). Say it plainly. |
| 3 | "Understood" is Unisay's reading of her reply, not proof she understood. | It is worded as a reading, and "Check this" always shows why. |
| 4 | Her passbook lives in her phone's browser. Clearing the browser clears it. | The slips in WhatsApp stay; the passbook is a convenience. |
| 5 | Festival sense guesses where home is from the language she hears. A Hindi speaker from Bihar and one from Rajasthan get the same list. | It only says "ask her"; it never books leave. |
| 6 | The door sentences, the thank-you note, the passbook labels and the daily words are AI-written in six languages. | The owner reads the Tamil; a speaker for the rest. |
| 7 | Talk together needs the internet to translate, and on one phone the two sides must speak in turn. | With no internet it keeps the words as said. |
| 8 | Android may delay or drop a timed notification on phones with strict battery saving. | The note is already prepared in the app; the ring is a nudge. |
| 9 | These fourteen are not in the stage script. Showing them live adds risk. | Mention two in answers (her door, understood); show them only if asked. |
| 10 | Reminders are read only in the English form "Remind (name) at (time) to ...", for today or tomorrow. Said any other way, it is sent as a normal note now. | The safe side: nothing is lost, she is told at once. |
| 11 | Undo after sending does not cancel the ring. | The ring only says "time to send"; ignore it. |
| 12 | A festival name is a date only with "on" ("on Christmas") or "day". "Sunita, Pongal ku leave" still needs the date said. | The review sheet shows the day before anything is sent. |
| 13 | Two voices in Talk together use two listeners; two taps at the very same moment could start both. | Not seen in testing; tap one side at a time. |

## 6h. 11 December, later: "can we fix what is still not solved?"

Four things were still not solved after the voice-app analysis. An honest answer for each:

| Not solved | Can code fix it now? | What was done |
|---|---|---|
| **The hearing is the phone's own, and it makes mistakes in noise.** | Partly. | **Stronger listening** (Settings, off by default, needs both keys): Unisay records what you say and ElevenLabs turns it into words, instead of the phone's recogniser. Words appear after you stop, not while you speak. If it fails once, the phone listens by itself again until the app is reopened. On a browser with no speech recognition at all, the same recorder is used with no switch (before, that browser could only type). |
| **No pilot.** | No, only real homes can. | **"How many notes have I sent?"** (or "My use so far") gives your own home's true numbers: notes, people, languages, how many were played, how many went out on WhatsApp, replies, understood. Use Unisay at home for the two days left and say those numbers on stage. |
| **The helper needs a smartphone with WhatsApp.** | No. | A phone call that plays the note needs a calling service (Exotel or Twilio), a server and telecom approval in India. An Android app cannot play sound into a phone call. It stays the next step. |
| **One tap per helper to send.** | No. | Sending by itself needs the WhatsApp Business API, a server and Meta's approval of each message type. It stays the next step. |

**Found by the owner on the phone:** in Settings, the "Notifications" row showed two switches side by side with one label. The 7 am summary switch had been put in the same row as "When a helper replies". **Fixed:** "Today at home - a summary every morning at 7" is its own row now, and a browser check fails if any Settings row holds two switches.

Also fixed while doing this: the Android app did not ask for one audio permission that recording inside the app needs. Without it, "language from her voice" would most likely have failed on the phone. It is added now (it shows no question to the user).

**Tested how:** 7 unit tests (the end-of-speech rule in a quiet room, a noisy room, silence, a pause between sentences; the use numbers) and 11 browser checks with a fake microphone and a fake ElevenLabs (the card appears, nothing is sent before the tap, a failure says so, off by default sends nothing to ElevenLabs).

**Still weak here (honest)**

| # | Weakness | Status |
|---|---|---|
| 1 | Stronger listening was **never run with a real key or in a real noisy room**. It may be better, the same, or worse than the phone. | **Owner:** section 7, point 17. Keep it off on stage unless you heard it be clearly better. |
| 2 | ElevenLabs may write Tamil or Hindi words in their own script. Claude reads that well; the offline reader reads it less well. | That is why the switch needs the AI key too. |
| 3 | No live words while speaking in this mode, and a wait of a second or two after you stop. | The price of the stronger reader. The switch says so. |
| 4 | Your voice leaves the phone in this mode. | It is off by default, the switch says it, and "Keep everything on this phone" hides it. |
| 5 | The use numbers are one home's numbers, yours. That is a trial, not a pilot. | Say "my own home, three days", never "our users". |

## 6i. 11 December, evening: "check the whole app for other bugs like this"

After the two switches in one Settings row, the owner asked for the whole app to be checked for mistakes of the same kind: things a person sees at once, that no earlier test looked for.

**How it was checked.** A new script, `scripts/qa/eyes.cjs`, walks every screen and every sheet of the app in a browser, in five set-ups (English at 390 wide, with fake keys, Tamil at 320 wide, Hindi + Easy mode + dark at 360 wide, the first run with the welcome tour), plus the stage and the landing page. At every stop it scrolls and takes pictures, and it runs rules on the page: one switch per row, the switch is named like its row, no button without a name, no "undefined" or "NaN" or "1 notes", no empty box, no button lying on another, no cut text, no grey hint cut in its box, nothing sticking out of its card, no cut choice in a list box, no words that are hard to see on their box, no squeezed icon. Then every picture was looked at by eye.

**Found and fixed**

| # | What you saw | What it is now |
|---|---|---|
| 1 | Home, the grey hint in the message box was cut on most phones: "Who helps at" instead of "Who helps at home?", "Tell your home" with the dots missing. In Tamil it was cut at every phone width. | The hint is measured and set a little smaller until all of it fits. On a narrow phone the two small buttons give room to the words; on a very narrow phone (under 350 wide) the small mic in the box is hidden (the big Talk button is right beside it). |
| 2 | The person sheet said "Her link lets Raju tell you something first" and "hold her message in WhatsApp" for men too. | "The link lets Raju ...", "hold the message ...". |
| 3 | Home, "Summarise insights": after a note changed the money, the three tiles showed the new totals but the written summary under them still showed the old ones. | The summary is cleared when the numbers change; tap again for a fresh one. |
| 4 | Ledger and the helper's phone: the bill read aloud said "31 days worked" while the pay slip for the same month said "28 days worked, 3 days paid leave". The money was the same; the days disagreed. | One count for both (`daysWorked` in `ledger.ts`): days at work, with paid leave as its own line. A test checks it for every helper. |
| 5 | Helper's phone: the small label "say your reply" sat on top of a note scrolling under it. | The bottom bar has a solid background and a little more room. |
| 6 | The side menu: the icon of the "Ask" row was squeezed smaller than the others. | Same size as the others. |
| 7 | The same cut grey hint in three more boxes: "Type inst" in the talk panel, "Or type what you want to s" in Talk together, "Paste any supported" in Settings. | All three are measured the same way (`src/app/ui/fitHint.ts`). The Settings box now says "Paste a key". |
| 8 | Ask tab: when Claude could not be reached, the error was signed "Answered on this phone". | It says "Not answered". |
| 9 | Ledger on a narrow phone (320 wide): the calendar's Saturday column fell off the card for helpers counted by the day (milk, paper, ironing). | All seven days stay inside the card. |
| 10 | Ledger: the date of an entry broke into two lines ("13" above "Dec"). | One line. |
| 11 | Review sheet in Tamil on a narrow phone: the hint "Say "yes", "seri" or "haan"" was squeezed into a column of single words beside the Send button. | When it does not fit beside the button, the hint takes its own line above it. |
| 12 | Home, the three money tiles: when "Already paid" needed two lines, its number sat lower than the other two. | The three numbers stay on one line. |
| 13 | Add people card on a phone: the two list boxes were cut ("House he" for House help, "Kann" for Kannada). | On a phone the two boxes sit one under the other, full width. |
| 14 | Helper's phone in Easy mode: the title was cut to its first word because the bill button took the room. | On a phone the bill button shows only the rupee sign (it still has its name for screen readers). |
| 15 | Dark mode: the highlighted day on a review card ("today", "Sunday") was black letters on dark gold, hard to read. | The letters keep the colour of the text around them. |
| 16 | Easy mode: the button "Save & translate" was cut at the top and bottom. Shopping list: the basket icon beside "Add an item" was squeezed to a dot. | The button grows with its words. The icon is its full size. |

**Looked at and left as it is:** the title on the helper's phone is cut with "..." when the home's name is long (by design); rows in "Helper phones" and People wrap to two or three lines on a narrow phone; "0 went out on WhatsApp. 0 replies came back." in the use answer before anything was sent; the Ask tab and most of Settings stay in English when the app language is Tamil or Hindi (a known limit: only the main buttons follow the app language).

**Still weak here (honest)**

| # | Weakness | Status |
|---|---|---|
| 1 | All of this was seen in a desktop browser set to phone sizes, **not on a real phone**. Fonts and the keyboard can differ. | **Owner:** if something still looks cut or jammed on your phone, send a screenshot like the last one. |
| 2 | The script's rules catch the kinds of mistake listed above. A wrong word that is spelled right, or a wrong number that looks fine, is only caught by a person reading. | Every picture was read once on 11 Dec. |

## 6j. 11 December, night: "hearing as strong as Wispr Flow, can we build our engine?"

**The honest answer.** A speech engine of our own needs years, thousands of hours of recorded speech and a team. Not in two days, and not needed. A dictation app like Wispr Flow is good because of three parts working together, and Unisay has a place for each:

| Part | In a dictation app | In Unisay |
|---|---|---|
| A strong reader of speech | Their speech model | **Stronger listening** (Settings): ElevenLabs reads the recording instead of the phone's own recogniser. |
| Your own words | A personal dictionary you fill in | **New:** the reader is told the names of your people and the jobs made in your home, taken from your records. Nothing to type. |
| A clean-up by a language model | Removes slips, fixes words from the context | Claude reads what was heard together with your people, their jobs and what Unisay remembers, and decides who gets what. A name that is close but not exact is asked about, never guessed. |

**What was added**

| # | What | Where |
|---|---|---|
| 1 | The reader is told this home's own words: every helper's name and every custom job. An unusual name comes back spelled the way the home spells it. | `listenTerms` in `src/lib/ears.ts`, sent as `keyterms` |
| 2 | The newest reader is asked first (`scribe_v3`), then the one before it, then the oldest. A reader or a word list that is refused once is not asked for again until the app is reopened. | `scribe` in `src/lib/brain.ts` |

**Still weak here (honest)**

| # | Weakness | Status |
|---|---|---|
| 1 | **Never run with a real key.** The two additions were written from the ElevenLabs manual (read on 11 Dec) and tested against a fake server only. | **Owner:** section 7, point 17. Say a sentence with an unusual name in it. |
| 2 | The words appear after you stop speaking, not while you speak. (A dictation app works the same way: speak, stop, then the text.) | Live words with the stronger reader need a different, streaming service. Next. |
| 3 | The phone's own recogniser (the default, and what the stage uses) cannot be given a word list. | Its mistakes are caught later: close names are asked about, and Claude reads for meaning. |
| 4 | The word list costs a little more per request at ElevenLabs (their manual says 20%). | Small: a note is a few seconds of sound. |

## 6k. 11 December, late: an independent review before the finale

Ten reviewers read the day's changes, ran the stage demo on a "bad day" (no internet, Claude silent, the voice service silent, taps landing twice) and compared the papers with the app. A second reader then tried to disprove every finding. 46 findings, 41 confirmed, 4 refuted, 1 unclear. The fixes were then reviewed again the same way (results at the end of this section). Tests went 349 -> 358.

**The one that mattered most**

| What a person would have seen | Why | Fix |
|---|---|---|
| On the finale day the stage demo ended with Sunita at **₹5,000**, not the ₹5,500 that was practised, and "Already paid ₹1,300", not ₹800. | The sample household showed a ₹500 advance for Sunita "on the 12th". Entries show only after their day, so it appeared from 13 Dec on, and the demo's own ₹500 advance came on top. Every check ran on the real clock (before the 13th), so none saw it. | The seeded advance is gone (`src/lib/seed.ts`). A test now checks the demo ends at ₹5,500 on 11, 12, 13, 14 and 31 Dec. `layout-stage.cjs` takes `DAY=2026-12-13` and was run that way: ₹5,500 at all five projector sizes. |

**The stage on a bad day** (new check: `node scripts/qa/bad-day.cjs`, 14 checks)

| # | What a person would have seen | Fix |
|---|---|---|
| 1 | Claude silent, Cancel tapped: the app looked ready but ignored + - Examples - Tanglish and typing, and 15 seconds later the cancelled sentence opened its sheet by itself. | Cancel really cancels (`run` counter in `Flow.tsx`). The backup sentence starts at once; the old one opens nothing. |
| 2 | A double tap on a demo reply sent it twice (two "Approve ₹500" buttons, so ₹1,000 of advance) or started the helper's microphone. | A second tap within a second does nothing; the mic ignores a tap that lands right after (`lastPreset` in `HelperPhone.tsx`). |
| 3 | Ask tab with a key and Claude silent: "Thinking..." for 60 seconds for a question the records can answer; Stop gave "Stopped." with no answer. | The records answer after 10 seconds, and at once on Stop (`slow` timer in `assistant.ts`), signed "this phone (Claude did not answer)". |
| 4 | A sentence outside the checked wording waited 25 to 33 seconds when Claude was silent (parse 15 s, then the translation asked Claude again). | After a parse that fell back, the translation goes straight to the free service (`skipAI`). About 15 seconds, plus up to 7 for the translation. |
| 5 | The voice service silent: every tap on Play was 7 seconds of nothing, on every phone. | One timeout is remembered for a minute across the browser (`unisay:voiceDown`); the device voice answers at once. One good answer clears it. |
| 6 | Claude answered with nothing in it: "Nothing to send yet", and the people named in the sentence listed as "not mentioned". | The phone's own reader gets a try first; the line then says "Understood on this phone". |
| 7 | After Opus timed out the sheet said "Claude Sonnet (switched for speed) didn't answer". | The name is read before the call. |
| 8 | No internet in Chrome, or no microphone: "Sorry, I couldn't hear that. Come a little closer", read aloud. | It says what happened: "Listening needs the internet in this browser. Type it here instead." / "No microphone was found." |
| 9 | Browser storage full: "Sent to ..." was shown but nothing was saved, with no word about it. | A toast says the change is not saved (`unisay:not-saved`), and the console says it too. |

**Numbers and words**

| # | What a person would have seen | Fix |
|---|---|---|
| 10 | The bill read to the helper said "31 packets" for milk priced by the litre, and "4 clothes" for car washes. | `billSentence` picks the word by the unit: packets, papers and clothes are translated; any other unit is said as typed, the same as the slip row. |
| 11 | Bill, a mistaken advance, bill, advance removed, bill: "already has this bill", while the newest bill in her thread still showed the advance. | Only her newest bill counts (`sendBill`). |
| 12 | Stronger listening: a busy answer (not a refusal) from the newest reader ended the read, though the reader before it would have worked. | Whatever `scribe_v3` answers, `scribe_v2` gets one try. No new try starts once the whole wait is used up. |
| 13 | Talk together and the small mic in the Home box showed "I could not hear that" (or nothing) when the stronger listener had failed. | They say so, like the Talk panel does. |

**Screens**

| # | What a person would have seen | Fix |
|---|---|---|
| 14 | A summary written by the AI while a reply changed the records was shown next to tiles with other numbers. | The records are compared after the AI answers; if they moved, this phone's summary of the new records is shown. |
| 15 | The summary stayed when only the shopping list changed ("1 thing" next to "2 to buy"). | Any change in what the summary is written from clears it. |
| 16 | 320 px phone in Easy mode: "₹12,763" stuck out of its tile. | Narrower padding and the normal number size under 350 px. |
| 17 | Ask tab: "Stopped." was signed "Answered by Claude". | A failed item says "Not answered". |
| 18 | Ask tab with a photo picked: the grey hint was cut at 360 px. | Shorter hint. |
| 19 | Review sheet with a two-row bottom bar: the hint sat in the see-through part and cards showed through it. | The fade is a fixed 16 px there. |
| 20 | Lakshmi's phone on the stage: the Tamil title was cut to its first word. | The title may take two lines. |

**Papers** (guide, kit, deck, README, website)

| # | What was wrong | Now |
|---|---|---|
| 21 | "Everyday sentences run on the phone; AI only when needed." With a key, every instruction goes to Claude. | "With the AI on, Claude reads every instruction; the phone's reader is the backup (15 seconds, or no internet). With no key the phone reads everyday sentences alone." |
| 22 | Kit and website: "a record she can show for a loan or rent". | "A monthly record both sides agree on." |
| 23 | Privacy answers: "only the sentence goes to Claude". The request also carries the helpers' names, jobs and languages, remembered facts, and in the Ask chat the month's records. | The answer says so, and names the one switch that turns it off. |
| 24 | Guide: the consent introduction "is not there yet"; "there is no backup". Both exist. | Corrected. |
| 25 | "APK: QR on the stage", three helper phones, "with UPI to pay" (the sample people have no UPI id), "eight phone checks", "marked Unsure". | Corrected. The pictures in the kit and guide still show the older stage with three phones. |
| 26 | README badge said 186 tests, host spelled "Scalar"; deck listed Kannada as a future language and called all trackers "tap-to-mark apps for the employer only"; website clip "40 seconds". | Corrected. |

**Found and left as they are** (off the stage script; changing them two days before the demo is the bigger risk)

| # | What | Why left |
|---|---|---|
| 1 | "Advance to adjust next month" is shown, but next month's bill does not take it off. | Needs carry-over between months; nobody can see January before January. Said in the limits. |
| 2 | An extra said for a paused day shows "+N" on the calendar and the slip but is not billed. | Either fix changes a bill number; the total shown is consistent. After the finale: the later word wins. |
| 3 | "Pauses saved ₹X" uses today's price for a pause from before a price change. | A few rupees in one summary line, only after a price change. |
| 4 | The sample note "1 extra packet tomorrow" for Ramesh has no ledger entry. | Adding it moves the numbers that were practised (₹12,763 and others). |
| 5 | Passbook: two different slips made the same day replace each other in the order they are opened. | Needs the time in the link. The slips on WhatsApp are the record. |
| 6 | Six-digit totals (a home paying over one lakh a month) stick out of the tiles at 360 px. | Rare; the stage and a normal home are fine. |
| 7 | While the stronger listener reads, the chip still says "Listening - microphone on". | Wording only, on a switch that is off by default. |
| 8 | Pilot city: the deck says Chennai, the kit says Bengaluru. | **Answered** later on 11 Dec: the owner builds for all of India, so no city is named anywhere (see 6l). |

**The fixes, reviewed again.** Four more reviewers read the fixes above and ran them; a second reader tried to disprove each finding. 16 findings, 15 confirmed, 1 refuted. On the stage path they found nothing: on every day from 11 to 14 Dec the demo starts at "₹12,763 / ₹300 / ₹12,463" and ends at "₹12,559 / ₹800 / ₹11,759", Sunita ₹5,500.

| # | What the second review found in the fixes | Now |
|---|---|---|
| 1 | Fix 2 put a React hook below the "No one here." return: a helper phone open in its own tab went white when the household was emptied or loaded from another tab. | The hook is above the return (`HelperPhone.tsx`). |
| 2 | Fix 5: the one-minute "voice service is slow" mark also stopped the voices being saved at send time, so after one slow answer the notes had no saved voice. | The mark only skips a tap on Play. The fetch at send time always asks (`patient` in `elevenAudio`). |
| 3 | Fix 3: the ten-second timer also stopped Claude in the middle of thinking or a tool call (a shopping item half added, "Stopped." that nobody tapped). | The timer only ends a connection that has given nothing at all (`heard` in `assistant.ts`). |
| 4 | Cancel or "Type instead" while the mic was listening: "Sorry, I couldn't hear that" was read aloud after Cancel (older than these fixes). | A listen that was cancelled says nothing (`hearing` counter in `Flow.tsx`). |
| 5 | The orb at the top opened the talk panel while a typed sentence was being understood; Cancel there dropped the typed sentence. | The orb does nothing while a sentence is being understood. |
| 6 | Add people: after a slow Opus answer the sheet said "Claude Sonnet (switched for speed)" though Opus had answered. | The name is read before the call there too. |
| 7 | The new "no internet" message pointed at "+ and Examples", which the talk panel covers. | It ends at "Type it here instead." |
| 8 | A different demo reply tapped a second after the first was ignored. | The guard is 1 second, not 2.5 (still longer than the list takes to close). |
| 9 | The item typed as "cloth" was no longer translated in the spoken bill. | "cloth", "cloths" and "clothes" are all the clothes word; test added. |
| 10 | Papers: the guide PDF was older than its page in two sentences; answer 35 said "only" a free-text note uses the free translation service (a pasted reply does too); counts still said 349 and 72. | Corrected and rendered again. |
| 11 | 320 px phone, helper-phone view: the first Tamil word of the title was still cut. | A slightly smaller title between 300 and 340 px wide (the stage's phones are narrower and are not touched). |

Refuted and left: a busy answer from the newest reader followed by a good answer from the one before it keeps the older reader for the session. Nobody sees a difference, and staying with the reader that just worked is the safer choice for a demo.

**Not proven by any of this:** nothing here ran with a real Claude or ElevenLabs key, or on a real phone. Which answer ElevenLabs really gives for a busy or unknown reader is still unknown.

## 6l. 11 December, night: the film, the landing page, the deck, and "all of India"

The owner said two things: the app is for all of India, not one city, and the finale format is not known (a live demo, a pitch, or only a screen). So the idea now also has to stand on its own with nobody speaking: a 2-minute film, a landing page that proves it in one try, and a deck a judge can read alone. Each of the three was built, then looked at by a fresh reviewer who had not built it, then fixed.

**The film** (`video/`, `public/demo/Unisay-Film.mp4`)

- 117.8 seconds, 15 scenes. The words on screen carry it; a voice-over was added later the same night (see "The voice-over" below). Three storyboards were written from three angles (the story, the demo, a judge's doubts), a fourth reader picked the spine and took the best moments of the other two.
- It is a web page, not a screen recording: every frame is drawn from the time alone (`FILM.seek(t)`), so it renders frame by frame at any size and speed. The phone screens inside it are real captures of the app; the notes, numbers and the helper's reply are the app's own (a reviewer ran the demo line in the built app on 7 Dec and on 13 Dec and compared them character by character).
- The master is 3840 x 2160 at 120 frames a second (14,136 frames); the website carries a 1920 x 1080, 60 frames a second copy made from the same frames.
- The music is made by `video/music.py` on this machine (no samples, no outside service). It is measured (loudness, peaks, clicks, bar lines on the scene changes), not heard. When the voice-over was added the owner asked for a mild tune: the struck sounds (mallet, chime, kick, shaker) were set further back and the music is set 10 dB down, and 8 dB more while the voice speaks. Measured in the finished film (the last step raises the whole mix by about 3 dB): the music is about 7 dB lower between lines and about 15 dB lower under the voice than in the music-only film, and about 13 dB under the voice itself.

| What the two reviewers found in the film | Now |
|---|---|
| The whole picture jumped in one frame at three places (the camera table had breaks). | Fixed, and the page now refuses to load if two camera rows do not meet. |
| The end card was complete for under 3 seconds; the QR code could be scanned for about 3.4. | The QR is complete for 5.5 seconds, with "Scan to try it. No install. No account." It opens the web app. |
| The scene with her reply showed her speech turning into typed words on her phone, a path that was only ever run with a scripted recogniser. | She speaks, a voice note goes through WhatsApp, a tap brings it into Unisay, and a large caption says "Her WhatsApp reply, shared into Unisay." |
| The line that says why Unisay is different had the least time on screen. | Three large rows, earlier, readable to the end of the scene: "Household tracker apps keep the employer's books. None we found lets the helper hear or reply in her own language." |
| Proof chips that could be picked at ("Works offline", "No server"). | "Understands everyday sentences offline", "No account. No backend.", "Real app screens. Public code." |
| A tile showed "Talk together" with an empty screen (a feature never run on a phone). | Replaced by "A word a day", a real capture. |
| Slow drifts moved in whole-pixel steps; a frame could depend on the frames drawn before it. | A "smooth" render mode places moving things between pixels and rebuilds the layers for every frame (same picture, byte for byte, at 11 of 11 test moments). |
| The film opened on an empty frame and the product had no name for 15 seconds. | The orb is there at second 0 and a small wordmark sits top left through the first two scenes; the helpers' jobs are named. |
| Smaller things: text too small in three scenes, a blocky glow in one capture at 4K, numbers that popped in one frame, a phone sliding over a caption, chapter titles drawn over each other. | All fixed. |

**The landing page** (`src/pages/Landing.tsx`, `src/pages/landing/`)

- The film first, loaded only on a tap. Then **"Try it here"**: the real offline engine from the app runs in the page on a sample home. Pick a sentence (Tamil + English, Hindi + English, Kannada + English, English, a question) or type one, and see one card per helper in her script, the receipt ("1 sentence, 4 people, 4 languages, ₹204 off the bills") and "Unisay noticed" with a working "Add paid leave". Nothing is saved and nothing is sent. A reviewer typed 18 sentences of his own: same cards and numbers as the app.
- "Tracker apps keep the books. Unisay is the conversation.": a fair table, with the four apps named and the date they were read.
- The helper's side (her listen page, pay slip and door as real screens), four steps, a judges strip (stage, APK, web app, deck, film, source, what is proven, honest limits, the sourced 4.75 million), questions.

| What the reviewer found on the page | Now |
|---|---|
| "0 accounts or servers" and "358 checks run before every release" said more than is true. | "No sign-up, no backend of our own, starts with no key"; "358 automated checks on the engine that reads your sentence". The limits list says AI and natural voices need Claude, ElevenLabs and the internet. |
| Everything below the first screen started invisible and needed the scroll animation to appear. | Every block is visible from the start; only blocks still below the screen after a real scroll rise in. |
| With "reduce motion" on, the drawings still wobbled; grey text failed contrast in the light theme; a round badge covered a corner of the playing film. | All three fixed and measured. |
| A pasted sentence was cut at 400 characters without saying so. | 600, with a count from 500. |
| "Does it work on an iPhone? Yes." | "It should open in Safari, but we have not tested it there yet." |
| No picture or title when the link is shared on WhatsApp or LinkedIn. | Link-preview tags in `index.html` with a picture from the film. |
| Too long on a phone (16,500 px). | 13,900 px: one section folded into the live block, the old clips became three links. |

**The deck** (`deck/deck.html`, 14 slides)

- Rebuilt around one sentence per slide, with real screens taken from the app by `deck/capture.cjs` (the five notes on slide 3 are the app's own words, read from `deck/shots/notes.json`), a slide for "why it is different", one for the main risk, one for honest limits, and a QR to the website on the last slide (decoded with a QR reader: it opens the website; the film's QR opens the web app).
- `scripts/deck.cjs` now measures every slide and stops if anything is cut, overlaps or leaves the safe area.
- The reviewer found no high problem. Fixed: "four helpers' phones" under "It is real" (they are views in one browser), "her reply reaches you" (she replies on WhatsApp and it is shared in), "Data stays on the phone" (the free translation service is now named), grey text too faint, and 11 smaller things.

**All of India.** No city is named anywhere now: "Start with one apartment community. Then city by city, across India." (deck slide 11, kit "What's next?", guide question 43). The targets on that slide are labelled "Pilot targets, not results".

**The voice-over** (added last, the owner asked: "using ElevenLabs give the voice over to it", "let the tune be mild", and then "change the audio to Jessica and add emotions, not more, clean and neat").

- 15 short lines, one per scene, 203 words, about 84 seconds of speech. Two writers, an editor and a skeptic wrote them; the skeptic changed four lines that sounded automatic or unclear ("it offers her paid leave" became "it suggests paid leave for her", "Each note opens in WhatsApp" became "A tap opens each note in WhatsApp", "You approve." was added before the advance goes into the books). The voice says nothing the screen does not show, and nothing from the list of honest limits.
- Spoken by **Jessica**, a ready-made ElevenLabs voice (the same one the app uses for its notes), model `eleven_v4`, one take per line, through the owner's own ElevenLabs account. Each line has one or two tone tags (warm, calm, confident, soft, curious, serious; "tired" for the problem line, "happy" for the answer) so it has a little feeling and no more. A first set in another voice was made an hour earlier and replaced when the owner asked for Jessica. The clips are in `video/voice/` so the sound can be made again without paying again.
- `video/voice.py` cuts each clip to its spoken part, sets one loudness, puts it at its time (the four names in scene 5 each land after their card, "Unisay is the conversation" lands with the words on screen), lowers the music under it and sets the whole to -16 LUFS. No frame was drawn again: the new sound was put on the finished 4K 120 and 1080p 60 files.
- Then two independent reviewers (one for the sound, one for the papers), and a second reader who tried to disprove each finding: 10 found, 9 confirmed, none of them a fault in the film as it is. What they measured: no cut lands on a word (every cut sits in a pause 0.36 to 0.50 s wide, 40 to 65 dB under the speech), no click at the edge of any of the 22 pieces, no two pieces overlap, each name in scene 5 is said 0.5 to 0.6 s after its card lands, "Five thousand five hundred" starts 0.1 s before the number appears, the picture is the same as before (same checksum), and the sound in all three films is the new mix.

| Found | What was done |
|---|---|
| Nothing checked that a cut sits in a pause: a new take of clip 05, 10 or 13 with the old cut numbers would chop a word and still print "all ok" | `voice.py` now measures every cut and stops when it lands on sound; `--check` lists the pauses of each cut clip; `video/voice/README.md` and the owner's check row say a new take needs new cut numbers |
| 72 samples (1.5 ms in all) are cut flat before the limiter sees them | Left as it is (changing it would change a sound that passes). `voice.py` now counts them and fails above 10 ms |
| Two times typed out of order made the script die with no clear message | Clear message now |
| The papers said the website film had a voice before the live branch had it | The live branch was pushed after this review |
| The way to fix a wrong word could not be finished from a fresh clone (the masters and `sound.wav` are not in the repo; nothing said how the website copy is made) | `video/README.md` has the fresh-clone path and the exact command for the website copy |
| Check 19 gave no next step for a wrong word | Added |
| "10 dB lower, 8 dB more" was true of the settings, not of the finished file | Reworded with the measured numbers (about 7 and 15 dB; 13 dB under the voice) |
| "200 words" (it is 203), two tone tags missing from the list, "roughly 100 MB" for a 147 MB master | Corrected |
| The film's own honest notes did not say the voice was never heard | Added |
| Not confirmed: three "s" sounds are stronger than the rest (50.7 s "A tap", 59.4 s "She hears it", 86.4 s "pay slip"). They are in the voice itself, not made by the mix | Places to listen. Clips 07, 08 and 12 have no cuts, so one can be made again easily |

**Not proven by any of this:** nobody watched the film play in real time or heard its voice or its music (the mix is measured, not heard: a wrong way of saying "Unisay" or a name can only be caught by ear); whether the finale laptop and projector can play 4K at 120 frames a second is unknown (most show 60: use the 1080p copy); the QR codes were read by a decoder program, not by a phone camera; the landing page was not opened on a real phone or in Safari; the wording in Indian languages on every captured screen is still the app's own, AI-written.

## 6m. 12 December: "pass every criterion" - off-script sentences, and money and moat

The owner sent the judging rubric (Round 1 by mentors: build depth 50%, live reliability 20%, voice-first flow 15%, user fit 15%; Round 2 by the jury: problem and market, competitive edge and moat, technical depth, risks, 25% each) and asked to pass all of it. Two gaps: mentors will try their own sentences (live reliability), and the deck had no money model or moat.

**Off-script sentences.** 40 new sentences, then three sets written by testers who never saw the engine (120, 80 and 80, in English, Hinglish, Tanglish and Kanglish, with traps), all now in `scripts/offscript/` and run by `npm run test:parser`.

| Set | Old engine | New engine, first run | Now |
|---|---|---|---|
| 40 sentences (12 Dec) | 22 right, 9 half, 9 wrong | - | all read sensibly (one Tanglish note stays in her words) |
| Set 1 (120, used to tune) | 90 | 95 | 120 |
| Set 2 (80, kept unseen until scored once) | 61 | 67 | 80 |
| Set 3 (80, written after the fixes, scored once) | 60 | **70** | 80 |

Set 3's 70 of 80 is the honest unseen number. All three sets were then fixed and kept as tests. These are the offline reader only; with an AI key Claude reads every sentence.

What changed (`parser.ts`, `dates.ts`, `people.ts`, `ask.ts`):
- "This weekend" said on a Sunday is the coming Saturday and Sunday (it was today only; the finale is a Sunday). A lone weekday that is today is next week's ("Sunday" on a Sunday); "this Sunday" stays today.
- A part of the sentence with no day keeps the day said before or after it ("no need to come on Christmas, all of you take a holiday" was Christmas plus tomorrow). The same thing said twice is one line, and "don't come" on a day off is not repeated.
- "Didn't come", "won't come", "absent", "baralla", "varala", "Sunita is off tomorrow", "take Saturday off" are leave, but only when said about the helper herself (see the review below); "didn't come" with no day is today. For a milkman or paper boy it is "no delivery". Like any leave, it is paid unless "unpaid" or "cut" is said.
- Money: "Pay Raju 300 for the extra ironing" was "300 extra clothes"; now "I am paying you ₹300 for the extra ironing." "2 ghante extra kaam" was "2 extra packets" (hours and "bol do" are not quantities). "Add 300 rupees to her pay" says so.
- Two people in one sentence keep their own parts ("Sunita make paneer and Lakshmi mop the floor"). Notes speak to her: "Can Lakshmi come early" is "can you come early", "Remind Lakshmi to", "Lakshmi needs to", "Sunita's salary" is "your salary", her name inside the note goes.
- "Cancel Sunita's leave tomorrow" is the ready-made "your leave is cancelled, please come as usual".
- Not a stop: "don't throw the paper in the balcony", "the rate went up, 32 won't do", "Hindi paper band karo, sirf English wala do", "No paper anymore" (said as a note), "dry clean only", "leave early today".
- Dates: "21 tarikh", "on 28 29 30", "the 26th and 27th" together, "till 1st January", "from 26th, back on 2nd January", "Pongal ku", "New Year day", Tamil weekdays with "kizhamai", a past day ("was absent on the 10th") stays this month.
- Role words "paperwala", "milk wala", "istriwala"; typos "tomorow", "cme", "wont".
- New people: "My new driver is Suresh", "Suresh, our new driver", "We hired a nanny named Priya", "Add Anil, newspaper boy", "mera driver Mohan hai", "Naya doodhwala Suresh hai", "Anita will do our ironing", "Joseph will drive our car" (only with a language or a pay said).
- Questions: "How many days did Raju work this month?" (new answer, from the calendar), "Any advance pending?", "Lakshmi ne kitna advance liya", "Sunita ki salary kitni", "what did I last tell Raju", "Is Manoj delivering on Saturday?". A sentence starting "How many" or "How much" is a question, unless an instruction or the number follows a comma ("How many clothes Raju, I gave 20 today").

**Two reviews that tried to break it (12 Dec).** The new rules were then attacked twice by reviewers who had not written them.
- First review, about 350 sentences, old engine against new: the new rules fired on things that are not the helper. "Kitchen light off pannidunga", "the vegetable vendor won't come", "my mother can't come tomorrow" became paid leave; "don't cook rice" and "we are travelling tomorrow" became "no need to come"; "2 extra packets, no milk on Friday" put the extra on Friday; "100 grams" became ₹100; "My mother will cook today" added Mother as a cook. All fixed: an absence counts only when its subject is the helper (`subjectIsHer` in `parser.ts`), a bare "off" is no longer a "no", "travelling" alone is not "away", a part takes a day only from a part of the same kind, a past word moves a day into the past only in its own part of the sentence, "today is Sunday" is today, grams are not rupees, family words are never names.
- Second review, 300 new sentences on the fixed engine: 53 clearly wrong, mostly a state said about someone else ("the maid upstairs is absent", "Sunita's son is sick", "I'm on leave tomorrow", "Kumar anna is not coming") giving the helper leave, "Sunita, Lakshmi won't come tomorrow, please do the dishes" giving both leave, one meal ("no lunch", "don't cook rice") as "no need to come", "milk from tomorrow as usual" as a stop, and "How much money for 10 clothes" writing 10 clothes into the book. Fixed with tests; on the same 300, about 14 still come out wrong or clumsy (left on purpose, below).

Tests 358 -> 765: the 280 sentences of the three sets, 58 sentences from the two reviews (`scripts/offscript/review.json`), and the rest as named cases.

Still wrong after the reviews (offline reader only; with a key Claude reads the sentence):
- "Lakshmi, Raju won't come on Friday, keep the clothes inside": "clothes" is Raju's job word, so Lakshmi still gets "no need to come on Friday".
- "Raju, Sunita is off tomorrow so give the clothes to Lakshmi", "Ramesh, the paper boy is absent, can you drop the paper too", "Lakshmi, don't wash clothes today": the right people, clumsy words or an extra card.
- "Milk didn't come today, Ramesh" reads "didn't come today, Ramesh" (the job word at the front is dropped).
- "Ramesh kal doodh nahi aaya": "kal" is read as tomorrow even with a past verb.
- "Raju is absent this week" is today only; "take 2 days off next week, any days" picks Monday and Tuesday.
- "Saturday 3 packets, Sunday no milk", "give 2 packets today and 3 packets tomorrow", "nothing from 24 to 27": a count without "extra", or "nothing", is kept as a note, not written into the book.
- "Sunita, 3 days leave, I will pay 6000 anyway": read as money, the leave is not recorded.
- "How many people are coming? Sunita cook for 6": the question part wins and the instruction is lost.

**Money and moat (deck slide 10, guide 40, 48, 49, kit, README, landing).** Sourced on 12 Dec, each page opened: 2.95 crore registered as domestic and household workers on e-Shram (Rajya Sabha Starred Question 276, 13 Aug 2026; self-registered, rural included); 5.2 million domestic workers, 3.8 million urban (PLFS 2017-18, WIEGO brief 24); 41% of 9,636 homes in Bengaluru and Chennai pay for help (ILO and IIHS 2022); median ₹5,000 a month from one home in Bengaluru, a part-time helper needs about 4 homes to reach the minimum wage, 67% of Bengaluru homes hire a helper already working nearby (ILO and IIHS 2022, "Deficits in decent work"); StaffAround ₹99 and ₹199 a month (its own site). Our own arithmetic, labelled so: at least ₹1,900 crore a month paid to city domestic workers; 1 lakh homes at ₹99 is about ₹12 crore a year (a scenario). The ₹99 Plus plan is planned, not built. The film was not rendered again: it still counts up to 358 checks (true when it was made).

## 6n. 12 December: "it looks like Duet" - Unisay's own look, and the stutters

The owner wants the Best UX award and said two things: the app has slight hangs and stutters, and it looks like a copy of Claude's Duet app (they like Duet's feel and want people to feel the same, but in a design of our own, easy to use, small changes).

**What looked like Duet:** a cream page, a periwinkle circle crossed by a hand-drawn line as the logo, black pill buttons, round glass buttons at the top, a frosted glass tab bar, the page shrinking behind every sheet, and handwritten words ("Unisay", "Super!").

**What changed (the feel and every flow stay the same):**
- Colours: peacock green for the house, marigold for speaking, a cool paper ground; dark mode is green-black. Tokens in `src/app/app.css`.
- A new mark: a marigold speech bubble with five voice bars that move when Unisay listens, thinks or speaks (`src/app/ui/Orb.tsx`). It is also the favicon, the web app icons, the Android launcher, splash and notification icons, and the mark on the stage and the deck.
- Figtree instead of Google Sans, firmer titles; the name set in type, no handwriting (welcome tour and the landing page's last section).
- Soft squares (radius 14 to 24) instead of circles and pills; one solid tab bar with the chosen tab in green.
- The one bold thing is speaking: the Talk and Ask buttons and the live mic are marigold.
- The empty Ledger now has a "Say who helps at home" button (it had no way forward).
- The stage page and the landing page use the same colours; the deck was restyled and its screen pictures taken again from the new app.

**The stutters - likely causes found and removed (not measured on a real phone):**
- Every change saved the whole household, voice clips included (a few MB), as one string before the screen could change. Now the screen changes first and the save follows about 30 ms later, once for a burst of changes; it saves at once when the page is hidden or closed, and at once inside the stage's iframes (four phones share one record there) (`saveSoon` in `src/lib/store.ts`).
- Glass blur (`backdrop-filter`) behind the tab bar, toasts and scrims is expensive on Android WebView, more so over a scrolling list: removed everywhere.
- The whole page used to shrink and round its corners behind every sheet (a full-screen transform on each open): removed; the drawer only slides.

**Checked:** 765/765 tests, the submission check, the stage demo and both stage layouts (₹5,500 on the finale day), bad day, chat, the helper's side, the 11 Dec features, the landing page, the layout audit over every app screen, the deck (0 layout problems), all after the change. Pictures of every main screen in light and dark were read by eye.

**Not checked:** smoothness on a real Android phone (the owner's eyes are the test), the new launcher icon on a real home screen (it is built by CI, never seen on a phone). The film and the guide's pictures still show the earlier look.

## 6o. 12 December, evening: the menu bug, violet again, and hold to talk

The owner sent a screen recording and a list.

**The bug in the recording:** after opening the menu, the tab bar sat in the middle of the screen, over the cards, and stayed there. Cause: the menu moved the whole page aside with a CSS transform. A transformed page makes its fixed bars (the tab bar, the composer) move with the page's scroll, and the document behind could scroll too. Fix: the menu now slides in over the page (glass panel, dimmed page) and the page never moves; the document is locked so only the page scrolls (`html.u-lock`). `scripts/qa/hold.cjs` opens the menu on a scrolled page, scrolls, closes it and checks the tab bar is at the bottom.

**What the owner asked, and what was done:**
- Violet back, "every AI app uses green": a violet palette (lilac-white ground, violet-black dark mode), marigold only inside the mark.
- A logo that explains the name: a violet speech bubble holding a white U (Uni = one), with three marigold voice bars rising out of it (say). The bars are the level meter while you speak. New favicon, web app icons, Android launcher (white bubble on a violet tile), splash, themed and notification icons; the stage and the deck use it.
- The listening indicator: the bars rise with your voice and two soft rings breathe out around the mark.
- Smooth on old phones: glass only where the phone draws it easily; little memory, few cores, reduced motion, data saving, or slow frames in the first seconds give solid bars and fewer moving parts (`src/lib/lite.ts`). The flow's actions are now made once (not on every sound level), so screens no longer redraw many times a second while the mic is on.
- No copying by holding on text (only boxes you type in can be selected).
- "It added the people but said failed, try again": the exact message could not be found in the code, so the likely causes were removed: a listen ended after 30 s in total (four people with languages and pay take longer; now 90 s), and a 2.5 s pause ended it while you were remembering a salary (now 4 s while naming people). And hold to talk, below.
- Hold to talk, like Wispr Flow: the button beside the tab bar (where "Helper phones" was; that is in the menu now). Tap: listens, stops when you pause (the browser now stops at a pause too; before, it waited for the tick). Hold: listens while held, pauses never end it, let go to finish. While holding, "Ask Unisay" and "Add people" rise above the button: slide onto one and let go, and it keeps listening for that and stops at a pause. Ask goes to the Ask tab, which answers out loud. This is the owner's own idea.
- The helper-phone icon was redrawn: a phone with a speech bubble on its screen and its voice going out.
- The glass is back (tab bar, menu, toasts, the hold choices) on phones that can draw it.

**Checked:** 765/765 tests, the submission check, the stage demo and both stage layouts (₹5,500 on the finale day), bad day, chat, the helper's side, the 11 Dec features, the landing page, live words, and the new `hold.cjs` (22: tap, hold with the recogniser stopping by itself, slide to Add people and to Ask, the menu, no selection). Pictures in light and dark were read by eye.

**Not checked:** hold to talk on a real Android phone (the plugin is started again after each of its own pauses while held; never run on a phone), the glass and its speed on the owner's phone, the new launcher icon on a real home screen. The film and the guide's pictures still show earlier looks.

## 6p. 12 December, night: hold to choose, a cool blue, and the "U say" mark

The owner tested the 6o build and reported three things.

| What the owner saw | What changed |
|---|---|
| Holding the talk button opened the microphone before a choice was made | Holding now only shows three choices (Ask Unisay, Add people, Tell your helpers) and the microphone stays off. Letting go on a choice starts listening for that (it stops at a pause). Letting go on the button itself is a tap. Letting go anywhere else does nothing. A slow tap (held up to 340 ms) still counts as a tap. |
| "Try a different colour, mild and cool" | A cool sky-to-blue-to-indigo gradient replaces the violet. Reason: in YouGov's 10-country survey (2015) blue was the favourite colour in every country (23% to 33%), and purple came second in one, so the indigo end keeps some of the violet. Text on blue was measured for contrast (white on #4361ee is 5.0). Buttons with words on them use a gradient without the light sky end, so the words stay readable. |
| "No message logo" | The mark is now a bold U and two voice bars ("U say") on a rounded gradient tile. The bars are the voice meter. New icons everywhere: web, Android launcher, splash, notification, deck. |
| (found while checking) Your own messages in dark mode were a bright light-blue block | A calmer deep blue with white text (contrast 5.8). |
| (found while checking) The Ledger's bill card in dark mode was the same bright block | The same calm deep blue, white words, a white Play button. |
| (found by the screen walk) The "+1" extra label on the Ledger: white on orange, hard to read (contrast 2.1) | Dark brown words on the orange (6.0 light, 8.3 dark), on the calendar and in its legend. |

Tests: all checks in "Verify before you push" pass (765 sentences, 203 app screens, the screen walk in 5 set-ups after the two fixes above, stage, bad day, chat, helper side, the 11 Dec features). `hold.cjs` now has 27 checks: holding does not start the microphone, sliding onto a choice does not start it, letting go on nothing does nothing, a slow tap talks, each choice listens for its own thing. Seen in a browser with a fake microphone only, not on a phone.

## 6q. 12 December, late night: the original look back

The owner sent a picture of the app as it looked before 12 Dec and asked: "design get back to this design itself, hold feature remains".

| What | Now |
|---|---|
| Colours | The original warm neutral ground and lavender accent, black (light) or white (dark) main buttons. |
| Logo | The orb again: a lavender circle crossed by one hand-drawn voice line. Web icons, Android launcher, splash and notification icons, stage, landing page, deck and demo kit all show it again. |
| Listening | The big orb whose line moves with your voice is back (the rings of the blue look are gone). |
| Top bar | The orb in the middle again; a tap starts talking. |
| Talk button beside the tab bar | Kept, with the orb on a round glass button. Tap to talk; hold to choose (Ask Unisay, Add people, Tell your helpers; nothing listens until you let go on one). The choices are in the original style (glass pills, the chosen one in the main-button colour). |
| Kept from 12 Dec | The menu slides over the page and the page can never scroll behind it; no text selection by holding; solid surfaces on weak phones; the readable "+1" label; 90 s of listening; the save after a tap. |

Tests: see the 12 Dec, late night line in CLAUDE.md. Seen in a browser with a fake microphone only, not on a phone.

## 6r. 12 December, night: the owner's phone test, before the finale

The owner tested the app on their phone and sent a list, with the two finale emails (the FAQ and the welcome email with the judging rubric).

| They found or asked | Now |
|---|---|
| "It says dollar but it's in rupees" | Every voice (ElevenLabs and the phone's) now gets the words through `forSpeech` (`src/lib/sayNumbers.ts`): "₹5,500" is said as "5500 rupees" in her language (रुपये, ரூபாய், টাকা, రూపాయలు, ರೂಪಾಯಿ, ଟଙ୍କା), "Rs.", "INR" and "/-" too; commas inside numbers go (also the Indian "1,00,000"); a round lakh is "1 lakh" in English. The note on the screen keeps "₹5,500". 6 tests. |
| "Use the best ElevenLabs model, with low latency" | `voiceModels` in `brain.ts`: a note recorded at send time (also the WhatsApp file) asks **eleven_v4** first (Text to Dialogue API, `language_code`, `apply_text_normalization: on`, a `[calm]` tag because v4 has no speed setting), then v3, then multilingual v2; a voice someone waits for asks **eleven_flash_v2_5** first for English, Hindi and Tamil (it does not speak the other four), else v4. A refused model is not asked again that session; a slow v4 in the background moves to the next model. New check `scripts/qa/voice-models.mjs` (fake ElevenLabs, 12 checks). Never run with a real key. |
| "The voice is slightly fast" | ElevenLabs `speed` 0.95 -> 0.9, the phone voice rate 0.95 -> 0.9. |
| "The shared WhatsApp audio plays only once" | Cause not found (nothing could be tested on a phone). Two changes that may help: 128 kbps instead of 64, and every send writes its own file (`Unisay-Sunita-<time>.mp3`), so a later note never overwrites a file WhatsApp may still read; files older than two days are cleared. The listen link in the same message always plays again. Ask the owner. |
| "The R is cut" (the person sheet) | The face sat under the sheet's sticky header (a negative top margin); now it has room. |
| "Let me set photos of my workers and of me" | Tap a face (person sheet, edit form, Settings "Your profile"): the phone's pictures open, the photo is cut square and kept as a small JPEG (`src/lib/photoPick.ts`, `src/app/ui/Face.tsx`, `MyFace.tsx`). Shown everywhere the face is (Avatar), on the top bar for you. Never sent to the AI (it gets text only), left out of the backup line. |
| "Typing my name and WhatsApp number, the keyboard covers it" | A phone browser that lays the keyboard over the page left the sheet behind it. Now `--kb` (set from the visual viewport in `Shell.tsx`) lifts every sheet above the keyboard, and the page asks Chrome to make the page shorter instead (`interactive-widget=resizes-content`). The Android app already lifted the page (`MainActivity`). Seen with a simulated keyboard in a browser only. |
| "Remove the Remove button for the keys" | Settings, AI shows "On" / "Off" only. To take the keys off a laptop: delete the site data in Chrome; on the phone, clear the app's data. |
| "Ask Unisay -> Unisay AI" | The hold choice, the Ask tab's title, the tip, README, guide. The tab is still called "Ask". |
| "Home screen widgets" | Android: **Today at home** (who is off today and tomorrow, replies to hear, things to buy; tap: the answer is read aloud), **This month** (what you owe everyone, the top three people; tap: read aloud), **Talk** (tap: Unisay opens listening). `Widgets.java` + three providers, layouts `widget_*.xml`, data from `widgetData` in `src/lib/widgets.ts` (3 tests), taps through the "widget" event (`onWidget` in `native.ts`, `WidgetTaps` in `Shell.tsx`). The APK built on GitHub; never seen on a real home screen. |
| "Give me the final prepare guide for the rubric" | `docs/finale/Unisay-Finale-Playbook.pdf` (10 pages, source `playbook.html`, render `node scripts/qa/render-playbook.cjs`): the day, round 1 and round 2 point by point, mentor off-script sentences (each one is now a test), the 5-hour sprint, the Emergent credits (optional: do not move the app there), the jury and awards, hard questions, honest limits, links. |
| "The landing page in light mode, more animation, fewer words" | See the landing commit of the same night. |

Tests 765 -> 777. Everything above was seen in a browser or against fake services; nothing on a real phone, nothing with a real key.

## 6s. 13 December, morning: the finale rules page

The organisers' rules page asks for three things by 2:30 pm on a Google form: the GitHub link, a **PowerPoint** file, and (optional) a live app link. It also says a recorded video does not count as a demo.

| Gap | Fix |
|---|---|
| Only a PDF deck | `public/Unisay-Pitch-Deck.pptx`, made by `scripts/deck-pptx.py` from the PDF: each slide is the page as a picture (every script looks as in the PDF), the slide text is in the speaker notes, the links are in the last slide's notes. |
| The papers said "play the video if everything fails" | Playbook, guide and CLAUDE.md now say: the web app on the phone with + then Examples (offline). The film is not a demo. |

Round 1 is 4 minutes (2 to 3 of demo, then questions), Round 2 is 6 minutes on stage including questions. The deck already covers the four scored areas, including what is not known yet (slide 14).

## 7. What only you can check

1. **WhatsApp on the phone.** People - Sunita - add a real number. Send a note, tap the green button. Does WhatsApp open the right chat with the voice file? If not: Settings - WhatsApp - turn off "Send the voice itself".
2. **Live words on the phone.** Tap Talk and say the demo line with normal pauses. Do the words appear, and does it wait for you to finish? If not: Settings - "Show words while I speak" off.
3. **Claude with the real key.** Read the "Understood by Claude in ..." line. More than 5 seconds: pick Sonnet 5.5 in Settings.
4. **Kannada wording.** Add a helper who hears Kannada, send "no need to come tomorrow" and "two days paid leave", and ask a Kannada speaker to read them.
5. **Reload the stage after pasting keys**, then run the demo once with sound.
6. **The Ask tab with the real key.** Ask: "How much do I owe Sunita this month?", then "10 guests are coming for lunch on Saturday. Plan it.", then "What is the minimum wage for domestic workers in Karnataka?". You should see words appear as they are written, a card with notes and "Review and send", and (for the last one) "From the web". If it says it could not reach Claude, pick Sonnet 5.5 in Settings and try again.
7. **Tab switching on the phone.** Tap Home, People, Ledger, Ask quickly. It should feel smooth now. If one tab still stutters, tell Claude which one.
8. **The pay slip.** Ledger - Pay slip - "See what Sunita gets". Then "Send pay slip" to your second phone on WhatsApp and open the link there. Read the Tamil one (pick Lakshmi).

9. **Her voice note into Unisay (new).** From the second phone, send a WhatsApp voice note to your phone. Hold it, tap Share (maybe under the three dots), pick Unisay, tap the person. You should see her words in English in your chat. If Unisay is missing from the list or it says it could not read it, tell Claude the exact words on screen. Backup: People - the person - "Add voice note".
10. **Her spoken reply and the Hindi-voice fallback (new).** On the second phone open a note's link. Tap the mic, speak, tap the green button: WhatsApp should open with her words typed. Then open Raju's Odia note and tap play: tell Claude if you hear Odia, a Hindi accent, or nothing.

11. **Her link (new, 11 Dec).** People - the person - "Send Sunita's link" (her name is on the button) to your second phone. Open it there. Tap a picture button: you should hear it, then WhatsApp should open to you with her words and the English. Try the mic too.
12. **A timed reminder (new).** Say or type: "Remind Sunita at (two minutes from now) to switch on the motor". Send the note. Does the phone ring at that time? If Android asks to allow notifications, say yes.
13. **The 7 am brief (new).** Settings - "Today at home, every morning at 7" on. Tomorrow morning: did a notification come?
14. **Talk together (new).** People - a person - "Talk together". Tap your side, speak; tap her side, speak in her language. Does each side show and say the other language?
15. **A photo (new).** Ask tab - camera button - photograph any printed notice. Does Claude say what it means and offer notes?
16. **Language from her voice (new).** Add a person - "Not sure? Let them say a few words" - speak Tamil for a few seconds. Does it pick Tamil?

17. **Stronger listening (new, off by default).** Settings - "Stronger listening" on. Play music or a video nearby. Tap Talk, say the demo line, tap the round button when you finish. Words should appear a second or two later, then the cards. If it is not clearly better than before, turn it off and leave it off for the stage.
18. **Your own numbers (new).** Use Unisay at home today and tomorrow with a real helper. Then type or say "How many notes have I sent?" and write down the answer for the stage.

19. **The film (new).** Open the website on the finale laptop and play the film with sound. Does the voice say "Unisay" and the names the way you do? Is the voice clear over the music, and is the music mild enough? Does it play smoothly? Listen for a sharp "s" at 50.7 s, 59.4 s and 86.4 s. Then try the 4K file from Claude on the same laptop: if it stutters, use the website copy on stage. If a word is said wrong, or the music is too loud or too soft, tell Claude which word and at what second: only that one line is made again and the sound is mixed again, no new render. If you want no voice at all, say so: the music-only sound can be put back.
20. **The two QR codes (new).** Scan the last slide of the deck (it should open the website) and the last frame of the film (it should open the web app) with your phone camera.
21. **The landing page on your phone (new).** Open the website on your phone, tap a sentence under "Try it here", tap play on a card. Tell Claude anything that looks wrong.

22. **Tonight's changes (12 Dec, night).** (a) Settings - tap your face - pick a photo; People - Sunita - tap her face - pick one. (b) Settings - tap "Your WhatsApp number": the field must stay above the keyboard. (c) Send a note with money ("Sunita 500 advance"), play it: it must say "rupees", calmly. (d) Share it to the second phone on WhatsApp and play the voice file twice. (e) Long-press the home screen - Widgets - Unisay: add Today at home, This month and Talk; tap each.

## 8. Stage rules that came out of the roast

- Tap **Send** yourself. Do not rely on saying "yes" in a noisy hall.
- Do not invite a judge to scan the UPI QR.
- If Claude is slow, keep talking: after 15 seconds the phone answers by itself, and the line under the cards says so.

## 6t. 13 December, midday: the web app for submission

The owner said the web app is what will be submitted and asked for it light, clean and right on a laptop, with the partner logos and a cleaner stage.

- Light is the default look (a saved "system" moves to light once; a chosen dark stays).
- On a laptop (1100 px and wider) the app has a side menu and a centred column instead of a stretched phone screen. The phone layout did not change.
- The landing page has a "Supported by" strip: Scaler, Wispr Flow, Emergent.
- The live stage is light and calmer, and the page can no longer be nudged up by a tap inside a phone.
- Tested in a browser only (the list is in CLAUDE.md). Not seen on the finale projector.
- Afternoon: the stage Reset reloads every phone (it looked broken before). "Mark this month paid" on the bill card, with Undo, so a monthly helper never has to be removed after payday.

## 6u. 13 December, afternoon: money paid, said and summarised

- Found by the owner: after "Mark this month paid" the AI summary still said nothing had been paid. The summary only counted advances. Now it counts salary paid too, says who is fully paid, and the owe answer says "fully paid" or "still to give".
- New: say or type "I paid Sunita 5000", "paid Raju 5k", "Sunita's salary is paid" (also in Tanglish and Hinglish). It is written in the ledger at once, read aloud, with Undo. Unisay AI does the same (a check on this phone first, then a Claude tool).
- Left alone on purpose: advances (they have their own flow), paid leave, questions, things to pay later, two people in one sentence.
- Tested: 797/797, a browser run of the voice and Ask paths, and the Ask tab against a fake Claude. Not run on a phone or with a real Claude key.
