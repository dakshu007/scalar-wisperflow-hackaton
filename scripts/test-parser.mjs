// Regression test for the offline parser (src/lib/parser.ts).
// Run: npm run test:parser
// Each case lists, per helper, words that must appear in their English card,
// and helpers that must NOT get a card. The clock is fixed to the finale day
// (Sunday 13 Dec 2026) so results are the same whenever the test runs; a case
// can set its own day with `on`. The demo line is also checked on all 7 weekdays.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const CASES = [
  {
    say: 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.',
    expect: { ramesh: ['no milk', 'Friday to Sunday'], manoj: ['no newspaper', 'Friday to Sunday'], sunita: ['paid leave'], raju: ['iron only', 'uniform'] },
  },
  {
    // Same sentence as speech recognition returns it: no punctuation.
    say: 'Friday to Sunday naanga ooru la irukka maatom so paal vendam paper vendam Sunita akka ku two days paid leave Raju school uniform mattum iron pannunga',
    expect: { ramesh: ['no milk'], manoj: ['no newspaper'], sunita: ['paid leave'], raju: ['iron only'] },
    notLike: { raju: ['leave'] },
  },
  {
    say: 'Kal guests aa rahe hain, Sunita didi 6 roti extra banana. Ramesh bhaiya kal 1 packet extra doodh dena.',
    expect: { sunita: ['6 extra rotis'], ramesh: ['1 extra milk'] },
  },
  {
    say: 'Kal guests aa rahe hain Sunita didi 6 roti extra banana Ramesh bhaiya kal 1 packet extra doodh dena',
    expect: { sunita: ['6 extra rotis'], ramesh: ['1 extra milk'] },
  },
  { say: 'Ramesh bhaiya kal do packet extra doodh dena aur Sunita didi ko 500 advance de do', expect: { ramesh: ['2 extra milk'], sunita: ['₹500 advance'] } },
  { say: 'Give Sunita 500 advance and tell the milkman no milk tomorrow', expect: { sunita: ['₹500 advance'], ramesh: ['no milk'] } },
  { say: 'Naalaiku Ramesh paal vendam Sunita akka ku today leave', expect: { ramesh: ['no milk'], sunita: ['paid leave'] } },
  { say: 'Tomorrow guests are coming Sunita please make 6 extra rotis and Manoj no paper on Sunday', expect: { sunita: ['6 extra rotis'], manoj: ['no newspaper'] } },
  { say: 'Two days paid leave for Sunita.', expect: { sunita: ['paid leave'] } },
  { say: 'Sunita, make 6 extra rotis tomorrow', expect: { sunita: ['6 extra rotis'] } },
  { say: 'Ramessh tomorrow no milk.', expect: { ramesh: ['no milk'] }, clarify: ['Did you mean Ramesh?'] },
  { say: 'Lakshmi ku advance kudukanum.', expect: {}, clarify: ['How much advance for Lakshmi?'] },
  // Kannada-English mix (Bengaluru): naale = tomorrow, haalu = milk, beda = not needed, raje = leave.
  { say: 'Naale haalu beda, paper beda. Sunita ge eradu dina raje.', expect: { ramesh: ['no milk', 'tomorrow'], manoj: ['no newspaper', 'tomorrow'], sunita: ['paid leave'] } },
  { say: 'Naale haalu beda paper beda Sunitage eradu dina raje', expect: { ramesh: ['no milk'], manoj: ['no newspaper'], sunita: ['paid leave'] } },
  { say: 'Raju, school uniform mathra iron maadi', expect: { raju: ['iron only', 'school uniform'] } },
  { say: 'Ramesh ge naale ondu packet jaasti haalu kodi', expect: { ramesh: ['1 extra milk', 'tomorrow'] } },
  // Dates: day after tomorrow, next week, weekend.
  { say: 'Day after tomorrow no milk and Sunita didi ko dhai sau advance de do', expect: { ramesh: ['no milk'], sunita: ['₹250 advance'] }, notLike: { ramesh: ['tomorrow'] } },
  { on: '2026-12-09', say: 'Next week naanga ooru la irukka maatom, paal vendam', expect: { ramesh: ['no milk', 'from Monday to Sunday'] } },
  { on: '2026-12-09', say: 'This weekend no paper', expect: { manoj: ['no newspaper', 'Saturday and Sunday'] } },
  // Spoken amounts.
  { say: 'Sunita ko paanch hazaar advance de do', expect: { sunita: ['₹5000 advance'] } },
  { say: 'Give Lakshmi fifteen hundred advance', expect: { lakshmi: ['₹1500 advance'] } },
  { say: 'Lakshmi ku ainooru advance kudunga', expect: { lakshmi: ['₹500 advance'] } },

  // Thank-you by voice (11 Dec): a plain thanks uses the ready-made note; thanks with a job attached stays an instruction.
  { say: 'Say thank you to Sunita', expect: { sunita: ['thank you for your work'] } },
  { say: 'Sunita ku thanks sollu', expect: { sunita: ['thank you for your work'] } },
  { say: 'Lakshmi ko thank you bolo', expect: { lakshmi: ['thank you for your work'] } },
  { say: 'Thanks Sunita. Ramesh, no milk tomorrow', expect: { sunita: ['thank you for your work'], ramesh: ['no milk needed tomorrow'] } },
  { say: 'Sunita, thanks, no need to come tomorrow', expect: { sunita: ['no need to come tomorrow'] } },

  // ---- Found by the 8 Dec roast: each of these used to come out wrong. Today is Sunday 13 Dec. ----
  // The instruction comes before the item word.
  { say: 'No milk tomorrow', expect: { ramesh: ['no milk needed tomorrow'] } },
  { say: 'No paper tomorrow', expect: { manoj: ['no newspaper needed tomorrow'] } },
  { say: "We don't need milk tomorrow", expect: { ramesh: ['no milk needed tomorrow'] } },
  { say: 'Stop milk from Friday to Sunday', expect: { ramesh: ['no milk needed from Friday to Sunday'] } },
  { say: 'Two extra packets of milk tomorrow', expect: { ramesh: ['2 extra milk tomorrow'] } },
  { say: 'Kal guests aa rahe hain, 6 roti extra.', expect: { sunita: ['6 extra rotis tomorrow'] } },
  { say: 'Make 3 extra rotis tomorrow', expect: { sunita: ['3 extra rotis tomorrow'] } },
  { say: 'Do din doodh mat dena', expect: { ramesh: ['no milk needed tomorrow and Tuesday'] } },
  { say: 'No milk and no paper tomorrow', expect: { ramesh: ['no milk needed tomorrow'], manoj: ['no newspaper needed tomorrow'] } },
  { say: 'No milk, no paper from Friday to Sunday', expect: { ramesh: ['no milk needed from Friday to Sunday'], manoj: ['no newspaper needed from Friday to Sunday'] } },
  // Two people, one instruction.
  { say: 'Sunita and Lakshmi both leave tomorrow', expect: { sunita: ['paid leave tomorrow'], lakshmi: ['paid leave tomorrow'] } },
  { say: 'Give Sunita and Lakshmi 500 advance each', expect: { sunita: ['₹500 advance'], lakshmi: ['₹500 advance'] } },
  { say: 'Tell the cook and the maid not to come tomorrow', expect: { sunita: ['no need to come tomorrow'], lakshmi: ['no need to come tomorrow'] } },
  // One person, two instructions.
  { say: 'Sunita leave tomorrow. Sunita 500 advance.', expect: { sunita: ['paid leave tomorrow', '₹500 advance'] }, noQuestions: true },
  { say: 'Sunita 2 days leave and 500 advance', expect: { sunita: ['paid leave tomorrow and Tuesday', '₹500 advance'] } },
  { say: 'Ramesh, Monday 2 extra packets, Tuesday no milk', expect: { ramesh: ['2 extra milk tomorrow', 'o milk needed on Tuesday'] } },
  { say: 'Sunita ko kal 6 roti extra aur 500 advance', expect: { sunita: ['6 extra rotis tomorrow', '₹500 advance'] } },
  // Everyday verbs and negatives are not leave or "do not come".
  { say: 'Ramesh, leave the milk packets outside the door tomorrow', expect: { ramesh: ['outside the door'] }, notLike: { ramesh: ['paid leave', 'no milk', 'Leave noted'] } },
  { say: 'Sunita, leave the keys with the watchman', expect: { sunita: ['keys'] }, notLike: { sunita: ['paid leave'] } },
  { say: "Sunita, don't add too much salt", expect: { sunita: ['salt'] }, notLike: { sunita: ['no need to come'] } },
  { say: 'Sunita, no onion in the sabzi today', expect: { sunita: ['onion'] }, notLike: { sunita: ['no need to come'] } },
  { say: "Lakshmi, don't forget to clean the balcony", expect: { lakshmi: ['balcony'] }, notLike: { lakshmi: ['no need to come'] } },
  // Paid or unpaid, the way it was said.
  { say: 'Sunita 2 days leave, no salary cut', expect: { sunita: ['paid leave'] } },
  { say: 'Sunita ku naalaiku leave, salary cut illa', expect: { sunita: ['paid leave tomorrow'] } },
  { say: 'Sunita leave tomorrow, cut salary', expect: { sunita: ['eave noted tomorrow'] }, notLike: { sunita: ['paid leave'] } },
  { say: 'Sunita didi kal chutti pe hai, paise katenge', expect: { sunita: ['eave noted tomorrow'] }, notLike: { sunita: ['paid leave'] } },
  // Saying no to leave must never grant leave.
  { say: "Don't give leave to Sunita tomorrow", expect: { sunita: ['leave'] }, notLike: { sunita: ['you have paid leave', 'eave noted'] } },
  { say: 'Sunita ko chutti mat dena', expect: { sunita: ['chutti'] }, notLike: { sunita: ['you have paid leave', 'eave noted'] } },
  // Dates.
  { say: 'Ramesh no milk from tomorrow to Friday', expect: { ramesh: ['no milk needed from tomorrow to Friday'] } },
  { say: 'Paper vendam till Wednesday', expect: { manoj: ['no newspaper needed from tomorrow to Wednesday'] } },
  { say: 'Ramesh no milk on Saturday and Sunday', expect: { ramesh: ['no milk needed on Saturday and Sunday'] } },
  { say: 'Shukravara inda bhanuvara haalu beda', expect: { ramesh: ['no milk needed from Friday to Sunday'] } },
  { say: 'Give Sunita leave on the 15th', expect: { sunita: ['paid leave on Tuesday'] } },
  { say: 'Sunita leave on 22nd December', expect: { sunita: ['paid leave on Tuesday 22'] } },
  { say: 'Ramesh no milk for the next 2 weeks', expect: { ramesh: ['no milk needed from tomorrow to Sunday 27'] } },
  { say: 'Sunita leave for 10 days', expect: { sunita: ['paid leave from tomorrow to Wednesday 23'] } },
  { say: 'Raju, I gave 10 clothes yesterday', expect: { raju: ['10 clothes given'] }, notLike: { raju: ['today', 'tomorrow'] } },
  { say: 'Sunita, sun, kal chutti hai', expect: { sunita: ['paid leave tomorrow'] } },
  // Money is never guessed.
  { say: 'Lakshmi ku rendu aayiram advance kudunga', expect: { lakshmi: ['₹2000 advance'] } },
  { say: 'Lakshmi ge eradu saavira advance kodi', expect: { lakshmi: ['₹2000 advance'] } },
  { say: 'Give Lakshmi thirty five hundred advance', expect: { lakshmi: ['₹3500 advance'] } },
  { say: 'Give Sunita forty five thousand advance', expect: { sunita: ['₹45000 advance'] } },
  { say: 'Give Lakshmi three hundred and twenty advance', expect: { lakshmi: ['₹320 advance'] } },
  { say: 'Sunita ko paanch sau pachas advance', expect: { sunita: ['₹550 advance'] } },
  { say: 'Give Lakshmi an advance, please do so today', expect: {}, clarify: ['How much advance for Lakshmi?'] },
  { say: "Sunita's number is 9876543210, give her advance", expect: {}, clarify: ['How much advance for Sunita?'] },
  { say: 'Lakshmi 15th leave, 500 advance', expect: { lakshmi: ['paid leave on Tuesday', '₹500 advance'] } },
  // A time or a head-count is not a quantity.
  { say: 'Sunita, come at 7 tomorrow and make 2 extra rotis', expect: { sunita: ['2 extra rotis tomorrow'] } },
  { say: 'Sunita didi kal 8 baje aana aur khana banana', expect: { sunita: ['8 baje'] }, notLike: { sunita: ['extra'] } },
  { say: 'Raju, please do the ironing of clothes today', expect: { raju: ['ironing'] }, notLike: { raju: ['clothes given'] } },
  // A word like "clothes" or "milk" inside someone's chore is not a message for another person.
  { say: 'Lakshmi, wash the clothes tomorrow', expect: { lakshmi: ['wash the clothes tomorrow'] } },
  { say: 'Sunita, boil the milk and keep it in the fridge', expect: { sunita: ['boil the milk and keep it in the fridge'] } },
  // Notes don't repeat the name; common spellings of a name are the same person.
  { say: 'Raju took 8 shirts today', expect: { raju: ['took 8 shirts today'] }, notLike: { raju: ['raju'] } },
  { say: 'Laxmi 500 advance', expect: { lakshmi: ['₹500 advance'] }, noQuestions: true },
  { say: 'Sunitha tomorrow leave', expect: { sunita: ['paid leave tomorrow'] }, noQuestions: true },
  // Found by the walkthrough review.
  { say: 'Sunita leave from 20 to 22', expect: { sunita: ['paid leave from Sunday to Tuesday 22'] } },
  { say: 'Sunita leave from 20th to 22nd', expect: { sunita: ['paid leave from Sunday to Tuesday 22'] } },
  { say: 'cancel Sunita leave tomorrow', expect: { sunita: ['leave'] }, notLike: { sunita: ['you have paid leave', 'eave noted'] } },
  { say: 'Lakshmi 2000 advance and leave tomorrow', expect: { lakshmi: ['₹2000 advance', 'paid leave tomorrow'] } },
  { say: 'Ramesh 3 packets tomorrow', expect: { ramesh: ['3 packets tomorrow'] }, notLike: { ramesh: ['ramesh'] } },
  { say: 'Everyone, we are away next week', expect: { sunita: ['no need to come from tomorrow to Sunday'], lakshmi: ['no need to come'], raju: ['no clothes needed'], ramesh: ['no milk needed from tomorrow to Sunday'], manoj: ['no newspaper needed'] }, noQuestions: true },
  { say: 'Everyone take leave tomorrow', expect: { sunita: ['paid leave tomorrow'], lakshmi: ['paid leave tomorrow'], raju: ['no clothes needed tomorrow'], ramesh: ['no milk needed tomorrow'], manoj: ['no newspaper needed tomorrow'] }, noQuestions: true },
  { say: 'Lakshmi unpaid leave tomorrow', expect: { lakshmi: ['eave noted tomorrow - unpaid'] } },
  // Spoken in Hindi or Tamil script: at least ask who it is for, never silence.
  // Since 10 Dec, a name in Hindi script is matched by its sound: सुनीता is Sunita.
  { say: 'सुनीता दीदी को कल छुट्टी है', expect: { sunita: ['paid leave tomorrow'] }, noQuestions: true },
]

