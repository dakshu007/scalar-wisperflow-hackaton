/**
 * The small festival calendar, kept apart from the rest so the date reader can use it too
 * ("no milk on Christmas"). Dates: timeanddate.com "Holidays and Observances in India in 2027",
 * read on 11 Dec 2026. Dates set by the moon can move by a day from place to place.
 */
import type { Lang } from './types'

export interface Festival { date: string; name: string; langs: Lang[] | 'all'; days?: number }

export const FESTIVALS: Festival[] = [
  { date: '2026-12-25', name: 'Christmas', langs: 'all' },
  { date: '2027-01-14', name: 'Makar Sankranti', langs: ['hi', 'bn', 'or', 'te', 'kn'] },
  { date: '2027-01-15', name: 'Pongal', langs: ['ta'] },
  { date: '2027-02-11', name: 'Saraswati Puja', langs: ['bn', 'or'] },
  { date: '2027-03-06', name: 'Maha Shivaratri', langs: ['hi'] },
  { date: '2027-03-22', name: 'Holi', langs: ['hi'] },
  { date: '2027-03-22', name: 'Dol Jatra', langs: ['bn', 'or'] },
  { date: '2027-04-07', name: 'Ugadi', langs: ['te', 'kn'] },
  { date: '2027-04-14', name: 'Tamil New Year', langs: ['ta'] },
  { date: '2027-04-14', name: 'Odia New Year', langs: ['or'] },
  { date: '2027-04-15', name: 'Poila Boishakh, the Bengali New Year', langs: ['bn'] },
  { date: '2027-07-05', name: 'Rath Yatra', langs: ['or'] },
  { date: '2027-09-04', name: 'Ganesh Chaturthi', langs: ['hi', 'te', 'kn'] },
  { date: '2027-10-06', name: 'Durga Puja', langs: ['bn', 'or'], days: 4 },
  { date: '2027-10-09', name: 'Dussehra', langs: ['hi', 'te', 'kn', 'ta'] },
  { date: '2027-10-29', name: 'Diwali', langs: 'all' },
  { date: '2027-11-04', name: 'Chhath Puja', langs: ['hi'] },
  { date: '2027-12-25', name: 'Christmas', langs: 'all' },
]

/** How people say each one: [words, the name in FESTIVALS]. Lower case. */
export const FESTIVAL_WORDS: [string, string][] = [
  ['christmas|xmas', 'Christmas'],
  ['makar sankranti|sankranti|sankranthi', 'Makar Sankranti'],
  ['pongal', 'Pongal'],
  ['saraswati puja', 'Saraswati Puja'],
  ['maha shivaratri|shivaratri|shivratri', 'Maha Shivaratri'],
  ['holi', 'Holi'],
  ['dol jatra', 'Dol Jatra'],
  ['ugadi|yugadi', 'Ugadi'],
  ['tamil new year|puthandu', 'Tamil New Year'],
  ['odia new year', 'Odia New Year'],
  ['poila boishakh|pohela boishakh|bengali new year', 'Poila Boishakh, the Bengali New Year'],
  ['rath yatra', 'Rath Yatra'],
  ['ganesh chaturthi|vinayaka chaturthi', 'Ganesh Chaturthi'],
  ['durga puja', 'Durga Puja'],
  ['dussehra|dussera|dasara|vijayadashami', 'Dussehra'],
  ['diwali|deepavali|dipavali', 'Diwali'],
  ['chhath puja|chhath', 'Chhath Puja'],
]
export const FESTIVAL_ANY = FESTIVAL_WORDS.map(([w]) => w).join('|')

/** The festival a piece of text names, at its next day on or after `from` ("2026-12-13"). */
export function festivalNamed(text: string, from: string): Festival | undefined {
  const lower = text.toLowerCase()
  const hit = FESTIVAL_WORDS.find(([w]) => new RegExp(`(?:^|[^a-z])(?:${w})(?![a-z])`).test(lower))
  return hit && FESTIVALS.find((f) => f.name === hit[1] && f.date >= from)
}
