# Why voice apps fail, and what Unisay does about each reason

Written 10 Dec 2026 for the finale. The sourced research behind this page is in
[`docs/research/voice-apps-brief.md`](research/voice-apps-brief.md). The numbers on this
page were checked on 10 Dec by opening each source page and reading the sentence there (list at the
top of the brief). One is second-hand: the GSMA 39% was read in a news report of the GSMA study,
not in the study itself. Other numbers in the brief were seen in search results only: open a link
before quoting those.

## The short version

People do not stop using voice products because speech recognition is bad. They stop because,
after the words are heard, **nothing useful happens** that they could not do faster another way.
Timers, music and the weather are the things that survived on smart speakers. Everything else was
tried once and dropped.

So the test for Unisay is not "does it hear me". It is: **does one sentence finish a real job, for
two people, every day?**

## Seven reasons, and Unisay's answer to each

| # | Why voice apps fail | What the research says | What Unisay does |
|---|---|---|---|
| 1 | **No reason to come back.** People try it once. | A 2017 VoiceLabs study: about 3% of people who try a voice app still use it in week two (later about 6%). Bloomberg, 2021, from Amazon documents: 15 to 25% of new Alexa users gone by week two in some years (Amazon disputed it). | The job is daily and already exists: telling the cook, the milkman, the house help. Nobody has to invent a reason to open the app. The ledger and the month-end pay slip bring both sides back. |
| 2 | **It hears, but does not act.** Dictation ends in text. | Amazon rebuilt Alexa in 2025 to, in its own words, "take action". A founder's comment that started this work: "most voice products are excellent at transcription and weak at deciding what to do with the sentence". | One sentence becomes: a note per person, in their language, the leave / extra / advance entries in the ledger, the money effect, and suggestions for who was forgotten. The Ask tab plans an event into notes and a shopping list. |
| 3 | **Accents and mixed languages break recognition.** | Koenecke et al., PNAS 2020: five commercial systems made about twice the errors for Black speakers (35% against 19%). AI4Bharat Vistaar 2023: best open model had about 25% word errors in Tamil, 29% in Telugu. Hindi-English and Bengali-English mixed speech: about 32% in the standard challenge baseline (MUCS 2021). | Unisay never trusts the transcript blindly. Every note is shown as a card before it is sent. Names are matched loosely ("Did you mean Ramesh?"). Tanglish, Hinglish and Kanglish words are in the offline parser. Typing is always one tap away. With a key, Claude reads the meaning, not the exact words. |
| 4 | **You cannot see what it can do.** | Nielsen Norman Group 2018 and two CHI papers: users cannot discover voice features and give up after a few failures. | A screen, not a speaker: example sentences under `+`, starter questions in the Ask tab, a first-run tour, and the review cards show exactly what was understood. |
| 5 | **People do not trust voice with money.** | PwC 2018: 1 in 4 would not shop by voice. Other surveys from 2018-19 name security as the reason. (All Western; no India survey found.) | Money is never moved by voice. Unisay records and explains: the receipt line ("₹204 off the bills"), Undo for 10 seconds, an advance needs a tap, and the pay slip lets the helper say "correct" or "something is wrong". |
| 6 | **It fails in noise, and fails silently.** | Same usability research: no feedback and no repair path. | Live words while speaking, "I couldn't hear that" spoken aloud, a typed fallback in the same panel, and on stage the rule is: tap Send, do not rely on a spoken "yes". |
| 7 | **It serves one side only.** The other person gets nothing. | The voice products that did spread in India are two-sided or human-to-human: WhatsApp voice notes (7 billion a day worldwide), OkCredit (the customer gets an SMS for every entry; Khatabook has a similar SMS feature), CGNet Swara. | The helper gets every note in their own language, read aloud, on the WhatsApp they already use, and at month end a pay slip they can keep. See below. |

## The one feature that makes it two-sided: the pay slip

Hopr works because the driver and the rider both win on the same trip. Unisay's version of that:

- **The family** speaks once. Notes go out, and the month's ledger writes itself.
- **The helper** gets, on WhatsApp, a **pay slip for the month in their own language**: days worked,
  paid and unpaid leave, extras, advance taken, the total. One big button reads it aloud. Two
  buttons answer the employer: "It is correct" or "Something is wrong". It is theirs to keep.

Why this matters: people who work in homes are usually paid in cash with nothing written down.
Surveys in Delhi (WIEGO, 2021) and Bihar found almost none had a written contract. A record both
sides agree on, every month, is the first step to fewer arguments about leave and advances.

Why it can spread: a helper usually works in several homes. The slip page says, in their language,
"Other homes you work in can send you this too. It is free." The helper is the one who carries
Unisay to the next family.

What we must **not** claim, part 1: that the payslip is new. StaffAround and MaidCircle already
send a payslip on WhatsApp, MyGate tracks attendance and salary, and Pratyek turns a family's
WhatsApp notes into staff records (checked on their own sites, 10 Dec 2026). All of them keep the
employer's books. What none of them was found to do is tell the helper anything in her own
language, read aloud. Unisay's slip differs in three ways: it comes from what was spoken (no daily
attendance tapping), it is in the helper's language and read aloud, and she can answer "correct"
or "something is wrong".

What we must **not** claim, part 2: that a bank or lender accepts this slip as income proof. Nobody has
agreed to that. Say "a record both sides agree on is the first step".

## What is still a real risk (say it before a judge does)

- **No pilot.** Everything above is a design answer, not a measured result. Retention is unknown
  until real homes use it for a month.
- **The helper needs a smartphone with WhatsApp.** GSMA 2025: only 39% of women in India use mobile
  internet. A phone-call version is the next step.
- **Speech recognition is the phone's own.** In a loud room, or for Odia and Bengali speakers
  replying by voice, it will make mistakes. The review card is the safety net, not a cure.
- **One tap per helper to send** (no WhatsApp Business API yet).