// "name role language pay [phone]" per person. "?" means the language was not said and must be asked.
const PEOPLE = [
  { say: 'Sunita is my cook, she speaks Bengali, salary 6000. Ramesh is the milkman, Hindi, two packets a day at 30 rupees each.', people: ['Sunita cook bn 6000', 'Ramesh milkman hi 2x30'] },
  { say: 'Sunita is my cook she speaks Bengali salary 6000 Ramesh is the milkman Hindi two packets a day Raju is our press wala he speaks Odia', people: ['Sunita cook bn 6000', 'Ramesh milkman hi 2x30', 'Raju press or 10'] },
  { say: 'Add Kamala as maid, Kannada, 4500 a month', people: ['Kamala maid kn 4500'] },
  // Quoted in the finale playbook (13 Dec eve) as a sentence a mentor may try.
  { say: 'Priya is my maid, she speaks Kannada, salary 4000', people: ['Priya maid kn 4000'] },
  { say: 'My cook is Sunita and my driver is Arjun', people: ['Sunita cook ? 5000', 'Arjun driver ? 5000'] },
  { say: 'Add a driver named Arjun, he speaks Telugu, fifteen thousand a month, his number is 98765 43210', people: ['Arjun driver te 15000 9876543210'] },
  { say: 'Lakshmi akka is our maid, Tamil, salary paanch hazaar', people: ['Lakshmi maid ta 5000'] },
  { say: 'Manoj brings the newspaper, he speaks Telugu, 8 rupees per paper', people: ['Manoj paper te 1x8'] },
  { say: 'cook Sunita Bengali 6000, maid Kamala Kannada 4500', people: ['Sunita cook bn 6000', 'Kamala maid kn 4500'] },
  { say: 'sunita is my cook and she speaks bengali', people: ['Sunita cook bn 5000'] },
  { say: 'Our cook comes at 8 in the morning', people: [] },
  { say: 'Sunita is my cook and Kamala is my maid, both speak Hindi, 6000 each', people: ['Sunita cook hi 6000', 'Kamala maid hi 6000'] },
  { say: 'Reena does the house keeping, she speaks Hindi, salary 5000', people: ['Reena maid hi 5000'] },
  { say: 'Reena is my housekeeper and she speaks Tamil', people: ['Reena maid ta 5000'] },
  // Custom jobs by voice: the job keeps its own name and gets an emoji.
  { say: 'Mani is my gardener, he speaks Tamil, salary 2000', people: ['Mani other ta 2000 Gardener 🌱'] },
  { say: 'Add a watchman named Bahadur, Hindi, 9000 a month', people: ['Bahadur other hi 9000 Watchman 💂'] },
  { say: 'Our nanny is Mary and she speaks English', people: ['Mary other en 5000 Nanny 👶'] },
  { say: 'Kiran is our tutor, English, 3000 a month. Mani is the gardener, Tamil.', people: ['Kiran other en 3000 Tutor 📚', 'Mani other ta 5000 Gardener 🌱'] },
  { say: 'Gopal is my helper, Hindi', people: ['Gopal other hi 5000'] },
  // Off-script, 12 Dec.
  { say: 'My new driver is Suresh, he speaks Kannada, salary 15000', people: ['Suresh driver kn 15000'] },
  { say: 'Suresh, our new driver, speaks Kannada', people: ['Suresh driver kn 5000'] },
  { say: 'My mother will cook today, she speaks Hindi', people: [] },
  { say: "Rahul, our driver's son, is sick", people: [] },
  { say: 'Ravi, the watchman, will collect the milk', people: [] },
]
const INTENT = [
  ['Kamala is our new maid, she speaks Kannada', true],
  ['Add a driver named Arjun', true],
  ['Add one more person', true],
  ['Sunita, make 6 extra rotis tomorrow', false],
  ['Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam', false],
  ['Give Sunita 500 advance and tell the milkman no milk tomorrow', false],
  ['Sunita is my cook, give her two days leave', false],
  // Found by the roast: "add" plus an item word is an instruction, not a new person.
  ['Add 2 extra milk packets tomorrow', false],
  ['Add paper on Sunday', false],
  ['Add 500 advance for the maid', false],
  ['New guests, 6 people coming tomorrow, make extra rotis', false],
  ['Mom is the cook today so Sunita take leave', false],
  ['My new driver is Suresh, he speaks Kannada, salary 15000', true],
]

// ---- Found by the 10 Dec judge pass. Today is Sunday 13 Dec unless a case says otherwise. ----
const JUDGE = [
  // "X and Y" share one "stop"; "on Friday for three days" is three days from Friday.
  { say: 'We are going to Ooty on Friday for three days, stop milk and paper', expect: { ramesh: ['no milk needed from Friday to Sunday'], manoj: ['no newspaper needed from Friday to Sunday'] } },
  { say: 'Stop milk and paper tomorrow', expect: { ramesh: ['no milk needed tomorrow'], manoj: ['no newspaper needed tomorrow'] } },
  // "but" starts a new instruction: Sunita must come, she does not get Lakshmi's leave.
  { say: 'Lakshmi ku naalaiku leave, but Sunita vara venum', expect: { lakshmi: ['paid leave tomorrow'], sunita: ['vara venum'] }, notLike: { sunita: ['leave'] } },
  { say: 'Lakshmi leave tomorrow but Sunita should come', expect: { lakshmi: ['paid leave tomorrow'], sunita: ['should come'] }, notLike: { sunita: ['leave'] } },
  // Changing your mind takes the last instruction back.
  { say: 'Cancel the milk for tomorrow, actually no, keep it', expect: {}, noQuestions: true },
  { say: 'Sunita leave tomorrow, no milk tomorrow, actually forget that', expect: { sunita: ['paid leave tomorrow'] }, noQuestions: true },
  { say: 'No milk tomorrow. Sorry, ignore that. No paper tomorrow', expect: { manoj: ['no newspaper needed tomorrow'] }, noQuestions: true },
  { say: 'Ramesh, keep the milk at the door tomorrow', expect: { ramesh: ['keep the milk at the door'] } },
  // "Everyone" with something we have no template for: a note to everyone, not "Who is this for?".
  { say: 'Everyone, Diwali bonus 1000 each', expect: { sunita: ['iwali bonus 1000 each'], ramesh: ['iwali bonus'], raju: ['iwali bonus'], lakshmi: ['iwali bonus'], manoj: ['iwali bonus'] }, noQuestions: true },
]
JUDGE.push(
  // Round 2.
  { say: "Sunita's leave is cancelled, she will come tomorrow", expect: { sunita: ['come tomorrow'] }, notLike: { sunita: ['paid leave'] } },
  { on: '2026-12-09', say: 'Sunita and Lakshmi, we are away next week so take leave', expect: { sunita: ['paid leave from Monday to Sunday'], lakshmi: ['paid leave from Monday to Sunday'] }, notLike: { sunita: ['no need to come', 'tomorrow'], lakshmi: ['no need to come', 'tomorrow'] } },
  { on: '2026-12-09', say: 'Paper stop from next month', expect: { manoj: ['no newspaper needed from Friday 1 to Sunday 31'] } },
  { say: 'We are back on Monday, resume milk and paper', expect: { ramesh: ['resume'], manoj: ['resume'] } },
)
JUDGE.push(
  // Round 3 (all 33 negatives).
  { on: '2026-12-09', say: 'Every Sunday no paper', expect: { manoj: ['no newspaper needed', 'Sunday 27'] } },
  { say: 'Sunita is sick so Lakshmi will cook tomorrow', expect: { sunita: ['paid leave tomorrow'], lakshmi: ['will cook tomorrow'] }, notLike: { lakshmi: ['leave', 'sick'] } },
  // Names spoken in Tamil, Hindi or Kannada script.
  { say: 'சுனிதா நாளைக்கு லீவு', expect: { sunita: ['paid leave tomorrow'] }, noQuestions: true },
  { say: 'सुनीता को कल छुट्टी', expect: { sunita: ['paid leave tomorrow'] }, noQuestions: true },
  { say: 'ರಮೇಶ ನಾಳೆ ಹಾಲು ಬೇಡ', expect: { ramesh: ['no milk needed tomorrow'] } },
  // Day ranges said the Tamil and Hindi way.
  { on: '2026-12-09', say: 'Naanga 20 la irundhu 27 varai ooru la irukka maatom, paal vendam', expect: { ramesh: ['no milk needed from Sunday 20 to Sunday 27'] } },
  { on: '2026-12-09', say: 'Hum 20 se 27 tak bahar hain, doodh mat dena', expect: { ramesh: ['no milk needed from Sunday 20 to Sunday 27'] } },
  // Clothes words in the helper's own script.
  { say: 'Raju, school uniform mattum iron pannunga', expect: { raju: ['iron only the school uniform'] }, nativeHas: { raju: ['ସ୍କୁଲ ୟୁନିଫର୍ମ'] } },
)
CASES.push(...JUDGE)

