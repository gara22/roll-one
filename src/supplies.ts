/** The items worth a comment of their own in a Verdict. The comments are in `verdict/comments.ts`. */
export type RemarkableItem =
  // A Veterán: the yellowed Rizla from 1994, the neat cardboard tip, Golden Virginia in its leather pouch.
  | 'liquoricePaper'
  | 'cardboardTip'
  | 'leatherPouch'
  // A Lejmoló: the crumpled OCB, the blokk, the BKV-jegy, the filter with pocket fluff, someone
  // else's Camel, and what was left in old butts.
  | 'crumpledPaper'
  | 'receipt'
  | 'busTicket'
  | 'fluffyFilter'
  | 'camelDregs'
  | 'oldButts'

interface Item {
  /** Set when the Character may comment on it. */
  remarkable?: RemarkableItem
}

/** What the cigarette is rolled from. Supplies differ in looks only. */
export interface Supplies {
  paper: Item & { name: string; packet: string; sheet: string; glue: string }
  filter: Item & { body: string; tip: string }
  tobacco: Item & { strand: string; dark: string }
}

export const PLAIN_SUPPLIES: Supplies = {
  paper: { name: 'PAPÍR', packet: '#1f4fa3', sheet: '#fff8ea', glue: '#ecd09a' },
  filter: { body: '#f0b254', tip: '#fff3d6' },
  tobacco: { strand: '#7a4419', dark: '#4f2a0e' },
}

export const remarkableItems = ({ paper, filter, tobacco }: Supplies): RemarkableItem[] =>
  [paper, filter, tobacco].flatMap(({ remarkable }) => remarkable ?? [])
