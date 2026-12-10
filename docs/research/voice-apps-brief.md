# Why voice-first apps and voice assistants fail - research brief for Unisay

Prepared 10 Dec 2026 for the finale pitch and judge Q&A.

## How to read this brief (please read first)

- Format of each finding: claim - source name, year - URL.
- Verification tags:
  - [O] = I opened the page itself in this session and read the numbers there.
  - [S] = I saw the source in web search results (title, URL and the search engine's extract of the page). I could not open the page itself.
- Honest limit: this cloud session could open only a few hosts. Most publisher sites (Bloomberg, Google blog, PIB, ILO, arXiv, NN/g, Wikipedia and others) were blocked by the session network, and the Firecrawl tool had no credits. So almost every finding is [S]. Only the AI4Bharat Vistaar table is [O]. Before a number goes on a slide, open its URL once on a normal browser and check the wording.
- Checked later on 10 Dec 2026 with Firecrawl (the page was opened and the sentence read). These are now [O], whatever tag the line below still shows:
  - VoiceLabs 3% in week two (Fortune) and "above 6%" later (Voicebot).
  - Bloomberg, Dec 2021: "15% to 25% of new Alexa users were no longer active in their second week"; Amazon pushed back (Voicebot).
  - Koenecke et al., PNAS 2020: word error rate 0.35 for Black speakers against 0.19 for white speakers - https://pmc.ncbi.nlm.nih.gov/articles/PMC7149386
  - AI4Bharat Vistaar table (Hindi 13.6, Kannada 18.3, Bengali 20.1, Tamil 25.3, Odia 27.4, Telugu 28.8, average 24.6).
  - MUCS 2021 baseline: 30.73% on the multilingual task and 32.45% on the code-switching task. The right paper is https://arxiv.org/abs/2104.00235 (the link first given, 2106.05885, is another team's paper).
  - PwC 2018: "One out of every four consumers would not consider shopping through their voice assistant now or in the future"; 46% do not trust it with the order, 45% with payment - https://www.pwc.com/us/en/advisory-services/publications/consumer-intelligence-series/voice-assistants.pdf
  - WhatsApp, 30 Mar 2022: "our users send 7 billion voice messages on average" every day.
  - WIEGO Policy Brief 21: 74% live-out with several employers, "almost none had written contracts", only one worker in the sample had one.
  - Amazon on Alexa+: "Alexa+ is designed to take action" - https://www.aboutamazon.com/news/devices/new-alexa-generative-artificial-intelligence
  - 47.50 lakh domestic workers (NSS 2004-05): Labour Minister's answer in the Rajya Sabha, 7 Aug 2013, Question 58 - https://cms.rajyasabha.nic.in/UploadedFiles/Debates/OfficialDebatesDatewise/Floor/229/F07.08.2013.pdf
  - e-Shram: "Domestic and Household Workers | 2,89,04,451" as on 3 March 2025, Annexure III - https://pib.gov.in/PressReleasePage.aspx?PRID=2109828
  - OkCredit, on its own site: "An SMS on every entry is solid proof" - https://okcredit.in/en/ . For Khatabook, YourStory only says "an SMS feature for every transaction recorded": say the SMS claim about OkCredit.
  - Second-hand only: GSMA 2025, 39% of women in India use mobile internet (read in Dawn's report of the study, not in the study).
- Where a number is disputed by the company concerned, or comes from one anonymous source, it says so.
- "No reliable number found" means I searched and did not find a source I would stand behind.

---

## 1. Retention and abandonment of voice assistants and voice apps

- When someone tries a voice app on Alexa or Google Assistant, there is only about a 3% chance they are still an active user in the second week (average across voice apps; a few outliers were above 20%) - VoiceLabs "2017 Voice Report", reported by Fortune, Jan 2017 - https://fortune.com/2017/01/23/amazon-echo-google-home-voice-app/ [S]
  - Follow-up: VoiceLabs later said second-week retention had roughly doubled to just above 6% - Voicebot.ai, Sep 2017 - https://voicebot.ai/2017/09/20/voice-app-retention-doubled-9-months-according-voicelabs-data/ [S]
  - Caveat: old data (2017), about third-party voice apps ("skills"), not about the assistants themselves.
- In some years, 15% to 25% of new Alexa users were no longer active in their second week with the device; most owners use only a few functions (play music, set a timer, switch on lights); a 2019 planning document said new users discover half of the features they will ever use within the first three hours - Bloomberg Businessweek, from internal Amazon documents covering 2018 to 2021, Dec 2021 - https://www.bloomberg.com/news/articles/2021-12-22/amazon-s-voice-controlled-smart-speaker-alexa-can-t-hold-customer-interest-docs (paywalled; I saw it on Bloomberg mirror hosts in search) [S]
  - Same facts in open coverage: https://www.techspot.com/news/92739-amazon-has-serious-alexa-user-retention-issue.html and https://voicebot.ai/2021/12/22/alexa-faces-uphill-battle-to-hold-user-interest-as-smart-speaker-sales-slow-report/ [S]
  - Caveat: Amazon disputed this. It said the documents were outdated or inaccurate, that the three-hour finding came from 2016 research, and that the vast majority of users are still active after a month.
- Amazon's Alexa and devices business was reported to be on pace to lose about $10 billion in 2022; the wider unit lost $3 billion in the first quarter of 2022 alone; a former employee called Alexa "a colossal failure of imagination" and the article's headline called it a "glorified clock radio" - Business Insider, Nov 2022 - https://www.businessinsider.in/tech/news/amazon-thought-alexa-would-be-the-next-iphone-turns-out-its-a-glorified-clock-radio-/articleshow/95884702.cms and https://www.foxbusiness.com/technology/amazon-alexa-track-lose-10-billion-year-described-colossal-failure-new-report [S]
  - Caveat: the $10 billion is a projection based on internal data and unnamed sources. Amazon has not confirmed it. Say "reported to be on pace to lose".
- Only about 2% of people with Alexa devices had made a purchase by voice in 2018, and about 90% of those who tried once did not try again - The Information (two people briefed on Amazon's internal numbers), reported by TechCrunch, Aug 2018 - https://techcrunch.com/2018/08/06/surprise-no-one-buys-things-via-alexa [S]
  - Caveat: Amazon did not agree with the numbers; the time window was not stated.
- Google shut down all third-party "Conversational Actions" (voice apps for Google Assistant) on 13 June 2023 - Google developer documentation, 2023 - https://developers.google.com/assistant/ca-sunset [S]
- Google announced on 11 Jan 2024 that it was "removing some underutilized features" from Google Assistant - Google blog (Duke Dukellis, VP Google Assistant), Jan 2024 - https://blog.google/products/assistant/google-assistant-update-january-2024/ [S]
  - Caveat: press reports say 17 features. I could not confirm the count from the Google post itself.
- What owners actually do with smart speakers: music 70%, weather 64% were the top two activities in a survey of 1,000 US consumers - Adobe Analytics, Aug 2018, reported by Fortune and 9to5Mac - https://blog.adobe.com/en/publish/2018/09/06/adobe-2018-consumer-voice-survey and https://9to5mac.com/2018/09/10/smart-speaker-usage/ [S]
  - Usability researchers found the same pattern: even frequent users use assistants for a small number of simple tasks such as weather, timers and music - Nielsen Norman Group diary study, 2018 - https://www.nngroup.com/articles/intelligent-assistant-user-needs/ [S]
- Newer voice-first hardware repeated the pattern:
  - Rabbit R1: about 5,000 people used it daily, against roughly 100,000 units sold or pre-ordered - founder Jesse Lyu to Fast Company, reported by 9to5Google, Sep 2024 - https://9to5google.com/2024/09/26/rabbit-5000-people-use-the-r1-daily/ [S] (sources differ on whether 100,000 is "sold" or "pre-ordered")
  - Humane AI Pin: between May and August 2024 more units were returned than bought - The Verge (internal sales data), reported by Engadget, Aug 2024 - https://www.engadget.com/ai/people-are-returning-humane-ai-pins-faster-than-the-company-can-sell-them-191523105.html [S] (Humane said the data was inaccurate)

What this means for Unisay: people try voice, then fall back to two or three simple commands, because the product does not do anything valuable after hearing them. A judge may ask "why will your users come back?". The honest answer is that the household has a daily reason (leave, milk, pay) and the result is a delivered note and a ledger entry, not a chat reply.

---

## 2. Speech recognition failure: accents, noisy rooms, code-mixed speech

- Five commercial speech-to-text systems (Amazon, Apple, Google, IBM, Microsoft) had an average word error rate of 0.35 for Black speakers against 0.19 for white speakers - Koenecke et al., "Racial disparities in automated speech recognition", PNAS 117(14), 2020 - https://pmc.ncbi.nlm.nih.gov/articles/PMC7149386 and https://news.stanford.edu/stories/2020/03/automated-speech-recognition-less-accurate-blacks [S]
  - Caveat: systems as tested in 2019, US English only. Use it as proof that error rates depend on who is speaking, not as a number about India.
- Published word error rates for Indian languages (best open model in the benchmark, IndicWhisper, averaged over several test sets): Hindi 13.6%, Kannada 18.3%, Bengali 20.1%, Tamil 25.3%, Odia 27.4%, Telugu 28.8%; average over 12 languages 24.6%. On the Hindi sets, Google STT scored 23.9% and Azure STT 20.0% - AI4Bharat, "Vistaar: Diverse Benchmarks and Training Sets for Indian Language ASR", Interspeech 2023 - https://github.com/AI4Bharat/vistaar [O] and https://arxiv.org/abs/2305.15386 [S]
  - Plain meaning: in 2023, even the best open model got about 1 word in 4 wrong in Tamil across mixed test sets. Models have improved since; no newer independent table found in this session.
- Code-switched speech (Hindi-English, Bengali-English): baseline word error rate of 32.45% on the code-switching task (30.73% on the multilingual task) in the standard Indian challenge - Diwan et al., "MUCS 2021: Multilingual and Code-Switching ASR Challenges for Low Resource Indian Languages", Interspeech 2021 - https://arxiv.org/abs/2104.00235 and https://www.isca-archive.org/interspeech_2021/diwan21_interspeech.html [S]
  - Caveat: 2021 baseline systems, before Whisper-class models. No independent, standard Hinglish or Tanglish benchmark for current models was found. Fine-tuned Hinglish model cards on Hugging Face give self-reported numbers only.
  - Tamil-English specifically: older research systems (2020) reported code-switched word error rates of roughly 56% to 68% against about 48% to 50% on plain Tamil - search extract pointed to arXiv 2006.05257 / 2006.00782, I could not open them to confirm which paper [S, low confidence]. Do not quote on stage.
- Indian-accented English: benchmark of 9.6 hours from 117 speakers across 19 states built because Indian speakers are missing from standard English test sets; the authors contrast vendors' headline error rates of about 5% on standard benchmarks with clearly worse results on Indian accents - AI4Bharat, "Svarah: Evaluating English ASR Systems on Indian Accents", Interspeech 2023 - https://arxiv.org/abs/2305.15760 [S] (per-system numbers not seen)
  - Related: accuracy drops for Hindi speakers from the North-East and South of India - AI4Bharat "LAHAJA" benchmark, 2024 - https://arxiv.org/html/2408.11440v1 [S]
- Smart speakers and accents: in a Washington Post test of Alexa and Google Home, overall accuracy for non-native speakers with Chinese, Indian and Spanish accents was about 80%, against 83% to 86% overall; Indian accents were at a relatively mild disadvantage - Washington Post study, July 2018, as reported by Engadget and VentureBeat - https://www.engadget.com/2018/07/19/voice-assistant-problems-understanding-accents/ and https://venturebeat.com/ai/alexa-and-google-assistant-are-30-less-likely-to-understand-non-american-accents [S] (original Post article not seen)
- Noise: in a tablet-in-everyday-noise test (cafe, street, bus), the baseline recogniser had a 33% word error rate; the best research systems brought it under 6% with several microphones - CHiME-3 challenge, Barker et al., 2015-2017 - https://eprints.whiterose.ac.uk/110977/1/barker_csl.pdf [S]
  - A 2026 far-field benchmark reports mean word error rate rising from 4.4% close to the microphone to 41.3% in the low signal-to-noise condition - "FFASR", arXiv 2609.38897 - https://arxiv.org/pdf/2609.38897 [S, not opened, treat as provisional]
- What users do when recognition fails: new internet users often report "couldn't understand my accent", and after a few bad experiences people give up; some also avoid speaking to a phone in front of others - Google Next Billion Users, "Voice Playbook" blog post, June 2021 - https://blog.google/technology/next-billion-users/voice-users-playbook/ [S]
- Industry view on India: Counterpoint Research's Neil Shah called India "the ultimate stress test for voice AI" because of language, accent and context friction - TechCrunch, "Voice AI in India is hard. Wispr Flow is betting on it anyway", 9 May 2026 - https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/ [S]

What this means for Unisay: recognition of mixed Tamil / Hindi / English is the hard part and nobody has it fully solved. The honest answers are (1) the user always sees the cards and taps Send, (2) the offline parser was tested on 186 sentences, (3) the Examples button is the backup when the mic fails in a noisy hall.

---

## 3. Discoverability, no screen feedback, error recovery, trust for money

- Voice-only and screen-based assistants "work well only for very limited, simple queries" with short answers; users have difficulty with anything else - Nielsen Norman Group (Budiu and Laubheimer), "Intelligent Assistants Have Poor Usability", 2018 - https://www.nngroup.com/articles/intelligent-assistant-usability/ [S] (small qualitative study, not statistics)
- User expectations of assistants were far out of line with what the systems could do; people could not tell what the system was capable of and fell back to trivial tasks - Luger and Sellen (Microsoft Research), "Like Having a Really Bad PA: The Gulf between User Expectation and Experience of Conversational Agents", CHI 2016, 14 interviews - https://www.microsoft.com/en-us/research/?p=285179 [S]
- 9 of 15 smart speaker users said they struggled with Alexa's discoverability and had only used the most basic functions; the authors warn that users who do not discover useful features under-use or abandon the device - Long and Chilton, "Challenges and Opportunities for the Design of Smart Speakers", 2023 - https://arxiv.org/pdf/2306.05741 [S]
- Showing example commands only at onboarding is not enough because users forget them during tasks; Amazon had to email owners weekly with "new things you can say" - "Discovering Natural Language Commands in Multimodal Interfaces", IUI 2019 - https://tableau.com/sites/default/files/2023-01/discover-nl-iui19.pdf [S]
- New Alexa users found half of all the features they would ever use within the first three hours - Bloomberg Businessweek from a 2019 Amazon planning document, Dec 2021 (URL in section 1) [S] (Amazon says this is 2016 research)
- For low-literacy users, speech input is not automatically better: in a controlled test with 45 farmers in rural Gujarat, touchtone (press 1, press 2) beat spoken commands on task completion and was reported as less difficult - Patel et al., "A Comparative Study of Speech and Dialed Input Voice Interfaces in Rural India", CHI 2009 - https://hci.stanford.edu/publications/2009/chi2009_patel.pdf [S]
- Trust for money by voice:
  - One in four consumers would not consider shopping by voice now or in future; among those who would not, nearly half said they did not trust the assistant to get the order right or to handle payment - PwC Consumer Intelligence Series (1,000 US adults), 2018 - https://pwc.com/us/en/services/consulting/library/consumer-intelligence-series/voice-assistants.html [S]
  - 74% said security concerns were stopping them from making payments by voice assistant - Transaction Network Services survey (US, UK, Australia), reported by Credit Union Times, Apr 2019 - https://cutimes.com/2019/04/18/security-worries-holding-consumers-back-on-voice-payments-study-finds [S]
  - Only 18% were prepared to book a holiday or pay for a flight by smart speaker - Paysafe survey (6,000 consumers, six countries), 2018-19 - https://www.paysafe.com/en/blog/why-dont-shoppers-trust-voice-activated-payments/ [S]
  - Behaviour matches the surveys: the 2% / 90% Alexa voice-shopping numbers in section 1.
  - Caveat: all of these are Western surveys from 2018-19. No India-specific survey on trust in voice for money was found.

What this means for Unisay: these are the four classic failures and the app has a visible answer to each. Discoverability: example chips and the "Unisay noticed" card suggest what to say next. Screen feedback: the review sheet shows every card before anything is sent. Error recovery: edit or drop a card, undo send. Money trust: the Rs receipt on the review sheet, "Approve advance" is a tap not a voice command, and both sides hear the same ledger.

---

## 4. "Transcription is solved, action is not"

- OpenAI described Whisper as a system that "approaches human level robustness and accuracy on English speech recognition", trained on 680,000 hours of audio - OpenAI, Sep 2022 - https://openai.com/index/whisper/ [S]
  - Use: this is the cleanest source for "transcription is close to solved for English". Section 2 shows it is not solved for Indian code-mixed speech, so say "for English".
- Amazon's CEO said the next generation of assistants "will be better at not just answering questions ... but also taking actions", and that Amazon was "re-architecting the brain" of Alexa - Andy Jassy, Q3 2024 earnings call, reported by TechCrunch, 31 Oct 2024 - https://techcrunch.com/2024/10/31/amazon-ceo-andy-jassy-hints-at-an-agentic-alexa [S] (wording varies slightly between outlets; check the transcript before quoting word for word)
- Alexa+ launched 26 Feb 2025 as a "complete re-architecture" (Panos Panay); Amazon's post says "Alexa+ is designed to take action, and is able to orchestrate across tens of thousands of services and devices" - TechCrunch and Amazon, Feb 2025 - https://techcrunch.com/2025/02/26/amazon-unveils-a-new-and-improved-alexa-alexa and https://aboutamazon.com/news/devices/new-alexa-generative-artificial-intelligence [S]
  - Result claimed by Amazon after the rebuild: people have two to three times more conversations with Alexa+ than with the old Alexa, and complete three times more purchases - Amazon (Daniel Rausch), reported by TechCrunch Feb 2026 and Modern Retail Mar 2026 - https://techcrunch.com/2026/02/04/alexa-amazons-ai-assistant-is-now-available-to-everyone-in-the-u-s/ and https://www.modernretail.co/technology/marketplace-briefing-amazon-says-customers-make-three-times-more-purchases-on-alexa-than-its-predecessor/ [S] (company claim, not independently verified)
  - This is the strongest single argument: the biggest voice product in the world lost money for a decade doing answers, then rebuilt itself around actions.
- Wispr Flow itself is moving past dictation: it raised $280M at a $2B valuation "as it looks beyond dictation" and talks about an "intelligence layer" for human-AI interaction; coverage notes it has not yet shown workflow actions beyond notes - TechCrunch, 17 Aug 2026 - https://techcrunch.com/2026/08/17/wispr-raises-280m-at-2b-valuation-as-it-looks-beyond-dictation/ ; also https://thenextweb.com/news/wispr-series-b-280m-2bn-valuation-menlo-canto [S]
  - Wispr's own positioning at Series A: "the voice interface for AI era" - Wispr, June 2025 - https://wisprflow.ai/post/wispr-raises-series-a [S]
  - Wispr's CEO has written that in hard conditions word errors fall from more than 30% to between 5% and 10% with their approach - reported in Aug 2026 funding coverage [S, exact page not confirmed, company claim]
- Evidence that stopping at "hear and answer" does not retain users: all of section 1 (three functions, 2% voice shopping, second-week drop).
- No reliable number found for "what share of voice products stop at transcription". That statement is an opinion (it came from a founder's LinkedIn comment); present it as a view supported by the Alexa story, not as a statistic.

Safe wording for the opening line: "Dictation tools removed typing. The work after you speak (who gets told, in which language, what goes in the ledger) is still manual. Even Amazon rebuilt Alexa in 2025 around taking action."

---

## 5. Voice in India

- Voice searches in India grew 270% year on year - Google "Year in Search - India" report (2017-18 data) - https://www.thinkwithgoogle.com/_qs/documents/7677/Year_in_Search_report_India.pdf and https://yourstory.com/2019/05/google-search-report-2018-voice-assistants-india [S]
  - Caveat: this is one old data point that articles kept repeating until 2021. Do not present it as a current growth rate.
- About a third of search queries in India are spoken, against roughly 3% to 4% in markets like the US - Prabhakar Raghavan (Google SVP), reported by Inc42 - https://inc42.com/buzz/about-third-search-queries-india-spoken-top-google-exec [S] (date of the remark not confirmed)
  - Google's own post: the share of Indians using voice queries daily is nearly twice the global average - Google for India 2021 - https://blog.google/intl/en-in/company-news/outreach-initiatives/google-india-2021-stepping-product-focus-drive-digital-inclusion-india/ [S]
- India had 886 million active internet users in 2024; 98% of them accessed the internet in Indic languages; about 1 in 5 internet users use voice commands; 57% of urban users prefer content in Indian languages - IAMAI and Kantar, "Internet in India 2024" (ICUBE), Jan 2025 - https://www.iamai.in/sites/default/files/research/Kantar_%20IAMAI%20report_2024_.pdf and https://www.business-standard.com/industry/news/india-to-exceed-900mn-internet-users-by-2025-125011600669_1.html [S]
- WhatsApp users send 7 billion voice messages a day worldwide - WhatsApp official blog, 30 Mar 2022 - https://blog.whatsapp.com/making-voice-messages-better [S]
  - No reliable number found for voice notes sent in India alone.
- WhatsApp has more than 500 million users in India, its largest market - Meta's own court filing as reported by Reuters, Jan 2025 - https://theprint.in/india/exclusive-meta-warns-india-antitrust-ruling-could-force-roll-back-of-features-hurt-business/2446345 ; repeated by TechCrunch, Feb 2026 - https://techcrunch.com/2026/02/03/indias-supreme-court-to-whatsapp-you-cannot-play-with-the-right-to-privacy/ [S]
  - Other estimates (700 million, 850 million) come from analytics firms and marketing blogs; do not use them.
- 85.5% of Indian households have at least one smartphone; among people aged 15 and above, 85.7% used a mobile phone in the last three months (91.4% of men, 79.8% of women) - MoSPI, Comprehensive Modular Survey: Telecom 2025 (NSS 80th round), May 2025 - https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/may/doc2025529560001.pdf [S] (the per-person split was seen in a secondary summary)
  - Honest limit: a household smartphone is not the same as the helper's own smartphone. Only 39% of women in India use mobile internet - GSMA Mobile Gender Gap Report 2025, as reported by Dawn - https://www.dawn.com/news/amp/1911146 [S]
- Literacy: 80.9% for age 7 and above; rural 77.5%; female 74.6% - MoSPI PLFS 2023-24, PIB backgrounder - https://pib.gov.in/PressReleasePage.aspx?PRID=2316357 [S] (female figure seen only in secondary coverage)
  - Literacy barriers keep about 26% of adults in India from using text-based interfaces - Communications of the ACM, "The Internet of the Orals" - https://cacm.acm.org/research/the-internet-of-the-orals [S]
- For people coming online with low literacy, voice "isn't just helpful - it's critical", and typing in Indian scripts is hard - Google Next Billion Users, Voice Playbook, June 2021 - https://blog.google/technology/next-billion-users/voice-users-playbook/ [S]
- Indian-language internet users were projected to grow from 234 million (2016) to 536 million (2021) - KPMG and Google, "Indian Languages - Defining India's Internet", Apr 2017 - https://assets.kpmg.com/content/dam/kpmg/in/pdf/2017/04/Indian-languages-Defining-Indias-Internet.pdf [S] (a 2017 projection, superseded by the IAMAI number above)

---

## 6. Domestic workers in India

- Official count: about 4.75 million (47.50 lakh) domestic workers - NSS 61st round, 2004-05, as given in Government answers in Parliament - https://cms.rajyasabha.nic.in/UploadedFiles/Debates/OfficialDebatesDatewise/Floor/229/F07.08.2013.pdf [O]
  - Note for Q&A: an ILO analysis of the same 2004-05 survey gives 4.2 million, and an ILO 2013 report says estimates for India "range from 2.5 million to 90 million" - WIEGO / ILO methodology paper - https://wiego.org/wp-content/uploads/2019/09/Reveendran_Methodology_Estimating_Workers_India_%2016_12_2011.pdf [S]
  - The range from 4.75 million to over 90 million is also stated by Scroll - https://scroll.in/article/1091295/why-india-needs-a-separate-law-for-domestic-workers-even-though-the-centre-is-opposed-to-it [S]
  - I could not confirm in this session an ILO page that itself states "4.75 million". If asked, say "NSS 2004-05, quoted by the Government in Parliament".
- e-Shram (the Government's national database of unorganised workers): 2,89,04,451 (about 2.89 crore, 28.9 million) people registered under "Domestic and Household Workers" as on 3 March 2025 - Ministry of Labour and Employment, Lok Sabha answer published by PIB, 10 Mar 2025 - https://pib.gov.in/PressReleasePage.aspx?PRID=2109828 [O] (check Annexure III before putting on a slide)
  - Earlier: 2.79 crore as on 13 Mar 2023 (PIB). Total e-Shram registrations: 31.89 crore - PIB backgrounder, 25 Aug 2026 - https://pib.gov.in/PressReleasePage.aspx?PRID=2303053 [S]
  - Caveat: e-Shram occupation is self-declared and the category is broad, so 2.89 crore is "registered as domestic and household workers", not a census count. It is still the best current official number and far better than an unsourced "50 million".
- No written contracts: in a Delhi survey, 74% of domestic workers worked live-out for several employers and almost none had a written contract - WIEGO Policy Brief No. 21, 2021 - https://wiego.org/wp-content/uploads/2021/02/WIEGO_PolicyBrief_N21%20Delhi%20for%20web.pdf [S]
  - In Patna and Gaya, none of the domestic workers interviewed had a signed employment contract - ILO-linked Bihar study, reported by Devdiscourse - https://www.devdiscourse.com/article/other/3999446-domestic-workers-lack-contracts-and-face-gaps-in-social-protection-ilo-bihar-study [S]
  - Payslips: no reliable number found. (No contract strongly implies no payslip, but I found no survey that measures it.)
- Law: the Supreme Court (Ajay Malik case, 29 Jan 2025) spoke of a "legal vacuum" for domestic workers and told the Centre to form an expert committee; the committee reported in July 2025 that no separate law is needed - Business Standard, Jan 2025 - https://www.business-standard.com/india-news/sc-asks-centre-to-set-up-panel-to-safeguard-domestic-workers-rights-125012901056_1.html ; Down To Earth - https://www.downtoearth.org.in/governance/domestic-workers-do-not-need-a-separate-law-says-committee-formed-on-supreme-court-directions [S]
  - Delhi's minimum wage notification does not cover domestic workers - WIEGO brief above [S]
- Worldwide, 81% of domestic workers are in informal employment, and only 6% have comprehensive social protection - ILO, 2021 and 2022 - https://webapps.ilo.org/digitalguides/en-GB/story/domestic-workers and https://www.ilo.org/resource/news/only-six-cent-domestic-workers-have-comprehensive-social-protection-says-0 [S] (global, not India)
- Wages: a new ILO report says wage growth of domestic workers is slower than for other workers - Business Today, 28 Oct 2026 - https://www.businesstoday.in/jobs/story/wage-growth-of-domestic-workers-slower-than-others-says-new-ilo-report-564197-2026-10-28 [S] (details not seen)
  - Wage disputes in normal times: no reliable number found. The figures that circulate (for example "82% not paid during lockdown") are from the 2020 lockdown and I could not trace them to a primary source in this session.
- Why income proof matters for credit: lenders rely on formal income documents that informal earners do not have, and many mortgage lenders put people with no formal income proof on "negative lists" - Business Today, July 2025 - https://www.businesstoday.in/personal-finance/banking/story/fintech-innovations-home-loan-access-informal-income-india-484099-2025-07-10 ; NextBillion - https://nextbillion.net/seeing-people-for-who-they-are-not-what-they-can-prove-on-paper/ [S]
  - Women platform workers "lacking verifiable income records and conventional collateral" struggle to get capital; cash-flow-based underwriting is recommended - ILO and NCAER policy brief, Aug 2026 - https://ncaer.org/wp-content/uploads/2026/08/ILONCAER_Policy-Brief_August_2026.pdf [S]
  - No reliable number found for loan rejection or credit access of domestic workers specifically. Say "a monthly record both sides agree on is the first step towards income proof", not "Unisay gets helpers loans".

---

## 7. What successful voice products did differently

- WhatsApp voice notes (7 billion a day): voice goes from person to person, a human does the understanding, it is asynchronous, and it sits inside an app people already open. WhatsApp even made guides for people who cannot read or write on how to use voice notes - WhatsApp blog, 2022 - https://blog.whatsapp.com/making-voice-messages-better ; D&AD case study - https://www.dandad.org/work/d-ad-awards-archive/whatsapp-making-texting-truly-inclusive-for-all-indians [S]
  - Lesson used by Unisay: deliver on the helper's own WhatsApp, as audio, no new app for the helper.
- Khatabook / OkCredit (ledger apps, two-sided trust): Khatabook began as a plain ledger "with an SMS feature for every transaction recorded" and claimed 10 million monthly active merchants by Jan 2022; OkCredit sends the customer a free SMS for every entry and a link to see their balance - YourStory, 2021 - https://yourstory.com/2021/08/product-roadmap-fintech-startup-khatabook-10-million-msme-users ; Business Standard, Jan 2022 - https://business-standard.com/article/companies/khatabook-posts-over-rs-1-8-trn-monthly-transactions-across-its-platforms-122011901382_1.html ; Inc42 on OkCredit - https://inc42.com/buzz/tiger-global-lightspeed-lead-67-mn-funding-round-in-okcredit [S] (user numbers are company claims from 2021-22)
  - Lesson: a ledger is trusted when the other side is told about every entry. Unisay's parallel: the helper hears each change and the monthly bill.
- Wispr Flow: one job (dictation that works in every app), then local language. Hinglish model and Android app in 2026; India was 14% of installs between Oct 2025 and Apr 2026, its second-largest market; valued at $2B in Aug 2026 - TechCrunch, May and Aug 2026 - https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/ and https://techcrunch.com/2026/08/17/wispr-raises-280m-at-2b-valuation-as-it-looks-beyond-dictation/ [S]
  - Lesson: voice wins when it is clearly faster than typing and the output is immediately usable.
- Voice services for low-literacy users in India (IVR, no smartphone needed):
  - Avaaj Otalo (Gujarat): 51 farmers over a seven-month pilot; the most used feature was the forum for asking questions and listening to others' questions and answers - Patel et al., CHI 2010 - https://hci.stanford.edu/publications/paper.php?id=144 [S]
  - CGNet Swara (Chhattisgarh): more than 137,000 calls and 2,100 published messages in almost three years; later over 575,000 calls, 6,900 published stories and 287 reported problems solved - Mudliar, Donner and Thies, 2012-13 - https://www.billthies.net/assets/pdf/mudliar13itid.pdf ; Marathe et al., 2015 - https://www.microsoft.com/en-us/research/?p=238187 [S]
  - Gram Vaani's Mobile Vaani (Bihar, Jharkhand): the organisation reports over 100,000 monthly unique users calling over 10,000 times a day (own figure, undated; a 2013 document says 3,000+ calls a day) - https://gramvaani.org/?p=15 ; GSMA case study - https://www.gsma.com/mobilefordevelopment/wp-content/uploads/2016/08/OnionDevs-Mobile-Vaani-Case-Study.pdf [S]
  - Lessons: local language, a missed call or one tap to start, listening first and speaking second, and a human moderator in the loop. Caution from the same research community: women's participation in these voice forums was "almost non-existent" because of phone access and social norms - Vashistha et al., CHI 2019 - https://ictd.cs.washington.edu/docs/papers/2019/vashistha_chi2019_threat.pdf [S]. Most domestic helpers are women, so "the helper needs her own phone" is a real limit to state openly.
- Alexa+ (section 4): after the rebuild around actions, Amazon reports 2 to 3 times more conversations. Lesson: action brings people back.

Common thread: the winners did one narrow job, in the user's own language, inside a habit people already had, with a human or a screen confirming the result. The failures asked people to remember commands and gave nothing durable back.

---

## Numbers safe to say on stage

1. "WhatsApp users send 7 billion voice messages a day." (WhatsApp official blog, March 2022, worldwide.)
2. "WhatsApp has more than 500 million users in India." (Meta's court filing, reported by Reuters, Jan 2025.)
3. "886 million Indians are online, 98% of them use Indian languages, and 1 in 5 already uses voice commands." (IAMAI-Kantar Internet in India 2024.)
4. "A VoiceLabs study found only about 3% of people who try a voice app are still using it in week two." (2017, reported by Fortune; later about 6%.)
5. "Bloomberg reported from Amazon's own documents that in some years 15 to 25% of new Alexa users were gone by the second week, and most people used it for music, timers and lights." (Dec 2021; add "Amazon disputed it" if a judge pushes.)
6. "Speech systems from five big companies made almost twice as many errors for Black speakers as for white speakers: 35% against 19%." (Koenecke et al., PNAS 2020. Use to show accents break recognition.)
7. "India's official survey counts 4.75 million domestic workers (NSS 2004-05), and about 2.9 crore people are registered as domestic and household workers on the Government's e-Shram portal (March 2025)."
8. "Amazon rebuilt Alexa in 2025 to, in its own words, 'take action'." (Amazon / TechCrunch, Feb 2025.)

## Things NOT to claim

- "Up to 50 million domestic workers" (or 20, 80, 90 million): these come from unions, NGOs and commentary. The ILO's 2013 report only says estimates "range from 2.5 million to 90 million". No survey backs the big numbers.
- "Alexa lost $10 billion": it was reported as "on pace to lose" in 2022 from unnamed sources. Amazon never confirmed it. Say "reported".
- "Google removed 17 Assistant features": the removal is confirmed by Google; the count of 17 was not confirmed from Google's own post in this research.
- "Voice search in India is growing 270% a year": that is one data point from Google's 2017-18 report, repeated for years. Not a current rate.
- "50% of all searches are voice" / "50% by 2020": a well-known misquote with no source. Never use.
- "WhatsApp has 700 or 850 million users in India": analytics-firm and blog estimates. Stay with "more than 500 million".
- Any number of WhatsApp voice notes sent in India: none found.
- "Transcription is solved": true-ish only for clean English (OpenAI's own words are "approaches human level ... on English"). For Tamil, the best open model in the 2023 AI4Bharat benchmark still had about 25% word errors, and code-mixed baselines were about 31%. Say "dictation is getting solved; the action after it is not".
- "X% of domestic workers have no payslip / face wage disputes": no reliable number found. Say "surveys in Delhi and Bihar found almost none had a written contract".
- "Unisay gives helpers income proof for loans": there is no evidence a lender accepts it. Say "a record both sides agree on is the first step".
- "Only 2% of Alexa users shop by voice" as a current fact: it is a 2018 report that Amazon disputed, and Amazon now claims Alexa+ triples purchases.
- Any Wispr Flow user count, retention figure or accuracy figure: none verified; the 30% to 5-10% error claim is the company's own.