// ---- Off-script, 12 Dec: sentences nobody rehearsed, the way a mentor would try the app. Today is Sunday 13 Dec. ----
const ALL5 = (words) => Object.fromEntries(['sunita', 'lakshmi', 'raju', 'ramesh', 'manoj'].map((id) => [id, words]))
CASES.push(
  // "This weekend" said on a Sunday is the coming Saturday and Sunday, not today.
  { say: 'We are going to Mysore this weekend, so no milk and no newspaper on Saturday and Sunday', expect: { ramesh: ['no milk needed', 'Saturday', 'Sunday'], manoj: ['no newspaper needed', 'Saturday', 'Sunday'] }, notLike: { ramesh: ['today'], manoj: ['today'] } },
  { say: 'This weekend no milk', expect: { ramesh: ['no milk needed on Saturday and Sunday'] }, notLike: { ramesh: ['today'] } },
  { on: '2026-12-09', say: 'This weekend no milk', expect: { ramesh: ['no milk needed', 'Saturday', 'Sunday'] }, notLike: { ramesh: ['today', '20'] } },
  // A part of the sentence with no day of its own keeps the day already said.
  { say: 'No need to come on Christmas, all of you take a holiday', expect: ALL5(['25']), notLike: ALL5(['tomorrow']) },
  { say: 'Sunita is sick today so she will not come', expect: { sunita: ['paid leave today'] }, notLike: { sunita: ['tomorrow'] } },
  { say: 'Sunita didi aaj khana mat banao, hum bahar ja rahe hain', expect: { sunita: ['today'] }, notLike: { sunita: ['tomorrow'] } },
  // "Did not come" and "won't come" are leave on that day.
  { say: "Lakshmi didn't come today", expect: { lakshmi: ['leave today'] }, notLike: { lakshmi: ['tomorrow', "didn't"] } },
  { say: 'Lakshmi did not come yesterday', expect: { lakshmi: ['leave on Saturday 12'] }, notLike: { lakshmi: ['tomorrow'] } },
  { say: "Sunita won't come tomorrow", expect: { sunita: ['leave tomorrow'] } },
  { say: "Sunita please don't come tomorrow", expect: { sunita: ['no need to come tomorrow'] } },
  { say: 'Lakshmi can take Saturday off', expect: { lakshmi: ['paid leave', 'Saturday'] } },
  { say: "Cancel Sunita's leave tomorrow", expect: { sunita: ['cancelled', 'come as usual'] }, notLike: { sunita: ['you have paid leave', 'eave noted'] } },
  // Money to pay is a payment, never "extra clothes".
  { say: 'Pay Raju 300 for the extra ironing', expect: { raju: ['₹300', 'extra ironing'] }, notLike: { raju: ['extra clothes', 'clothes given', 'Pay Raju'] } },
  { say: 'Give Sunita 200 rupees for the vegetables', expect: { sunita: ['₹200', 'vegetables'] }, notLike: { sunita: ['advance', 'extra'] } },
  // Two people in one sentence: each gets only her own part.
  { say: 'Sunita make paneer tomorrow and Lakshmi mop the floor twice', expect: { sunita: ['paneer'], lakshmi: ['mop the floor twice'] }, notLike: { sunita: ['mop', 'tomorrow and'], lakshmi: ['paneer'] } },
  // The note speaks to her, not about her.
  { say: 'Can Lakshmi come early tomorrow at 7 am', expect: { lakshmi: ['come early', '7 am'] }, notLike: { lakshmi: ['Lakshmi come', 'can Lakshmi'] } },
  { say: 'Lakshmi needs to clean the balcony and the fans tomorrow', expect: { lakshmi: ['clean the balcony', 'fans'] }, notLike: { lakshmi: ['needs to'] } },
  { say: 'Remind Lakshmi to water the plants', expect: { lakshmi: ['water the plants'] }, notLike: { lakshmi: ['emind', 'Lakshmi to'] } },
  // A second review on 12 Dec: the new rules must fire only on the helper herself.
  // "Off" is a day off only when it is hers: never a light, a tap, a button or sandals.
  { say: 'Sunita, kitchen light off pannidunga', expect: { sunita: ['light off'] }, notLike: { sunita: ['leave', 'no need'] } },
  { say: 'Lakshmi, bathroom tap off pannunga after washing', expect: { lakshmi: ['tap off'] }, notLike: { lakshmi: ['leave', 'no need'] } },
  { say: 'Sunita, gas off karna mat bhoolna', expect: { sunita: ['gas off'] }, notLike: { sunita: ['leave', 'no need'] } },
  { say: 'Sunita, water supply off tomorrow, store water today', expect: { sunita: ['store water'] }, notLike: { sunita: ['leave', 'no need'] } },
  { say: 'Sunita, kids have school off tomorrow, make lunch for them', expect: { sunita: ['lunch'] }, notLike: { sunita: ['leave', 'no need'] } },
  { say: 'Raju, the shirt button came off, please stitch it', expect: { raju: ['stitch'] }, notLike: { raju: ['no clothes'] } },
  { say: 'Lakshmi, take off your sandals outside', expect: { lakshmi: ['sandals'] }, notLike: { lakshmi: ['leave', 'no need'] } },
  { say: 'Sunita is off tomorrow', expect: { sunita: ['leave tomorrow'] } },
  // "Won't come" about someone or something else is not her leave.
  { say: "Sunita, the vegetable vendor won't come tomorrow, buy today", expect: { sunita: ['vendor'] }, notLike: { sunita: ['leave', 'no need'] } },
  { say: "Sunita, the gas cylinder didn't come, use the induction stove", expect: { sunita: ['induction'] }, notLike: { sunita: ['leave', 'no need'] } },
  { say: "Lakshmi, my mother can't come tomorrow so please stay a little longer", expect: { lakshmi: ['stay a little longer'] }, notLike: { lakshmi: ['leave', 'no need'] } },
  { say: "Manoj, the paper didn't come today", expect: { manoj: ["didn't come"] }, notLike: { manoj: ['not needed', 'no newspaper needed'] } },
  { say: "Ramesh milk didn't come today", expect: { ramesh: ["didn't come"] }, notLike: { ramesh: ['no milk needed'] } },
  // "Don't cook" one thing is a cooking note, not a day off.
  { say: "Sunita, don't cook with too much oil", expect: { sunita: ['oil'] }, notLike: { sunita: ['no need to come'] } },
  { say: "Sunita, don't cook rice, make chapati tomorrow", expect: { sunita: ['chapati'] }, notLike: { sunita: ['no need to come'] } },
  { say: 'Sunita no food for me tomorrow', expect: { sunita: ['food for me'] }, notLike: { sunita: ['no need to come'] } },
  { say: 'Sunita, no dinner tomorrow, we are eating out', expect: { sunita: ['dinner'] }, notLike: { sunita: ['no need to come'] } },
  { say: 'Sunita no cooking tomorrow', expect: { sunita: ['no need to come tomorrow'] } },
  // "Travelling" alone does not send the helper home.
  { say: 'Lakshmi, we are travelling tomorrow, come and collect the keys', expect: { lakshmi: ['keys'] }, notLike: { lakshmi: ['no need to come'] } },
  { say: 'Sunita, my son is travelling to Delhi tomorrow, pack lunch for him', expect: { sunita: ['pack lunch'] }, notLike: { sunita: ['no need to come'] } },
  // A part with no day of its own does not borrow a later part's day.
  { say: 'Ramesh, 2 extra packets, no milk on Friday', expect: { ramesh: ['2 extra milk tomorrow', 'No milk needed on Friday'] } },
  { say: 'Sunita, make 5 extra rotis, and take leave on Friday', expect: { sunita: ['rotis tomorrow', 'leave on Friday'] } },
  // "Sunita also" after a note gives Sunita the same note.
  { say: 'Lakshmi please come early tomorrow, Sunita also', expect: { lakshmi: ['come early'], sunita: ['come early'] } },
  // Past words elsewhere do not move a coming day into the past.
  { say: 'Lakshmi came late, leave on the 10th', expect: { lakshmi: ['leave on Sunday 10'] }, notLike: { lakshmi: ['Thursday'] } },
  // "Today is Sunday" is today.
  { say: 'Today is Sunday so no milk', expect: { ramesh: ['no milk needed today'] }, notLike: { ramesh: ['20'] } },
  { say: "Lakshmi, it's Sunday, take the day off", expect: { lakshmi: ['leave today'] } },
  // "How many" with a number said is an instruction, not a question.
  { say: 'How many clothes Raju, I gave 20 today', expect: { raju: ['20'] } },
  // A complaint next to a real "no milk" keeps the day off the bill.
  { say: 'Ramesh, the milk quality is bad, no milk from tomorrow', expect: { ramesh: ['no milk needed'] } },
  { say: 'Ramesh, stop milk tomorrow, price is too high', expect: { ramesh: ['no milk needed tomorrow'] } },
  { say: 'Ramesh, no milk tomorrow, leave the bill at the door', expect: { ramesh: ['no milk needed tomorrow'] } },
  { say: 'Manoj, no paper tomorrow, keep the bill ready', expect: { manoj: ['no newspaper needed tomorrow'] } },
  { say: "Manoj, please don't throw the paper in the balcony", expect: { manoj: ['balcony'] }, notLike: { manoj: ['no newspaper needed'] } },
  // Grams are not rupees, and the words after the amount keep their space.
  { say: 'Sunita, add 100 grams more paneer', expect: { sunita: ['100 grams'] }, notLike: { sunita: ['₹'] } },
  { say: 'Sunita, give 500 to the watchman', expect: { sunita: ['₹500 to the watchman'] } },
  { say: 'Sunita, add 100 to her salary from January', expect: { sunita: ['₹100', 'from January'] } },
  // Tidy words.
  { say: 'Mom will cook today, Sunita no need to come', expect: { sunita: ['no need to come today'] }, notLike: { sunita: ['today No', 'today no need to come today'] } },
  { say: 'Sunita, come today evening also', expect: { sunita: ['also'] } },
)

// Thinking past the sentence: who was forgotten while the family is away, and what the bills change by.
// `notice` lists the helpers offered as a suggestion (in household order), with words the offer must have.
const DEMO_P = 'Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.'
const NOTICE = [
  { say: DEMO_P, notice: { lakshmi: ['paid leave', "You're away from Friday to Sunday. Lakshmi wasn't mentioned."] }, impact: { people: 4, languages: 4, saved: 204 } },
  { say: 'Friday to Sunday naanga ooru la irukka maatom so paal vendam paper vendam Sunita akka ku two days paid leave Raju school uniform mattum iron pannunga', notice: { lakshmi: ['paid leave'] }, impact: { saved: 204 } },
  { say: 'We are away from Friday to Sunday, no milk', notice: { sunita: ['paid leave'], raju: ['no clothes'], lakshmi: ['paid leave'], manoj: ['no paper'] }, impact: { people: 1, saved: 180 } },
  { say: "We'll be out of town next week. Sunita, come on Monday to clean the fridge", on: '2026-12-09', notice: { ramesh: ['no milk'], raju: ['no clothes'], lakshmi: ['paid leave'], manoj: ['no paper'] } },
  { say: 'Naale naavu oorige hogthivi, haalu beda', notice: { sunita: ['paid leave'], raju: [], lakshmi: [], manoj: ['no paper'] } },
  { say: 'Hum kal se teen din ghar pe nahi hain, doodh mat dena', notice: { sunita: [], raju: [], lakshmi: [], manoj: [] } },
  { say: 'From the 20th we are on vacation till the 27th', notice: { sunita: ['from Sunday to Sunday 27'], ramesh: ['no milk'], raju: [], lakshmi: [], manoj: [] }, impact: { people: 0 } },
  // Guests: the cook is told.
  { say: 'Guests are coming tomorrow, 10 people', notice: { sunita: ['Guests are coming tomorrow', '10 people'] } },
  { say: 'Kal 6 log aa rahe hain', notice: { sunita: ['Guests are coming tomorrow', '6 people'] } },
  { say: 'Kal guests aa rahe hain, Sunita didi 6 roti extra banana', notice: {} },
  // Pay changes and cancelled leave become one-tap changes.
  { say: 'Increase Sunita salary to 7000', notice: { sunita: ['salary', '₹7,000'] } },
  { say: 'Milk rate is 32 rupees from tomorrow', notice: { ramesh: ['₹32'] } },
  { say: 'Cancel Sunita leave tomorrow', withLeave: 'sunita', notice: { sunita: ['remove it', 'leave tomorrow'] } },
  { say: 'Cancel Sunita leave tomorrow', notice: {} },
  // Not "the family is away": nothing is suggested.
  { say: 'Ramesh, keep the milk packets away from the sun', notice: {} },
  { say: 'Sunita 2 days leave and 500 advance', notice: {}, impact: { people: 1, saved: 0, advance: 500 } },
  { say: 'Everyone, we are away next week', notice: {} },
  { say: 'We are away', notice: {} },
  // Money: extras add, unpaid leave saves, paid leave changes nothing.
  { say: 'Two extra packets of milk tomorrow', notice: {}, impact: { saved: 0, added: 60 } },
  { say: 'Sunita 2 days unpaid leave', notice: {}, impact: { saved: 387 } },
  { say: 'No milk, no paper from Friday to Sunday', notice: {}, impact: { people: 2, languages: 2, saved: 204 } },
]

// Ask your home: questions are answered from the household's own data and never sent to a helper.
// `kind` is the kind of answer (null = not a question, so it stays an instruction); `has` = words the answer must contain.
const ASK = [
  { say: 'How much do I owe Sunita this month?', kind: 'bill', has: ["Sunita's bill for December is ₹"] },
  // Today at home (10 Dec, evening): one spoken summary of the day, worked out on the phone.
  { say: 'What is happening at home today?', kind: 'brief', has: ['Today:', 'To buy:', 'Month-end bills'] },
  { say: 'Today at home', kind: 'brief', has: ['Today:'] },
  { say: "Give me today's brief", kind: 'brief', has: ['Today:'] },
  { say: 'What do I need to know today?', kind: 'brief', has: ['Today:'] },
  { say: 'Indraikku veetla enna nadakkudhu?', kind: 'brief', has: ['Today:'] },
  { say: 'Sunita ka bill kitna hai?', kind: 'bill', has: ["Sunita's bill"] },
  { say: "What are this month's bills?", kind: 'bill', has: ['December bills: Sunita ₹', 'Total ₹'] },
  { say: "What's the milkman's bill?", kind: 'bill', has: ["Ramesh's bill"] },
  { say: 'Who is on leave tomorrow?', kind: 'day', has: ['Tomorrow:'] },
  { say: 'Is Sunita coming tomorrow?', kind: 'day', has: ['Tomorrow: Sunita is coming as usual.'] },
  { say: "What's on the shopping list?", kind: 'shopping', has: ['Coriander'] },
  { say: 'Did Sunita hear my message?', kind: 'heard', has: ['Sunita'] },
  { say: 'Who will cook tomorrow?', kind: 'help', has: ['I can answer'] },
  // Round 3: instructions and messages are never swallowed as questions.
  { say: 'What a day, no milk tomorrow', kind: null },
  { say: 'Sunita, what is happening at home today?', kind: null },
  { say: 'Give Sunita a brief about the guests tomorrow', kind: null },
  { say: 'Give the cook a quick brief about dinner', kind: null },
  { say: 'Are you coming tomorrow Sunita?', kind: null },
  { say: 'Who is coming tomorrow?', kind: 'day', has: ['Tomorrow'] },
  // Round 2.
  { say: 'Who heard my last message?', kind: 'heard', has: ['Your last note'] },
  { say: 'Did everyone hear my message?', kind: 'heard', has: ['Your last note'] },
  { say: 'What did I tell Sunita yesterday?', kind: 'said', has: ['Sunita'] },
  { say: 'What did I tell Ramesh?', kind: 'said', has: ['Your last note to Ramesh'] },
  { say: 'How many days did Sunita take leave this month?', kind: 'leave', has: ['Sunita', 'December'] },
  { say: 'How much advance did I give Lakshmi?', kind: 'advance', has: ['Lakshmi', '₹300'] },
  { say: 'Lakshmi ku evlo kudukanum?', kind: 'bill', has: ["Lakshmi's bill"] },
  { say: 'Is anyone on leave this week?', kind: 'day', has: [' to '] },
  // Quoted in the finale playbook (13 Dec eve).
  { say: 'Who is on leave this week?', kind: 'day', has: [' to '] },
  { say: 'What do I owe everyone?', kind: 'bill', has: ['₹'] },
  // Off-script, 12 Dec.
  { say: 'How many days did Raju work this month?', kind: 'worked', has: ['Raju', 'December'] },
  { say: 'How many days has Lakshmi worked this month?', kind: 'worked', has: ['Lakshmi', 'December'] },
  // Messages for a helper stay messages.
  { say: 'Sunita, what time will you come tomorrow?', kind: null },
  { say: 'Can you tell Ramesh no milk tomorrow?', kind: null },
  { say: 'Sunita make 6 extra rotis tomorrow', kind: null },
  { say: 'Give Sunita 500 advance', kind: null },
  { say: DEMO_P, kind: null },
  { say: 'Ramesh bhaiya kal do packet extra doodh dena', kind: null },
]

