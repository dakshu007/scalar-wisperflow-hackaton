export type Lang = 'en' | 'hi' | 'bn' | 'or' | 'ta' | 'te' | 'kn'
export type Role = 'cook' | 'maid' | 'milkman' | 'paper' | 'press' | 'driver' | 'other'

/** The price before the last rate change: days up to `until` (YYYY-MM-DD) stay billed at it. */
export interface OldPrice { price: number; until: string }

export type PayRule =
  | { kind: 'monthly'; amount: number }
  | { kind: 'perUnit'; unitPrice: number; defaultQty: number; unit: string; was?: OldPrice }
  | { kind: 'perItem'; rate: number; unit: string; was?: OldPrice }

/** A job the family made up themselves (gardener, watchman, nanny ...), with the emoji they picked. */
export interface CustomJob { label: string; emoji: string }

export interface Helper {
  id: string
  name: string
  role: Role
  /** Set when the job is not one of the built-in ones; `role` is then 'other'. */
  job?: CustomJob
  lang: Lang
  pay: PayRule
  color: string
  upi?: string
  /** WhatsApp number as typed; a 10-digit Indian number gets +91 when a note is sent. */
  phone?: string
  /** A small square photo (JPEG data URL), shown in place of the initial. */
  photo?: string
}

export type LedgerType = 'leave' | 'pause' | 'extra' | 'count' | 'advance'

export interface LedgerEntry {
  id: string
  helperId: string
  date: string // YYYY-MM-DD
  type: LedgerType
  qty?: number
  amount?: number
  paid?: boolean
  note?: string
  source: 'voice' | 'reply' | 'manual' | 'seed'
  createdAt: number
}

export type ActionType = LedgerType | 'note'

export interface Action {
  type: ActionType
  dates: string[]
  qty?: number
  amount?: number
  paid?: boolean
  item?: string
  /** A note with verified wording in every language. */
  noteKey?: 'only_iron' | 'guests' | 'leave_cancelled' | 'intro' | 'thanks'
  noteText?: string
}

export type ChipKind = 'shopping' | 'advance' | 'leave' | 'count' | 'rate'

export interface Chip {
  id: string
  kind: ChipKind
  label: string
  item?: string
  amount?: number
  qty?: number
  dates?: string[]
  done?: boolean
}

export interface Message {
  id: string
  helperId: string
  from: 'employer' | 'helper'
  createdAt: number
  en: string
  native: string
  nativeLang: Lang
  actions?: Action[]
  audio?: string
  chips?: Chip[]
  translated?: 'ai' | 'template' | 'free' | 'none' | 'preset'
  heard?: boolean
  kind?: 'instruction' | 'bill' | 'reply'
  /** Messages created from one spoken instruction share a batch. */
  batchId?: string
  /** What the employer actually said, kept on the first message of a batch. */
  said?: string
  /** When this note was handed to WhatsApp for the helper's own phone. */
  wa?: number
  /** On a note: what the helper's reply showed. 'yes' = she understood it, 'check' = her reply does not match the note. */
  understood?: 'yes' | 'check'
  understoodWhy?: string
}

export interface ShoppingItem {
  id: string
  name: string
  addedBy: string
  createdAt: number
  done: boolean
}

export interface Settings {
  employerName: string
  /** The employer's own WhatsApp number, so a helper can answer a note from the listen page. */
  phone?: string
  /** Your own photo (small JPEG data URL), shown on the top bar and in Settings. */
  photo?: string
  upiId: string
  recogLang: 'en-IN' | 'hi-IN' | 'ta-IN'
  /** Custom jobs made in this home, offered again the next time a person is added. */
  jobs?: CustomJob[]
  /** Things Unisay was asked to remember about this home ("Sunita is vegetarian"). Given to the AI with every request. */
  memory?: string[]
  /** The grocery shop's WhatsApp number: the shopping list goes there in one tap. */
  shopPhone?: string
}

export interface State {
  helpers: Helper[]
  ledger: LedgerEntry[]
  messages: Message[]
  shopping: ShoppingItem[]
  settings: Settings
}

/** One planned outgoing message per helper, shown on the confirmation sheet. */
export interface Draft {
  helperId: string
  actions: Action[]
  en: string
  native: string
  confidence: number
  translated: Message['translated']
}

export type Clarification =
  | { id: string; kind: 'who'; text: string; guessId?: string; segment: string; actions: Action[] }
  | { id: string; kind: 'amount'; helperId: string; text: string; dates: string[] }