// Custom jobs (10 Dec): a job the family made up is a way to name that person, like the built-in ones.
const MANI = { id: 'mani', name: 'Mani', role: 'other', job: { label: 'Gardener', emoji: '🌱' }, lang: 'ta', pay: { kind: 'monthly', amount: 2000 }, color: '#CFF5DC' }
const BABU = { id: 'babu', name: 'Babu', role: 'other', job: { label: 'Water can', emoji: '💧' }, lang: 'kn', pay: { kind: 'perItem', rate: 40, unit: 'cans' }, color: '#C9E4FF' }
const DOGGY = { id: 'doggy', name: 'Vinod', role: 'other', job: { label: 'Dog walker', emoji: '🐕' }, lang: 'hi', pay: { kind: 'monthly', amount: 1500 }, color: '#FFE2B8' }
const JOB_A = { id: 'joba', name: 'Arun', role: 'other', job: { label: 'A', emoji: '⭐' }, lang: 'en', pay: { kind: 'monthly', amount: 1000 }, color: '#EEE' }
const COOK2 = { id: 'cook2', name: 'Meena', role: 'other', job: { label: 'Cook', emoji: '🍳' }, lang: 'ta', pay: { kind: 'monthly', amount: 3000 }, color: '#EEE' }
CASES.push(
  { withHelpers: [MANI], say: 'Gardener, no need to come tomorrow', expect: { mani: ['tomorrow'] } },
  { withHelpers: [MANI], say: 'Tell the gardener to come on Sunday', expect: { mani: ['Sunday'] } },
  { withHelpers: [MANI], say: 'Mani 500 advance', expect: { mani: ['₹500 advance'] } },
  { withHelpers: [MANI, BABU], say: 'No water can tomorrow. Mani, two days leave.', expect: { babu: ['tomorrow'], mani: ['leave'] } },
  // A custom job never steals a sentence meant for someone else.
  { withHelpers: [MANI], say: 'No milk tomorrow', expect: { ramesh: ['no milk needed tomorrow'] } },
  { withHelpers: [MANI], say: 'Sunita, make 6 extra rotis tomorrow', expect: { sunita: ['6 extra rotis'] } },
  // Review, 10 Dec: only person words call a custom job. "water", "plants", "dog", "garden" are things in someone else's note.
  { withHelpers: [MANI, BABU], say: 'Lakshmi, do not water the plants tomorrow', expect: { lakshmi: ['water the plants'] }, notLike: { lakshmi: ['no need to come'] } },
  { withHelpers: [DOGGY], say: 'Lakshmi, do not let the dog out', expect: { lakshmi: ['dog'] }, notLike: { lakshmi: ['no need to come'] } },
  { withHelpers: [MANI], say: 'Sunita, we are going to the garden party, make 6 extra rotis tomorrow', expect: { sunita: ['6 extra rotis'] }, notLike: { sunita: ['packets'] } },
  { withHelpers: [DOGGY], say: 'Dog walker, no need to come tomorrow', expect: { doggy: ['tomorrow'] } },
  // A one-letter job, or a job typed with a built-in job's word, is never a way of calling that person.
  { withHelpers: [JOB_A], say: 'Give Lakshmi a 500 advance', expect: { lakshmi: ['₹500 advance'] } },
  { withHelpers: [COOK2], say: 'Tell the cook to make 6 extra rotis tomorrow', expect: { sunita: ['6 extra rotis'] } },
)

// The demo line must give the same four cards on every day of finale week.
const DEMO = CASES[1].say
for (let d = 7; d <= 13; d++) {
  CASES.push({ on: `2026-12-${String(d).padStart(2, '0')}`, say: DEMO, expect: { ramesh: ['no milk', 'Sunday'], manoj: ['no newspaper', 'Sunday'], sunita: ['paid leave'], raju: ['iron only', 'school uniform'] }, notLike: { raju: ['leave'] } })
}

// "Remember that ...": a fact about the home is kept, never sent. Anything else must fall through (null).
// Money already paid, said by voice (13 Dec): written in the ledger, never a note. [sentence, helper id or null, amount or 'month' or null]
const PAY = [
  ['I paid Sunita 5000', 'sunita', 5000],
  ['paid Sunita 5k', 'sunita', 5000],
  ['Sunita ku 4000 kuduthen', 'sunita', 4000],
  ['Raju ko 300 de diya', 'raju', 300],
  ['I gave Lakshmi 3000 today', 'lakshmi', 3000],
  ["Sunita's salary is paid", 'sunita', 'month'],
  ['paid the cook her full salary', 'sunita', 'month'],
  ['Lakshmi sambalam kuduthachu', 'lakshmi', 'month'],
  ['gave Sunita 500 advance', null, null],
  ['Did I pay Sunita?', null, null],
  ['Have I paid Raju this month', null, null],
  ['Pay Raju 300 for the extra ironing', null, null],
  ['I will pay Sunita 5000 tomorrow', null, null],
  ['I paid Sunita and Lakshmi 3000', null, null],
  ['Sunita paid the milkman', null, null],
  ['Sunita one month paid leave', null, null],
  ['Give Lakshmi paid leave for the whole month', null, null],
  ['Kumar ku salary kuduthachu, full month', null, null],
  ['Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam. Sunita akka ku two days paid leave. Raju, school uniform mattum iron pannunga.', null, null],
]

const MEMORY = [
  ['Remember that Appa is diabetic', 'Appa is diabetic'],
  ['remember that sunita is vegetarian.', 'Sunita is vegetarian'],
  ['Please note that the gate code is 4521', 'The gate code is 4521'],
  ["Don't forget that Lakshmi's son has exams in March", "Lakshmi's son has exams in March"],
  ['Remember: no onion or garlic on Tuesdays', 'No onion or garlic on Tuesdays'],
  ['Unisay, keep in mind that we are vegetarian', 'We are vegetarian'],
  // Instructions and questions are not facts.
  ['Remember to tell Sunita to make 6 extra rotis tomorrow', null],
  ['Sunita, remember the gas is over', null],
  ['Did Sunita remember that I asked for rotis?', null],
  ['Friday to Sunday naanga ooru la irukka maatom, so paal vendam, paper vendam.', null],
  ['Remember that', null],
]
// Review, 10 Dec: said like a fact, but a helper must be told (true), or really a fact to keep (false).
const MEMORY_SEND = [
  ["Don't forget that Lakshmi has leave on Friday", true],
  ['Remember, tomorrow no milk', true],
  ['Note that Sunita should come at 7 tomorrow', true],
  ['Remember that Raju should iron only the uniform tomorrow', true],
  ['Remember that Appa is diabetic', false],
  ['remember that sunita is vegetarian.', false],
  ["Don't forget that Lakshmi's son has exams in March", false],
  ['Remember: no onion or garlic on Tuesdays', false],
  ['Remember that the milkman comes at 6 in the morning', false],
  ['Please note that the gate code is 4521', false],
]

// What the Ask chat's AI proposes is checked before it becomes a card.
const CHAT = [
  { name: 'unknown helper is dropped, a name works as well as an id', items: [{ helperId: 'Sunita', actions: [{ type: 'leave', dates: ['2026-12-14'] }], en: 'x', native: 'y' }, { helperId: 'ghost', actions: [], en: 'x', native: 'y' }], ids: ['sunita'], has: { sunita: ['paid leave'] } },
  { name: 'a free note keeps the AI wording and translation', items: [{ helperId: 'lakshmi', actions: [{ type: 'note', dates: [], noteText: 'Come an hour early on Saturday.' }], en: 'Lakshmi, please come an hour early on Saturday.', native: 'லக்ஷ்மி, சனிக்கிழமை ஒரு மணி நேரம் முன்னாடி வாங்க.' }], ids: ['lakshmi'], has: { lakshmi: ['hour early'] }, native: { lakshmi: 'சனிக்கிழமை' } },
  { name: 'two items for one helper become one card', items: [{ helperId: 'ramesh', actions: [{ type: 'pause', dates: ['2026-12-18'] }], en: 'a', native: 'b' }, { helperId: 'ramesh', actions: [{ type: 'pause', dates: ['2026-12-19'] }], en: 'c', native: 'd' }], ids: ['ramesh'], has: { ramesh: ['no milk'] } },
  { name: 'rubbish in, nothing out', items: 'not a list', ids: [] },
  { name: 'missing text and odd types do not crash', items: [{ helperId: 'raju', actions: [{ type: 'note', dates: 'tomorrow', noteText: 'Iron only the uniform.' }], en: 42, native: null }], ids: ['raju'] },
]

// A fixed clock: "today" is the finale day unless a case says otherwise.
const RealDate = Date
let NOW = new RealDate(2026, 11, 13, 10, 0, 0).getTime()
globalThis.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super(NOW) }
  static now() { return NOW }
}
const setDay = (isoDay) => {
  const [y, m, d] = (isoDay ?? '2026-12-13').split('-').map(Number)
  NOW = new RealDate(y, m - 1, d, 10, 0, 0).getTime()
}

const dir = mkdtempSync(resolve(tmpdir(), 'unisay-parser-'))
const entry = resolve(dir, 'entry.ts')
const out = resolve(dir, 'bundle.mjs')
writeFileSync(entry, `
const m = new Map()
globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
globalThis.window ??= globalThis
globalThis.addEventListener ??= () => {}
export { parseOffline } from ${JSON.stringify(resolve(root, 'src/lib/parser.ts'))}
export { parsePeopleOffline, looksLikeAddPeople } from ${JSON.stringify(resolve(root, 'src/lib/people.ts'))}
export { demoState } from ${JSON.stringify(resolve(root, 'src/lib/seed.ts'))}
export { noticeForgotten, noticeAll, impactOf } from ${JSON.stringify(resolve(root, 'src/lib/notice.ts'))}
export { answerQuestion, isQuestion } from ${JSON.stringify(resolve(root, 'src/lib/ask.ts'))}
export { factToRemember, readsAsInstruction } from ${JSON.stringify(resolve(root, 'src/lib/memory.ts'))}
export { draftsFromItems } from ${JSON.stringify(resolve(root, 'src/lib/ai.ts'))}
export { makeSlip, encodeSlip, decodeSlip, slipWaText, SLIP_UI } from ${JSON.stringify(resolve(root, 'src/lib/slip.ts'))}
export { homeSnapshot } from ${JSON.stringify(resolve(root, 'src/lib/assistant.ts'))}
export { toDevanagari } from ${JSON.stringify(resolve(root, 'src/lib/translit.ts'))}
export { forSpeech } from ${JSON.stringify(resolve(root, 'src/lib/sayNumbers.ts'))}
export { widgetData, WIDGET_ASK } from ${JSON.stringify(resolve(root, 'src/lib/widgets.ts'))}
export { asAudio } from ${JSON.stringify(resolve(root, 'src/lib/reply.ts'))}
export { composeMessage } from ${JSON.stringify(resolve(root, 'src/lib/i18n.ts'))}
export { encodeDoor, decodeDoor, DOOR_SAYS, DOOR_UI, doorMessage, doorWaText } from ${JSON.stringify(resolve(root, 'src/lib/door.ts'))}
export { judgeReply, noteAnswered } from ${JSON.stringify(resolve(root, 'src/lib/understood.ts'))}
export { festivalsSoon, festivalLine, nextFestivalFor, FESTIVALS } from ${JSON.stringify(resolve(root, 'src/lib/festivals.ts'))}
export { wordOfDay, WORDS, WORD_MEANS } from ${JSON.stringify(resolve(root, 'src/lib/words.ts'))}
export { reminderTime, plainRemind, clockText } from ${JSON.stringify(resolve(root, 'src/lib/reminders.ts'))}
export { withSlip, bookFor, monthOf, monthTotal, pastMonths, passbookSay, PASS_UI } from ${JSON.stringify(resolve(root, 'src/lib/passbook.ts'))}
export { houseGuide } from ${JSON.stringify(resolve(root, 'src/lib/memory.ts'))}
export { plainAgreement, talkScript } from ${JSON.stringify(resolve(root, 'src/lib/talk.ts'))}
export { langFromCode, langFromScript } from ${JSON.stringify(resolve(root, 'src/lib/hearLang.ts'))}
export { audioExt } from ${JSON.stringify(resolve(root, 'src/lib/brain.ts'))}
export { Loudness } from ${JSON.stringify(resolve(root, 'src/lib/ears.ts'))}
export { fitSize } from ${JSON.stringify(resolve(root, 'src/lib/photo.ts'))}
export { morningBrief, homeBrief, useSoFar } from ${JSON.stringify(resolve(root, 'src/lib/ask.ts'))}
export { computeBill, daysWorked } from ${JSON.stringify(resolve(root, 'src/lib/ledger.ts'))}
export { billSentence } from ${JSON.stringify(resolve(root, 'src/lib/i18n.ts'))}
export { sendBill } from ${JSON.stringify(resolve(root, 'src/lib/actions.ts'))}
export { getState, setState, loadDemo } from ${JSON.stringify(resolve(root, 'src/lib/store.ts'))}
export { paymentSaid, recordPayment } from ${JSON.stringify(resolve(root, 'src/lib/payment.ts'))}
export { computeInsights, localSummary } from ${JSON.stringify(resolve(root, 'src/lib/insights.ts'))}
`)

try {
  await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', outfile: out, logLevel: 'error' })
  const { parseOffline, demoState, parsePeopleOffline, looksLikeAddPeople, noticeForgotten, noticeAll, impactOf, answerQuestion, factToRemember, readsAsInstruction, draftsFromItems, makeSlip, encodeSlip, decodeSlip, slipWaText, SLIP_UI, homeSnapshot, toDevanagari, asAudio, composeMessage, ...X } = await import(out)
  const helpers = demoState().helpers
  let failed = 0
  for (const c of CASES) {
    setDay(c.on)
    const r = parseOffline(c.say, c.withHelpers ? [...helpers, ...c.withHelpers] : helpers)
    const cards = Object.fromEntries(r.drafts.map((d) => [d.helperId, d.en]))
    const problems = []
    for (const [id, words] of Object.entries(c.expect)) {
      if (!cards[id]) { problems.push(`${id}: no card`); continue }
      for (const w of words) if (!cards[id].includes(w)) problems.push(`${id}: missing "${w}" in "${cards[id]}"`)
    }
    for (const id of Object.keys(cards)) if (!(id in c.expect)) problems.push(`${id}: unexpected card "${cards[id]}"`)
    for (const [id, words] of Object.entries(c.notLike ?? {})) for (const w of words) if (cards[id]?.includes(w)) problems.push(`${id}: should not say "${w}"`)
    for (const q of c.clarify ?? []) if (!r.clarifications.some((x) => x.text.includes(q))) problems.push(`missing question "${q}"`)
    if (c.noQuestions && r.clarifications.length) problems.push(`unexpected question "${r.clarifications[0].text}"`)
    const natives = Object.fromEntries(r.drafts.map((d) => [d.helperId, d.native]))
    for (const [id, words] of Object.entries(c.nativeHas ?? {})) for (const w of words) if (!natives[id]?.includes(w)) problems.push(`${id}: native card missing "${w}" in "${natives[id]}"`)
    if (problems.length) {
      failed++
      console.log(`FAIL  ${c.on ? `[${c.on}] ` : ''}${c.say}\n      ${problems.join('\n      ')}`)
    } else console.log(`ok    ${c.on ? `[${c.on}] ` : ''}${c.say}`)
  }
  // Adding people by voice: who was named, their job, language, pay and number.
  setDay()
  for (const c of PEOPLE) {
    const got = parsePeopleOffline(c.say).map((p) => [p.name, p.role, p.lang ?? '?', p.pay.kind === 'monthly' ? p.pay.amount : p.pay.kind === 'perUnit' ? `${p.pay.defaultQty}x${p.pay.unitPrice}` : p.pay.rate, ...(p.phone ? [p.phone] : []), ...(p.job ? [p.job.label, p.job.emoji] : [])].join(' '))
    const ok = JSON.stringify(got) === JSON.stringify(c.people)
    if (!ok) failed++
    console.log(ok ? `ok    ${c.say}` : `FAIL  ${c.say}\n      got      ${JSON.stringify(got)}\n      expected ${JSON.stringify(c.people)}`)
  }
  // Introductions go to "add people"; instructions to people already at home do not.
  for (const [say, want] of INTENT) {
    const got = looksLikeAddPeople(say, helpers)
    if (got !== want) failed++
    console.log(got === want ? `ok    [${want ? 'add people' : 'instruction'}] ${say}` : `FAIL  [expected ${want ? 'add people' : 'instruction'}] ${say}`)
  }
  // Suggestions for forgotten helpers, and the money receipt.
  for (const c of NOTICE) {
    setDay(c.on)
    const r = parseOffline(c.say, helpers)
    const st = demoState()
    if (c.withLeave) st.ledger.push({ id: 'l1', helperId: c.withLeave, date: new Date(NOW + 86400000).toISOString().slice(0, 10), type: 'leave', paid: true, source: 'voice', createdAt: NOW })
    const got = noticeAll(c.say, r.drafts, st)
    const problems = []
    const ids = got.map((n) => n.helperId)
    const want = Object.keys(c.notice)
    if (JSON.stringify([...ids].sort()) !== JSON.stringify([...want].sort())) problems.push(`suggested ${JSON.stringify(ids)}, expected ${JSON.stringify(want)}`)
    for (const [id, words] of Object.entries(c.notice)) {
      const n = got.find((x) => x.helperId === id)
      for (const w of words) if (n && !`${n.offer} ${n.text}`.includes(w)) problems.push(`${id}: missing "${w}" in "${n.offer} | ${n.text}"`)
    }
    const im = impactOf(r.drafts, helpers)
    for (const [k, v] of Object.entries(c.impact ?? {})) if (im[k] !== v) problems.push(`impact ${k} = ${im[k]}, expected ${v}`)
    if (problems.length) failed++
    console.log(problems.length ? `FAIL  [notice] ${c.say}\n      ${problems.join('\n      ')}` : `ok    [notice] ${c.say}`)
  }
  // Ask your home.
  setDay()
  const home = demoState()
  for (const c of ASK) {
    const a = answerQuestion(c.say, home)
    const problems = []
    if ((a?.kind ?? null) !== c.kind) problems.push(`kind ${a?.kind ?? null}, expected ${c.kind}`)
    for (const w of c.has ?? []) if (!a?.text.includes(w)) problems.push(`missing "${w}" in "${a?.text}"`)
    if (problems.length) failed++
    console.log(problems.length ? `FAIL  [ask] ${c.say}\n      ${problems.join('\n      ')}` : `ok    [ask] ${c.say}${a ? `  ->  ${a.text}` : ''}`)
  }
  // Money already paid, said by voice
  for (const [say, id, amt] of PAY) {
    const r = X.paymentSaid(say, helpers)
    const ok = id === null ? r === null : Boolean(r) && r.helper.id === id && r.amount === amt
    if (!ok) failed++
    console.log(ok ? `ok    [paid] ${say}${r ? `  ->  ${r.helper.name} ${r.amount}` : ''}` : `FAIL  [paid] ${say}\n      got ${r ? `${r.helper.id} ${r.amount}` : 'nothing'}, expected ${id ? `${id} ${amt}` : 'nothing'}`)
  }
  // Paying writes the ledger, the bill drops, and the summary says it was paid (not "nothing paid").
  {
    X.loadDemo()
    const st = X.getState()
    const sunita = st.helpers.find((h) => h.id === 'sunita')
    const before = X.computeBill(sunita, st.ledger, 2026, 11, true).total
    X.recordPayment({ helper: sunita, amount: 2000 })
    const mid = X.computeBill(sunita, X.getState().ledger, 2026, 11, true)
    X.recordPayment({ helper: sunita, amount: 'month' })
    const after = X.computeBill(sunita, X.getState().ledger, 2026, 11, true)
    const ins = X.computeInsights(X.getState())
    const sum = X.localSummary(ins).join(' ')
    const owe = answerQuestion('How much do I owe Sunita?', X.getState())
    const p = []
    if (mid.total !== before - 2000) p.push(`after 2000 the bill is ${mid.total}, expected ${before - 2000}`)
    if (after.total !== 0 || after.settled !== before) p.push(`after the whole month: total ${after.total}, settled ${after.settled}`)
    if (!(ins.salaryPaid >= before) || !/fully paid/.test(sum) || !/already paid/.test(sum)) p.push(`summary: ${sum}`)
    if (!owe || !/fully paid/.test(owe.text)) p.push(`owe answer: ${owe && owe.text}`)
    if (p.length) failed++
    console.log(p.length ? `FAIL  [paid] ledger, bill and summary\n      ${p.join('\n      ')}` : `ok    [paid] ledger, bill and summary  ->  ${sum}`)
    X.loadDemo()
  }
  // Remember that ...
  for (const [say, want] of MEMORY) {
    const got = factToRemember(say)
    if (got !== want) failed++
    console.log(got === want ? `ok    [remember] ${say}${got ? `  ->  ${got}` : ''}` : `FAIL  [remember] ${say}\n      got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`)
  }
  for (const [say, want] of MEMORY_SEND) {
    const fact = factToRemember(say)
    const got = fact ? readsAsInstruction(fact, helpers) : null
    if (got !== want) failed++
    console.log(got === want ? `ok    [${want ? 'send, not remember' : 'remember'}] ${say}` : `FAIL  [expected ${want ? 'an instruction' : 'a fact'}] ${say}\n      fact ${JSON.stringify(fact)}, reads as instruction: ${got}`)
  }
  // Cards from the Ask chat.
  for (const c of CHAT) {
    const problems = []
    let drafts = []
    try { drafts = draftsFromItems(c.items, helpers) } catch (e) { problems.push(`threw ${e.message}`) }
    if (JSON.stringify(drafts.map((d) => d.helperId)) !== JSON.stringify(c.ids)) problems.push(`cards for ${JSON.stringify(drafts.map((d) => d.helperId))}, expected ${JSON.stringify(c.ids)}`)
    for (const [id, words] of Object.entries(c.has ?? {})) for (const w of words) if (!drafts.find((d) => d.helperId === id)?.en.includes(w)) problems.push(`${id}: missing "${w}" in "${drafts.find((d) => d.helperId === id)?.en}"`)
    for (const [id, w] of Object.entries(c.native ?? {})) if (!drafts.find((d) => d.helperId === id)?.native.includes(w)) problems.push(`${id}: native missing "${w}"`)
    if (drafts.some((d) => typeof d.en !== 'string' || typeof d.native !== 'string' || !d.en)) problems.push('a card has no text')
    if (problems.length) failed++
    console.log(problems.length ? `FAIL  [chat] ${c.name}\n      ${problems.join('\n      ')}` : `ok    [chat] ${c.name}`)
  }
  // The pay slip: made from the ledger, carried in a link, checked when opened.
  const SLIP = []
  {
    const st = demoState()
    st.settings.phone = '98765 43210'
    for (const h of st.helpers) {
      const slip = makeSlip(h, st)
      const back = decodeSlip('#' + encodeSlip(slip))
      SLIP.push([`slip for ${h.name} survives the link (${slip.total})`, JSON.stringify(back) === JSON.stringify(slip) && slip.r === '919876543210' && slip.m === '2026-12' && slip.s.length > 5])
    }
    // Review, 11 Dec: from the 13th on the sample household carried a ₹500 advance for Sunita, so on the finale day the stage
    // demo ended at ₹5,000 and not the ₹5,500 that was practised. The sample has no advance for her on any day now.
    const noAdvance = ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-31'].every((day) => {
      setDay(day)
      const d = demoState()
      const h = d.helpers.find((x) => x.id === 'sunita')
      const after = X.computeBill(h, [...d.ledger, { id: 't', helperId: 'sunita', date: day, type: 'advance', amount: 500, source: 'voice', createdAt: 0 }], 2026, 11, true)
      return !d.ledger.some((e) => e.helperId === 'sunita' && e.type === 'advance') && after.total === 5500 && after.advance === 500
    })
    setDay()
    SLIP.push(['the stage demo ends at ₹5,500 for Sunita on every day up to month end, the finale day too', noAdvance])
    st.ledger.push({ id: 'test-adv', helperId: 'sunita', date: '2026-12-12', type: 'advance', amount: 500, source: 'voice', createdAt: 0 })
    const sunita = makeSlip(st.helpers.find((h) => h.id === 'sunita'), st)
    SLIP.push(['Sunita: monthly salary 6000, advance 500, total 5500', sunita.k === 'days' && sunita.total === 5500 && sunita.adv === 500 && sunita.lines[0][0] === 'Monthly salary'])
    // Review, 10 Dec: for monthly pay the days worked and the paid leave must add up to the month, not past it.
    SLIP.push([`Sunita: days worked ${sunita.work} + paid leave ${sunita.paid} + unpaid ${sunita.unpaid} = 31`, sunita.work + sunita.paid + sunita.unpaid === 31 && sunita.paid >= 1])
    // Whole-app check, 11 Dec: the Ledger's voice bill said "31 days" while the slip said 28 + 3 paid leave. One count for both, for everyone.
    const sameDays = st.helpers.every((h) => {
      const bill = X.computeBill(h, st.ledger, 2026, 11, true)
      const slip = makeSlip(h, st)
      return X.daysWorked(h, bill) === slip.work && X.billSentence(h, h.lang, X.daysWorked(h, bill), bill.advance, bill.total) === slip.s && (h.pay.kind !== 'monthly' || slip.work + slip.paid + slip.unpaid === 31)
    })
    SLIP.push(['the spoken line says the same days as the page, and the bill read aloud says the same as the slip', new RegExp(`\\b${sunita.work}\\b`).test(sunita.s) && sameDays])
    // Review, 11 Dec: the bill read to the helper said "packets" for any daily unit and "clothes" for any per-item job.
    // A unit with a checked translation is translated; any other unit is said as it was typed, the same as the slip row.
    {
      const say = (h) => X.billSentence(h, h.lang, 31, 0, 1860)
      const by = (id) => st.helpers.find((h) => h.id === id)
      SLIP.push(['the sample people keep their words: packets, papers, clothes', say(by('ramesh')).includes('31 पैकेट') && say(by('manoj')).includes('31 పేపర్') && say(by('raju')).includes('31ଟି ଲୁଗା')])
      const litres = { ...by('ramesh'), pay: { kind: 'perUnit', unitPrice: 60, defaultQty: 1, unit: 'litres' } }
      SLIP.push(['milk by the litre is read as litres, not packets', say(litres).includes('31 litres') && !say(litres).includes('पैकेट') && X.billSentence(litres, 'en', 31, 0, 1860).includes('31 litres')])
      const cans = { ...by('manoj'), role: 'other', pay: { kind: 'perUnit', unitPrice: 40, defaultQty: 1, unit: 'cans' } }
      SLIP.push(['water cans are read as cans', say(cans).includes('31 cans') && !say(cans).includes('ప్యాకెట్లు')])
      const washes = { ...by('lakshmi'), pay: { kind: 'perItem', rate: 50, unit: 'washes' } }
      SLIP.push(['car washes are read as washes, not clothes', say(washes).includes('31 washes') && !say(washes).includes('துணி')])
      const blank = { ...by('ramesh'), pay: { kind: 'perUnit', unitPrice: 30, defaultQty: 2, unit: ' ' } }
      SLIP.push(['an empty unit still says packets', say(blank).includes('31 पैकेट')])
      const cloth = { ...by('raju'), pay: { ...by('raju').pay, unit: 'cloth' } }
      SLIP.push(['the item typed as "cloth" is still the clothes word', say(cloth).includes('31ଟି ଲୁଗା') && !say(cloth).includes('cloth')])
    }
    // Review, 11 Dec: bill, a mistaken advance, bill, the advance removed, bill: the last send said "already has this bill"
    // while the newest bill in her thread still showed the advance.
    {
      setDay('2026-12-11')
      X.loadDemo()
      const sun = () => X.getState().helpers.find((h) => h.id === 'sunita')
      const first = X.sendBill(sun())
      const second = X.sendBill(sun())
      X.setState((s) => ({ ...s, ledger: [...s.ledger, { id: 'mistake', helperId: 'sunita', date: '2026-12-11', type: 'advance', amount: 500, source: 'voice', createdAt: 0 }] }))
      const third = X.sendBill(sun())
      X.setState((s) => ({ ...s, ledger: s.ledger.filter((e) => e.id !== 'mistake') }))
      const fourth = X.sendBill(sun())
      const bills = X.getState().messages.filter((m) => m.kind === 'bill' && m.helperId === 'sunita')
      SLIP.push(['the same bill twice is sent once', !first.again && second.again && second.message.id === first.message.id])
      SLIP.push(['a bill that changed back is sent again: her newest bill always shows the numbers in the ledger', !third.again && !fourth.again && bills.length === 3 && bills.at(-1).en === fourth.message.en && /6,?000/.test(bills.at(-1).en) && !/advance/.test(bills.at(-1).en)])
      setDay()
    }
    // Home screen widgets (13 Dec eve): the same numbers as the Ledger, short lines, a question each tap asks.
    {
      const st = demoState()
      const w = X.widgetData(st, new Date(2026, 11, 13, 10))
      const sum = st.helpers.reduce((a, h) => a + X.computeBill(h, st.ledger, 2026, 11).total, 0)
      SLIP.push(['widget: the month total is the sum of every bill, in rupees', w.month.total === `₹${sum.toLocaleString('en-IN')}` && w.month.title === 'To pay in December', w.month.total])
      SLIP.push(['widget: at most three people and "and N more", today at most four short lines with the date', w.month.lines.length <= 4 && (st.helpers.length <= 3 || /and \d+ more/.test(w.month.lines.at(-1))) && w.today.lines.length >= 1 && w.today.lines.length <= 4 && w.today.lines[0].startsWith('Today: ') && w.today.date === 'Sun 13 Dec'])
      const none = X.widgetData({ ...st, helpers: [] }, new Date(2026, 11, 13, 10))
      SLIP.push(['widget: an empty home says so, and each tap asks a question the home can answer', none.month.total === '₹0' && /Nobody added/.test(none.today.lines[0]) && answerQuestion(X.WIDGET_ASK.month, st) && answerQuestion(X.WIDGET_ASK.today, st)])
    }
    SLIP.push(['the WhatsApp text is in her language and carries the link', slipWaText(sunita).includes(SLIP_UI.bn.title) && /\/p\/#[\w-]+$/.test(slipWaText(sunita))])
    SLIP.push(['a broken link opens as nothing', decodeSlip('#abc') === null && decodeSlip('') === null && decodeSlip('#' + encodeSlip({ ...sunita, l: 'xx' })) === null])
    const odd = decodeSlip('#' + encodeSlip({ ...sunita, total: '9999999', lines: [['x'.repeat(500), 5], 'junk'], r: 'call me' }))
    SLIP.push(['edited fields are cleaned', odd !== null && odd.total === 0 && odd.lines.length === 1 && odd.lines[0][0].length === 60 && odd.r === undefined])
    SLIP.push(['every language has every label', Object.values(SLIP_UI).every((u) => Object.keys(SLIP_UI.en).every((k) => typeof u[k] === 'string' && u[k].length > 1))])
    const snap = homeSnapshot(st)
    SLIP.push(['the chat is told about the home: people, ids, bills, shopping', /id "sunita": Sunita, cook, hears Bengali/.test(snap) && /₹6,000/.test(snap) && /Coriander/.test(snap) && /Today is Sunday 2026-12-13/.test(snap)])
  }
  for (const [name, ok] of SLIP) {
    if (!ok) failed++
    console.log(ok ? `ok    [slip] ${name}` : `FAIL  [slip] ${name}`)
  }
  // A phone with no Odia (or Bengali, Telugu, Kannada, Tamil) voice: the Hindi voice reads the same words in Devanagari.
  const VOICE = []
  {
    VOICE.push(['Odia in Devanagari', toDevanagari('ଆସନ୍ତାକାଲି କ୍ଷୀର ଦରକାର ନାହିଁ। ଧନ୍ୟବାଦ') === 'आसन्ताकालि क्षीर दरकार नाहिँ। धन्यबाद'])
    VOICE.push(['Bengali in Devanagari, with its digits', toDevanagari('আগামীকাল দুধ লাগবে না। ৫০০ টাকা') === 'आगामीकाल दुध लागबे ना। ५०० टाका'])
    VOICE.push(['Bengali khanda ta and the dotted letters', toDevanagari('উৎসব বড় বাড়ি') === 'उत्सब बड़ बाड़ि'])
    VOICE.push(['Bengali ya with a dot becomes plain ya, typed either way', toDevanagari('সময় দিয়ে হয়') === 'समय दिये हय' && toDevanagari('সম\u09df') === 'समय'])
    VOICE.push(['Telugu and Kannada in Devanagari', toDevanagari('రేపు పాలు వద్దు') === 'रेपु पालु वद्दु' && toDevanagari('ನಾಳೆ ಹಾಲು ಬೇಡ') === 'नाळे हालु बेड'])
    VOICE.push(['Tamil in Devanagari', toDevanagari('நாளைக்கு பால் வேண்டாம்') === 'नाळैक्कु पाल् वेण्टाम्'])
    // Read aloud (13 Dec eve): money is said as rupees in her language, never "dollar"; grouping commas go.
    const fs = X.forSpeech
    VOICE.push(['spoken: ₹5,500 is "5500 rupees" in English', fs('You owe Sunita ₹5,500 this month.', 'en') === 'You owe Sunita 5500 rupees this month.'])
    VOICE.push(['spoken: the rupee word follows her language', fs('₹500 advance', 'hi') === '500 रुपये advance' && fs('₹500', 'ta') === '500 ரூபாய்' && fs('₹500', 'bn') === '500 টাকা' && fs('₹500', 'te') === '500 రూపాయలు' && fs('₹500', 'kn') === '500 ರೂಪಾಯಿ' && fs('₹500', 'or') === '500 ଟଙ୍କା'])
    VOICE.push(['spoken: Rs, INR, "/-" and a space after the sign', fs('Rs. 6,000/-', 'en') === '6000 rupees' && fs('Rs500', 'en') === '500 rupees' && fs('INR 204', 'en') === '204 rupees' && fs('₹ 1,500', 'en') === '1500 rupees' && fs('pay 300 rs today', 'en') === 'pay 300 rupees today'])
    VOICE.push(['spoken: an Indian lakh loses its commas and is said as lakh in English', fs('₹1,00,000', 'en') === '1 lakh rupees' && fs('₹2,50,000', 'en') === '250000 rupees' && fs('₹1,00,000', 'hi') === '100000 रुपये'])
    VOICE.push(['spoken: lists, dates and Bengali digits are left alone', fs('on 20, 21 and 22', 'en') === 'on 20, 21 and 22' && fs('12,13 Dec', 'en') === '12,13 Dec' && fs('৫০০ টাকা', 'bn') === '৫০০ টাকা' && fs('₹৫০০', 'bn') === '৫০০ টাকা'])
    VOICE.push(['spoken: one rupee, a lone sign, words like Mrs and hrs untouched, and twice is the same as once', fs('₹1 off', 'en') === '1 rupee off' && fs('in ₹', 'en') === 'in rupees' && fs('Mrs Rao 2 hrs', 'en') === 'Mrs Rao 2 hrs' && fs(fs('₹5,500 for Sunita', 'ta'), 'ta') === fs('₹5,500 for Sunita', 'ta')])
    VOICE.push(['English, Hindi, numbers and the rupee sign are left alone', toDevanagari('Sunita ₹500 ok, कल दूध नहीं।') === 'Sunita ₹500 ok, कल दूध नहीं।'])
    // Every ready-made note, in every helper language, must come out with no letter left in its old script and nothing lost.
    const st = demoState()
    const acts = [{ type: 'skip', dates: ['2026-12-18', '2026-12-19'] }, { type: 'leave', dates: ['2026-12-18'], paid: true }, { type: 'advance', dates: ['2026-12-13'], amount: 500 }, { type: 'extra', dates: ['2026-12-14'], qty: 2 }, { type: 'note', dates: [], noteKey: 'only_iron' }, { type: 'note', dates: [], noteKey: 'guests' }, { type: 'note', dates: [], noteKey: 'intro' }]
    let bad = ''
    let seen = 0
    for (const l of ['bn', 'or', 'ta', 'te', 'kn']) for (const h of st.helpers) for (const a of acts) {
      let note = ''
      try { note = composeMessage({ ...h, lang: l }, [a], l) } catch { continue }
      if (typeof note !== 'string' || note.length < h.name.length + 6) continue
      seen++
      const d = toDevanagari(note)
      if (/[\u0980-\u09ff\u0b00-\u0cff]/.test(d) || !/[\u0900-\u097f]/.test(d) || d.length < note.length * 0.9) bad ||= `${l}: ${note} -> ${d}`
    }
    VOICE.push([`${seen} ready-made notes in 5 languages carry over whole${bad ? ` (${bad})` : ''}`, !bad && seen > 60])
    const ogg = asAudio(new Blob(['x']), 'PTT-20261210-WA0003.opus')
    VOICE.push(['a WhatsApp voice note with no type is treated as Ogg audio', ogg.type === 'audio/ogg' && asAudio(new Blob(['x'], { type: 'audio/mp4' }), 'a.m4a').type === 'audio/mp4' && asAudio(new Blob(['x'], { type: 'application/ogg' })).type === 'audio/ogg'])
  }
  for (const [name, ok] of VOICE) {
    if (!ok) failed++
    console.log(ok ? `ok    [voice] ${name}` : `FAIL  [voice] ${name}`)
  }
  // 11 Dec: the features that go past one note. Each line is [feature, name, ok].
  const MORE = []
  {
    setDay('2026-12-13')
    const st = demoState()
    const sunita = st.helpers.find((h) => h.id === 'sunita')
    const LANGS7 = ['en', 'hi', 'bn', 'or', 'ta', 'te', 'kn']
    // Her door: the link she keeps, to speak first.
    const door = { n: 'Sunita', l: 'bn', f: 'Priya', r: '919876543210' }
    const back = X.decodeDoor('#' + X.encodeDoor(door))
    MORE.push(['door', 'her link carries her name, language and where to reply', back && back.n === 'Sunita' && back.l === 'bn' && back.r === '919876543210'])
    MORE.push(['door', 'a broken or edited link opens as nothing', X.decodeDoor('#abc') === null && X.decodeDoor('') === null && X.decodeDoor('#' + X.encodeDoor({ ...door, l: 'xx' })) === null])
    MORE.push(['door', 'a bad reply number is dropped, a long name is cut', (() => { const d = X.decodeDoor('#' + X.encodeDoor({ ...door, r: 'call me', n: 'x'.repeat(200) })); return d && d.r === undefined && d.n.length <= 60 })()])
    MORE.push(['door', 'six things to say, each in all 7 languages', X.DOOR_SAYS.length === 6 && X.DOOR_SAYS.every((d) => LANGS7.every((l) => typeof d.text[l] === 'string' && d.text[l].length > 3)) && LANGS7.every((l) => X.DOOR_UI[l].title.length > 2)])
    MORE.push(['door', 'what she sends is in her words with the English beside it', X.doorMessage('sick', 'bn').includes(X.DOOR_SAYS.find((d) => d.key === 'sick').text.bn) && /\(.*[a-z].*\)/.test(X.doorMessage('sick', 'bn'))])
    MORE.push(['door', 'the WhatsApp text for her carries the link', /\/d\/#[\w-]+$/.test(X.doorWaText(sunita))])
    // Sent, heard, understood.
    const note = { en: 'Sunita, paid leave on Friday and Saturday.', actions: [{ type: 'leave', dates: ['2026-12-18', '2026-12-19'], paid: true }] }
    const J = (en, native = en, chips) => X.judgeReply({ en, native, chips }, note)
    MORE.push(['understood', '"Okay" is understood', J('Okay')?.verdict === 'yes'])
    MORE.push(['understood', 'okay in Bengali, Odia, Telugu, Tamil, Kannada, Hindi, and a thumbs up', ['ঠিক আছে', 'ଠିକ ଅଛି', 'సరే', 'சரி', 'ಸರಿ', 'ठीक है', '👍'].every((w) => J('', w)?.verdict === 'yes')])
    MORE.push(['understood', '"Okay, thank you" and "seri akka" are understood', J('Okay, thank you')?.verdict === 'yes' && J('seri akka')?.verdict === 'yes'])
    MORE.push(['understood', 'a different day is flagged, with both days named', (() => { const v = J('Okay, Wednesday I will take leave'); return v?.verdict === 'check' && /Wed 16/.test(v.why) && /Fri 18/.test(v.why) })()])
    MORE.push(['understood', 'the same day is not flagged', J('Okay, Friday leave')?.verdict === 'yes'])
    MORE.push(['understood', 'a no is flagged; "no problem" is not', J('No, I cannot')?.verdict === 'check' && J('Okay, no problem')?.verdict === 'yes'])
    MORE.push(['understood', 'a request says nothing about the note', J('Gas is over. Need 500 advance', 'x', [{ kind: 'advance', label: 'Approve', amount: 500 }]) === null && J('Gas is over') === null])
    MORE.push(['understood', 'a voice reply nobody read is not judged', J('', '') === null])
    // Thank you, in every language.
    MORE.push(['thanks', 'a thank-you note in all 7 languages, with her name', LANGS7.every((l) => { const t = composeMessage({ ...sunita, lang: l }, [{ type: 'note', dates: [], noteKey: 'thanks' }], l); return typeof t === 'string' && t.length > 12 })])
    // Festival sense.
    const soon = X.festivalsSoon(st.helpers, 35)
    MORE.push(['festival', 'on 13 Dec: Christmas for the home, then Sankranti and Pongal for the people they matter to', soon.length >= 3 && soon[0].festival.name === 'Christmas' && soon[0].inDays === 12 && soon.some((x) => x.festival.name === 'Pongal' && x.inDays === 33 && x.who.length === 1 && x.who[0].id === 'lakshmi') && soon.some((x) => x.festival.name === 'Makar Sankranti' && x.who.some((h) => h.id === 'sunita'))])
    MORE.push(['festival', 'the brief names at most two, the nearest first, and still has its other parts', (() => { const b = X.homeBrief(st); return /Christmas is on Fri 25 Dec, in 12 days\./.test(b) && /Makar Sankranti is on Thu 14 Jan, in 32 days: a big day for/.test(b) && !/Pongal/.test(b) && /Today:/.test(b) && /Month-end bills/.test(b) })()])
    MORE.push(['festival', 'her own next festival: Pongal for Lakshmi, Rath Yatra is too far for Raju', /Pongal is on Fri 15 Jan, in 33 days/.test(X.nextFestivalFor(st.helpers.find((h) => h.id === 'lakshmi'))) && !/Rath/.test(X.nextFestivalFor(st.helpers.find((h) => h.id === 'raju')))])
    MORE.push(['festival', 'a home with nobody in it gets no festival line', X.festivalLine({ ...st, helpers: [] }) === '' && X.festivalsSoon([], 400).length === 0])
    MORE.push(['festival', 'every date is a real day, in order', X.FESTIVALS.every((f, i) => /^202[67]-\d{2}-\d{2}$/.test(f.date) && !Number.isNaN(new Date(f.date + 'T12:00:00').getTime()) && (i === 0 || X.FESTIVALS[i - 1].date <= f.date))])
    MORE.push(['festival', '"Which festivals are coming?" is answered, not sent', (() => { const a = answerQuestion('Which festivals are coming?', st); return a?.kind === 'festival' && /Christmas/.test(a.text) && /Pongal/.test(a.text) })()])
    MORE.push(['festival', 'the 7 am brief is written for its own day', (() => { const b = X.morningBrief(st, new Date(2026, 11, 24, 7)); return /^Today: /.test(b) && /Christmas is on Fri 25 Dec, tomorrow\./.test(b) && !/Month-end/.test(b) })()])
    // One word a day.
    MORE.push(['word', 'six languages, fourteen words each, every one with how to say it', ['hi', 'bn', 'or', 'ta', 'te', 'kn'].every((l) => X.WORDS[l].length === X.WORD_MEANS.length && X.WORDS[l].every(([n, say]) => n.length > 0 && /^[a-z ?]+$/.test(say))) && X.WORD_MEANS.length === 14])
    MORE.push(['word', 'the same word all day, a new one the next day, none for English', (() => { const a = X.wordOfDay('bn', new Date(2026, 11, 13, 8)); const b = X.wordOfDay('bn', new Date(2026, 11, 13, 22)); const c = X.wordOfDay('bn', new Date(2026, 11, 14, 8)); return a.native === b.native && a.native !== c.native && a.means.length > 1 && X.wordOfDay('en') === null })()])
    // Timed reminders.
    const at10 = new Date(2026, 11, 13, 10, 0, 0)
    const R = (say, now = at10) => X.reminderTime(say, now)
    const hm = (r) => r && `${r.at.getDate()} ${r.at.getHours()}:${String(r.at.getMinutes()).padStart(2, '0')}`
    MORE.push(['remind', '"Remind Sunita at 5 pm to switch on the motor"', (() => { const r = R('Remind Sunita at 5 pm to switch on the motor'); return hm(r) === '13 17:00' && r.rest === 'Sunita, switch on the motor' && !r.self })()])
    MORE.push(['remind', 'what is left becomes a normal note to her', (() => { const r = R('Remind Sunita at 5 pm to switch on the motor'); const d = parseOffline(r.rest, helpers).drafts; return d.length === 1 && d[0].helperId === 'sunita' && /switch on the motor/i.test(d[0].en) })()])
    MORE.push(['remind', 'no am or pm: the next time the clock shows it', hm(R('Remind Sunita at 5 to switch on the motor', new Date(2026, 11, 13, 15, 0))) === '13 17:00' && hm(R('Remind Sunita at 5 to switch on the motor', new Date(2026, 11, 13, 18, 0))) === '14 5:00'])
    MORE.push(['remind', '"at 5:30 pm", "in 2 hours", "in half an hour", "tomorrow at 7 am"', hm(R('Remind Lakshmi at 5:30 pm to take the clothes in')) === '13 17:30' && hm(R('Remind Lakshmi in 2 hours to take the clothes in')) === '13 12:00' && hm(R('Remind Lakshmi in half an hour to take the clothes in')) === '13 10:30' && hm(R('Remind Sunita tomorrow at 7 am to make idli')) === '14 7:00' && R('Remind Sunita tomorrow at 7 am to make idli').rest === 'Sunita, make idli'])
    MORE.push(['remind', 'a time that has passed today moves to tomorrow', hm(R('Remind Sunita at 9 am to soak the rice')) === '14 9:00'])
    MORE.push(['remind', '"Remind me at 6 pm to pay the milkman" is for the employer only', (() => { const r = R('Remind me at 6 pm to pay the milkman'); return r && r.self && hm(r) === '13 18:00' && r.rest === 'pay the milkman' })()])
    MORE.push(['remind', '"Remind me to tell Sunita at 4 pm that guests are coming" is a note for Sunita', (() => { const r = R('Remind me to tell Sunita at 4 pm that guests are coming'); return r && !r.self && hm(r) === '13 16:00' && /^Sunita, guests are coming$/.test(r.rest) })()])
    MORE.push(['remind', 'not a reminder: no time, no "remind", or a question', R('Remind Sunita to switch on the motor') === null && R('Ramesh, no milk tomorrow at 5 pm') === null && R('Did I remind Sunita at 5 pm?') === null && R('Sunita, remember the gas is over') === null])
    MORE.push(['remind', 'the demo line is never read as a reminder', R(DEMO) === null])
    // Her passbook across homes.
    let book = X.withSlip([], { f: 'Priya', m: '2026-12', total: 5500, d: '2026-12-13' })
    book = X.withSlip(book, { f: 'Anita', m: '2026-12', total: 3000, d: '2026-12-13' })
    book = X.withSlip(book, { f: 'priya', m: '2026-12', total: 5200, d: '2026-12-31' })
    book = X.withSlip(book, { f: 'Priya', m: '2026-11', total: 6000, d: '2026-11-30' })
    MORE.push(['passbook', 'two homes add up; a newer slip from the same home replaces the older one', X.monthOf(book, '2026-12').length === 2 && X.monthTotal(book, '2026-12') === 8200])
    MORE.push(['passbook', 'earlier months are kept apart', (() => { const p = X.pastMonths(book, '2026-12'); return p.length === 1 && p[0][0] === '2026-11' && p[0][1] === 6000 && p[0][2] === 1 })()])
    MORE.push(['passbook', 'the total is said in her language, with the number', LANGS7.every((l) => /8200/.test(X.passbookSay(book, '2026-12', l)) && /\b2\b|2ট|2ଟ/.test(X.passbookSay(book, '2026-12', l))) && /6000/.test(X.passbookSay(book, '2026-11', 'bn'))])
    MORE.push(['passbook', 'every language has every label', Object.values(X.PASS_UI).every((u) => Object.keys(X.PASS_UI.en).every((k) => typeof u[k] === 'string' && u[k].length > 1))])
    // House manual.
    const facts = ['We are vegetarian', "Lakshmi's son has exams in March", 'The gate code is 4521', 'No onion or garlic on Tuesdays', 'Appa is diabetic']
    const guide = X.houseGuide(sunita, facts, st.helpers)
    MORE.push(['guide', 'the house guide tells her the home rules', /^Sunita, welcome\./.test(guide) && /We are vegetarian/.test(guide) && /No onion or garlic on Tuesdays/.test(guide) && /Appa is diabetic/.test(guide)])
    MORE.push(['guide', 'another helper\'s private matters and the gate code stay out', !/Lakshmi/.test(guide) && !/4521/.test(guide)])
    MORE.push(['guide', 'nothing remembered: no guide', X.houseGuide(sunita, [], st.helpers) === '' && X.houseGuide(sunita, ['The gate code is 4521'], st.helpers) === ''])
    // Talk together.
    const lines = [
      { id: '1', by: 'you', said: 'Can you come on Sunday?', lang: 'en', heard: 'রবিবার আসতে পারবে?', heardLang: 'bn' },
      { id: '2', by: 'her', said: 'হ্যাঁ, আসব', lang: 'bn', heard: 'Yes, I will come', heardLang: 'en' },
      { id: '3', by: 'you', said: 'Take paid leave on Friday.', lang: 'en', heard: 'শুক্রবার ছুটি নাও', heardLang: 'bn' },
    ]
    const more = [...lines, { id: '4', by: 'you', said: 'Make 6 extra rotis tomorrow', lang: 'en', heard: 'x', heardLang: 'bn' }]
    MORE.push(['talk', 'the conversation is kept in English, line by line', X.talkScript(lines, sunita) === 'You: Can you come on Sunday?\nSunita: Yes, I will come\nYou: Take paid leave on Friday.'])
    MORE.push(['talk', 'with no AI, what the employer said becomes a note to her, and the ledger hears it', (() => { const t = X.plainAgreement(more, sunita); const d = parseOffline(t, helpers).drafts; return t === 'Sunita, take paid leave on Friday. Sunita, make 6 extra rotis tomorrow' && d.length === 1 && d[0].helperId === 'sunita' && d[0].actions.some((a) => a.type === 'leave') && d[0].actions.some((a) => a.type === 'extra') })()])
    MORE.push(['talk', 'only she spoke, or only a question was asked: nothing to keep', X.plainAgreement([lines[1]], sunita) === '' && X.plainAgreement([lines[0]], sunita) === ''])
    // Language from her voice.
    MORE.push(['hear', 'language codes of both kinds', X.langFromCode('ben') === 'bn' && X.langFromCode('bn') === 'bn' && X.langFromCode('ory') === 'or' && X.langFromCode('ori') === 'or' && X.langFromCode('hin') === 'hi' && X.langFromCode('ta-IN') === 'ta' && X.langFromCode('tel') === 'te' && X.langFromCode('kan') === 'kn' && X.langFromCode('eng') === 'en'])
    MORE.push(['hear', 'a language Unisay does not write in gives nothing', X.langFromCode('mal') === null && X.langFromCode('') === null && X.langFromCode(undefined) === null])
    MORE.push(['hear', 'the script of her words decides first', X.langFromScript('আমি রান্না করি') === 'bn' && X.langFromScript('ମୁଁ ରୋଷେଇ କରେ') === 'or' && X.langFromScript('hello there') === null])
    // Photo to notes.
    MORE.push(['photo', 'a photo is made small before it leaves the phone, keeping its shape', (() => { const a = X.fitSize(4000, 3000); const b = X.fitSize(800, 600); const c = X.fitSize(0, 10); return a.w === 1568 && a.h === 1176 && b.w === 800 && b.h === 600 && c.w === 0 })()])
    // What the independent review of the 11 Dec work found. Each of these was wrong before its fix.
    const at15 = new Date(2026, 11, 13, 15, 0, 0)
    MORE.push(['remind', 'a day inside the note stays in the note: "at 5 pm that she has leave tomorrow and day after"', (() => { const r = R('Remind Sunita at 5 pm that she has leave tomorrow and day after', at15); return hm(r) === '13 17:00' && r.rest === 'Sunita, she has leave tomorrow and day after' })()])
    MORE.push(['remind', '"Remind Raju at 4 pm, 20 clothes tomorrow" rings today and keeps tomorrow', (() => { const r = R('Remind Raju at 4 pm, 20 clothes tomorrow'); return hm(r) === '13 16:00' && r.rest === 'Raju, 20 clothes tomorrow' })()])
    MORE.push(['remind', 'a time that belongs to the note is not a reminder time', R('Remind Sunita to come at 7 tomorrow') === null && R('Remind Sunita to switch on the motor at 5 pm') === null])
    MORE.push(['remind', 'with no reminder time, "Remind Sunita to come at 7 tomorrow" is a plain note to Sunita', X.plainRemind('Remind Sunita to come at 7 tomorrow') === 'Sunita, come at 7 tomorrow' && X.plainRemind('Please remind the cook that guests are coming') === 'the cook, guests are coming' && X.plainRemind('Remind me to pay the milkman') === 'Remind me to pay the milkman' && X.plainRemind('Sunita, remind the watchman to lock up') === 'Sunita, remind the watchman to lock up' && parseOffline(X.plainRemind('Remind Sunita to come at 7 tomorrow'), helpers).drafts[0]?.helperId === 'sunita'])
    MORE.push(['remind', 'a helper told to remind someone is a note, not a reminder', R('Sunita, remind the watchman at 6 to switch on the motor') === null])
    MORE.push(['remind', 'a reminder for another day of the week is left alone', R('Remind Sunita at 5 pm on Friday to make sweets') === null && R('Remind Sunita on the 15th at 10 am to make sweets') === null])
    MORE.push(['remind', '"at 12" is noon', hm(R('Remind Sunita at 12 to cook lunch')) === '13 12:00' && hm(R('Remind Sunita at 12 to cook lunch', at15)) === '14 12:00'])
    MORE.push(['remind', '"Remember that ..." with a time in it is a fact, not a reminder', R('Remember that the reminder for the gate code is at 9') === null && R('Remember that I remind Raju by 7 every day') === null])
    MORE.push(['remind', 'a note followed by "remind me" is not swallowed', R('Sunita, 500 advance. Remind me at 8 pm to pay Ramesh') === null])
    MORE.push(['remind', '"Please remind me in 10 minutes ...", "this evening at 6", "at 7 am tomorrow"', (() => { const a = R('Please remind me in 10 minutes to switch off the stove'); const b = R('Remind Sunita this evening at 6 to light the lamp'); const c = R('Remind Sunita at 7 am tomorrow to make idli'); return a.self && hm(a) === '13 10:10' && a.rest === 'switch off the stove' && hm(b) === '13 18:00' && b.rest === 'Sunita, light the lamp' && hm(c) === '14 7:00' && c.rest === 'Sunita, make idli' })()])
    const askKind = (q) => answerQuestion(q, st)
    MORE.push(['festival', 'a festival word does not take over a bill or shopping question', /₹/.test(askKind('How much do I owe everyone before Christmas?')?.text ?? '') && askKind('How much do I owe everyone before Christmas?').kind !== 'festival' && askKind('What is on the shopping list for Pongal?').kind === 'shopping'])
    MORE.push(['festival', '"When is Diwali?" names Diwali, not the next four', (() => { const a = askKind('When is Diwali?'); return a?.kind === 'festival' && /Diwali is on Fri 29 Oct/.test(a.text) && !/Christmas|Pongal/.test(a.text) })()])
    MORE.push(['festival', '"Who is on leave on Christmas?" is answered for 25 December', (() => { const a = askKind('Who is on leave on Christmas?'); return a?.kind === 'day' && /25/.test(a.text) })()])
    const datesOf = (say) => parseOffline(say, helpers).drafts.flatMap((d) => d.actions.flatMap((a) => a.dates))
    MORE.push(['festival', '"Ramesh, no milk on Christmas" is 25 December, not tomorrow', JSON.stringify(datesOf('Ramesh, no milk on Christmas')) === '["2026-12-25"]'])
    MORE.push(['festival', '"Lakshmi, paid leave on Pongal" is 15 January', JSON.stringify(datesOf('Lakshmi, paid leave on Pongal')) === '["2027-01-15"]'])
    MORE.push(['festival', 'pongal the dish is not a date', !datesOf('Sunita, make pongal for breakfast tomorrow').includes('2027-01-15') && !datesOf('Sunita, pongal pannunga').includes('2027-01-15')])
    const noMilk = { en: 'Ramesh, no milk tomorrow.', actions: [{ type: 'pause', dates: ['2026-12-14'] }] }
    const JN = (en, native = en) => X.judgeReply({ en, native }, noMilk)
    MORE.push(['understood', 'repeating a "no milk" note back is not a refusal', JN('Okay, no milk tomorrow')?.verdict === 'yes' && JN('Theek hai, kal doodh nahi')?.verdict === 'yes' && JN('ok, not a problem')?.verdict === 'yes'])
    MORE.push(['understood', 'short sounds count only as a whole reply', J('k')?.verdict === 'yes' && J('', 'जी')?.verdict === 'yes' && J('Vegetables are finished', 'सब्जी खत्म हो गई') === null && J('Main school k baad aaungi') === null && J('sare kapde ready hain') === null])
    MORE.push(['understood', '"not right" in Tamil and Kannada is not a yes', J('', 'சரியில்ல')?.verdict !== 'yes' && J('', 'ಸರಿಯಿಲ್ಲ')?.verdict !== 'yes'])
    MORE.push(['understood', 'the Bengali no is heard; "ranna" (cooking) is not a no', J('', 'না')?.verdict === 'check' && J('Cooking is done', 'রান্না হয়ে গেছে')?.verdict !== 'check'])
    MORE.push(['understood', '"Today\'s work is done." says nothing about a note for Friday', J("Today's work is done.") === null])
    MORE.push(['understood', 'a request with a day in it is still only a request', J('ok today gas is over', 'x', [{ kind: 'shopping', label: 'Add gas' }]) === null])
    const t0 = new Date(2026, 11, 13, 9).getTime()
    const msgs = [{ id: 'a', from: 'employer', helperId: 'sunita', createdAt: t0, en: 'Sunita, make 6 extra rotis.' }, { id: 'b', from: 'employer', helperId: 'sunita', kind: 'bill', createdAt: t0 + 1000, en: 'bill' }]
    MORE.push(['understood', 'a reply after a bill is about the bill, not the older note', X.noteAnswered(msgs, { helperId: 'sunita', createdAt: t0 + 2000 }) === undefined && X.noteAnswered(msgs.slice(0, 1), { helperId: 'sunita', createdAt: t0 + 2000 })?.id === 'a'])
    let pb = X.withSlip([], { n: 'Sunita', f: 'Priya', m: '2026-12', total: 6000, d: '2026-12-13' })
    pb = X.withSlip(pb, { n: 'Sunita', f: 'Anita', m: '2026-12', total: 4000, d: '2026-12-13' })
    pb = X.withSlip(pb, { n: 'Raju', f: 'Meena', m: '2026-12', total: 9000, d: '2026-12-13' })
    MORE.push(['passbook', 'another person\'s slip opened on the same phone is not added to hers', X.monthTotal(X.bookFor(pb, 'sunita'), '2026-12') === 10000 && X.monthOf(X.bookFor(pb, 'Raju'), '2026-12').length === 1])
    MORE.push(['passbook', 'an older slip opened again does not replace the newer one', (() => { let b = X.withSlip([], { n: 'Sunita', f: 'Priya', m: '2026-12', total: 5500, d: '2026-12-31' }); b = X.withSlip(b, { n: 'Sunita', f: 'Priya', m: '2026-12', total: 6000, d: '2026-12-13' }); return X.monthTotal(b, '2026-12') === 5500 })()])
    MORE.push(['passbook', 'homes are told apart by number when they have no name; a slip with neither is not kept', (() => { let b = X.withSlip([], { n: 'Sunita', r: '919800000001', m: '2026-12', total: 6000, d: '2026-12-13' }); b = X.withSlip(b, { n: 'Sunita', r: '919800000002', m: '2026-12', total: 3000, d: '2026-12-13' }); const c = X.withSlip(b, { n: 'Sunita', m: '2026-12', total: 1000, d: '2026-12-13' }); return X.monthTotal(b, '2026-12') === 9000 && c.length === 2 })()])
    const lakshmiTa = { ...st.helpers.find((h) => h.id === 'lakshmi'), name: 'லட்சுமி' }
    const g2 = X.houseGuide(sunita, ['We are vegetarian', 'The maid takes sugar home', 'We pay the driver 15000', 'Spare key is under the blue pot', 'Gate number is 4521', 'The wifi is home1234', 'The alarm is 9876', 'லட்சுமி is slow'], [...st.helpers.filter((h) => h.id !== 'lakshmi'), lakshmiTa])
    MORE.push(['guide', 'keys, numbers, pay, wifi, the alarm and other people\'s jobs stay out of the guide', /We are vegetarian/.test(g2) && !/sugar|15000|key|4521|wifi|alarm|லட்சுமி/i.test(g2)])
    MORE.push(['guide', 'a helper with an odd name does not empty everyone\'s guide', /We are vegetarian/.test(X.houseGuide(sunita, ['We are vegetarian'], [...st.helpers, { ...sunita, id: 'x', name: '123' }]))])
    const keysOf = (say) => parseOffline(say, helpers).drafts.flatMap((d) => d.actions.map((a) => `${d.helperId}:${a.noteKey ?? a.type}`))
    MORE.push(['thanks', '"Say thanks to everyone" is the thank-you note for each person', (() => { const k = keysOf('Say thanks to everyone'); return k.length === helpers.length && k.every((x) => x.endsWith(':thanks')) })()])
    MORE.push(['thanks', '"Tell Sunita to thank Lakshmi" does not thank Sunita', !keysOf('Tell Sunita to thank Lakshmi').includes('sunita:thanks')])
    MORE.push(['hear', 'a Chrome recording is named for what it is', X.audioExt('audio/webm;codecs=opus') === 'webm' && X.audioExt('audio/ogg; codecs=opus') === 'ogg' && X.audioExt('') === 'ogg'])
    // 11 Dec, later: the two weak points that code can still help with (a pilot's numbers, hearing in a noisy room).
    const d9 = new Date(2026, 11, 9, 9).getTime(); const d11 = new Date(2026, 11, 11, 9).getTime()
    const used = { ...st, ledger: [{}, {}, {}], messages: [
      { id: 'p', from: 'employer', helperId: 'sunita', createdAt: d9 - 5000, en: 'sample', native: '', nativeLang: 'bn', translated: 'preset', heard: true },
      { id: 'a', from: 'employer', helperId: 'sunita', createdAt: d9, en: 'x', native: 'x', nativeLang: 'bn', heard: true, wa: d9, understood: 'yes' },
      { id: 'b', from: 'employer', helperId: 'ramesh', createdAt: d9 + 1, en: 'x', native: 'x', nativeLang: 'hi', heard: true },
      { id: 'c', from: 'employer', helperId: 'sunita', createdAt: d11, en: 'x', native: 'x', nativeLang: 'bn' },
      { id: 'd', from: 'employer', helperId: 'sunita', createdAt: d11 + 1, en: 'bill', native: 'x', nativeLang: 'bn', kind: 'bill' },
      { id: 'e', from: 'helper', helperId: 'sunita', createdAt: d11 + 2, en: 'ok', native: 'ok', nativeLang: 'bn', kind: 'reply' },
    ] }
    MORE.push(['use', 'the numbers of real use: notes, people, languages, heard, WhatsApp, replies, understood', (() => { const t = X.useSoFar(used); return /^Since Wed 9 Dec, on 2 days: 3 notes to 2 people in 2 languages\./.test(t) && /2 were played/.test(t) && /1 went out on WhatsApp/.test(t) && /1 reply came back/.test(t) && /1 note was marked understood/.test(t) && /3 entries/.test(t) })()])
    MORE.push(['use', 'the sample home\'s ready-made messages and the bills are not counted', !/4 notes|5 notes/.test(X.useSoFar(used)) && /Nothing sent yet/.test(X.useSoFar({ ...used, messages: used.messages.slice(0, 1) }))])
    MORE.push(['use', '"How many notes have I sent?" and "My use so far" are answered, not sent', answerQuestion('How many notes have I sent?', used)?.kind === 'use' && answerQuestion('My use so far', used)?.kind === 'use' && answerQuestion('Show the pilot numbers', used)?.kind === 'use' && parseOffline('Sunita, use the big pan so far as you can', helpers).drafts.length === 1 && answerQuestion('Sunita, use the big pan', used) === null])
    const run = (levels) => { const m = new X.Loudness(); let out = null; let ms = 0; for (const [rms, forMs] of levels) { for (let t = 0; t < forMs && !out; t += 50) { ms += 50; out = m.add(rms, ms) } } return [out, ms, m.spoke] }
    MORE.push(['ears', 'a quiet room: speech, then about two seconds of quiet, ends it', (() => { const [why, ms, spoke] = run([[0.02, 500], [0.5, 3000], [0.02, 5000]]); return why === 'done' && spoke && ms >= 5600 && ms <= 5900 })()])
    MORE.push(['ears', 'a noisy room is still a steady room: speech above the noise is heard, and its end is found', (() => { const [why, ms, spoke] = run([[0.25, 1000], [0.8, 3000], [0.25, 6000]]); return why === 'done' && spoke && ms <= 6600 })()])
    MORE.push(['ears', 'nothing said: gives up after 8 seconds; a steady hum alone is not speech', (() => { const a = run([[0.02, 20000]]); const b = run([[0.3, 20000]]); return a[0] === 'nothing' && a[1] === 8000 && b[0] === 'nothing' && !b[2] })()])
    MORE.push(['ears', 'a short pause between two sentences does not end it; 30 seconds is the limit', (() => { const [why, ms] = run([[0.02, 400], [0.5, 2000], [0.02, 1500], [0.5, 2000], [0.02, 4000]]); const cap = run([[0.02, 300], ...Array.from({ length: 40 }, () => [[0.6, 1000], [0.02, 500]]).flat()]); return why === 'done' && ms >= 8000 && cap[0] === 'cap' && cap[1] === 30000 })()])
  }
  for (const [tag, name, ok] of MORE) {
    if (!ok) failed++
    console.log(ok ? `ok    [${tag}] ${name}` : `FAIL  [${tag}] ${name}`)
  }
  // Off-script sets (12 Dec): 280 sentences written by people who had not seen the engine, the way a mentor would try it.
  // Each is routed as the app routes it: a question is answered, an introduction adds people, anything else becomes cards.
  setDay()
  const OFF = ['set1', 'set2', 'set3', 'review'].flatMap((f) => JSON.parse(readFileSync(resolve(root, `scripts/offscript/${f}.json`), 'utf8')).map((c) => ({ ...c, set: f })))
  for (const c of OFF) {
    const p = []
    const st = demoState()
    const low = (x) => String(x).toLowerCase()
    if (X.isQuestion(c.say, helpers)) {
      const a = answerQuestion(c.say, st)
      if (c.kind === 'ask') { for (const w of c.answerHas ?? []) if (!low(a?.text ?? '').includes(low(w))) p.push(`answer missing "${w}" in "${a?.text}"`); if (!a || a.kind === 'help') p.push('no answer') }
      else if (c.kind !== 'none') p.push(`answered as a question, expected ${c.kind}`)
    } else if (looksLikeAddPeople(c.say, helpers)) {
      const ps = parsePeopleOffline(c.say)
      if (c.kind !== 'add') p.push(`read as adding people, expected ${c.kind}`)
      else {
        if (ps.length !== c.add.length) p.push(`${ps.length} people, expected ${c.add.length}`)
        c.add.forEach((w, i) => { const x = ps[i]; if (!x) return; if (low(x.name) !== low(w.name)) p.push(`name ${x.name}`); if (w.role && x.role !== w.role) p.push(`role ${x.role}`); if ((x.lang ?? null) !== (w.lang ?? null)) p.push(`lang ${x.lang}`); if (w.pay != null && !(x.pay.kind === 'monthly' && x.pay.amount === w.pay)) p.push(`pay ${JSON.stringify(x.pay)}`) })
      }
    } else {
      const r = parseOffline(c.say, helpers)
      const cards = Object.fromEntries(r.drafts.map((d) => [d.helperId, d]))
      if (c.kind === 'ask' || c.kind === 'add') p.push(`made cards, expected ${c.kind}`)
      else if (c.kind === 'none') { if (r.drafts.length) p.push(`made a card: ${r.drafts[0].en}`) }
      else {
        for (const [id, ws] of Object.entries(c.expect ?? {})) { const d = cards[id]; if (!d) { p.push(`${id}: no card`); continue } for (const w of ws) if (!low(d.en).includes(low(w))) p.push(`${id}: missing "${w}" in "${d.en}"`) }
        for (const id of c.notFor ?? []) if (cards[id]) p.push(`${id}: unwanted card "${cards[id].en}"`)
        for (const [id, ws] of Object.entries(c.notLike ?? {})) for (const w of ws) if (cards[id] && low(cards[id].en).includes(low(w))) p.push(`${id}: should not say "${w}"`)
        for (const [id, ds] of Object.entries(c.dates ?? {})) { const d = cards[id]; if (!d) continue; const have = [...new Set(d.actions.filter((a) => a.type !== 'note' || a.dates.length).flatMap((a) => a.dates))].sort(); if (JSON.stringify(have) !== JSON.stringify([...ds].sort())) p.push(`${id}: days ${have.join(',')}, expected ${ds.join(',')}`) }
        for (const [id, t] of Object.entries(c.type ?? {})) { const d = cards[id]; if (d && !d.actions.some((a) => a.type === t)) p.push(`${id}: no ${t}`) }
        for (const [id, n] of Object.entries(c.amount ?? {})) { const d = cards[id]; if (d && !d.actions.some((a) => a.amount === n)) p.push(`${id}: amount not ${n}`) }
      }
    }
    if (p.length) failed++
    console.log(p.length ? `FAIL  [${c.set}] ${c.say}\n      ${p.join('\n      ')}` : `ok    [${c.set}] ${c.say}`)
  }
  const total = OFF.length + MORE.length + VOICE.length + CASES.length + PEOPLE.length + INTENT.length + NOTICE.length + ASK.length + MEMORY.length + MEMORY_SEND.length + CHAT.length + SLIP.length + PAY.length + 1
  console.log(`\n${total - failed}/${total} passed`)
  process.exitCode = failed ? 1 : 0
} finally {
  rmSync(dir, { recursive: true, force: true })
}
setTimeout(() => process.exit(process.exitCode ?? 0), 50)
