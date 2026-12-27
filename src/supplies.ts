/** The items worth a comment of their own in a Verdict. The comments are in `verdict/comments.ts`. */
export type RemarkableItem =
  // A Veterán, and for now Kisrácz: the yellowed Rizla from 1994, the neat cardboard tip, Golden Virginia in its leather pouch.
  | 'liquoricePaper'
  | 'cardboardTip'
  | 'leatherPouch'
  // A Lejmoló, and for now Karezs: the crumpled OCB, the blokk, the BKV-jegy, the filter with pocket fluff, someone
  // else's Camel, and what was left in old butts.
  | 'crumpledPaper'
  | 'receipt'
  | 'busTicket'
  | 'fluffyFilter'
  | 'camelDregs'
  | 'oldButts'

/** Something the player can choose from a Bag. Items differ in looks only, never in handling. */
export interface Item {
  /** What the browser remembers. Different from the others in the same slot. */
  id: string
  name: string
  /** What the Character says when it is picked. */
  about: string
  /** Set when the Character may comment on it in a Verdict. */
  remarkable?: RemarkableItem
}

/** Words on paper. */
export interface Print {
  colour: string
  /** Rows on the flat sheet, at most 27 letters each. */
  sheet: string[]
  /** Rows that run along the rolled cigarette, spread around it. At most 32 letters each. */
  rolled: string[]
}

export interface Paper extends Item {
  /** How it lies in the Bag. */
  art: 'packet' | 'crumpled' | 'receipt'
  /** What it is pulled out of. Without a name that is a pocket. */
  packet: { colour: string; side: string; name: string | null; small?: string; ink: string }
  /** Colours of the flat sheet and its glue, and of the rolled paper with its shading and its seam. */
  sheet: string
  glue: string
  rolled: string
  shade: string
  seam: string
  print: Print
  worn?: 'creased' | 'stained'
}

export interface Filter extends Item {
  art: 'slim' | 'cardboard' | 'ticket' | 'fluffy'
  body: string
  /** Colour of the stripe, the fold or the fluff. */
  detail: string
  /** The brand on its box. */
  label?: string
}

export interface Tobacco extends Item {
  art: 'pouch' | 'dregs' | 'tin'
  /** What it comes in. */
  pack: { colour: string; flap: string; ink: string; label: string; emblem?: 'camel' | 'sun'; leather?: boolean }
  /** The strands are a mix of these colours. */
  strands: string[]
  /** Colour in deep holes. */
  dark: string
  /** How long the strands look: 1 is usual. */
  length: number
}

export interface Lighter {
  name: string
  art: 'zippo' | 'bic'
  colour: string
  /** Engraved or scratched into it. Can be empty. */
  writing: string
}

/**
 * Everything a Character has with them, in the order it is offered. The first of each is chosen until
 * the player picks something else. A slot has room for 10. The lighter always comes along.
 */
export interface Bag {
  papers: Paper[]
  filters: Filter[]
  tobaccos: Tobacco[]
  lighter: Lighter
}

/** What one cigarette is rolled from. Only the filter can be left out. */
export interface Supplies {
  paper: Paper
  filter: Filter | null
  tobacco: Tobacco
}

const OCB_PRINT: Print = {
  colour: '#9fb1c6',
  sheet: ['OCB    OCB    OCB', 'OCB    OCB', 'OCB    OCB    OCB', 'OCB    OCB'],
  rolled: ['OCB     OCB     OCB     OCB', '    OCB     OCB     OCB     OCB', 'OCB     OCB     OCB     OCB'],
}

export const VETERAN_BAG: Bag = {
  papers: [
    {
      id: 'ocb',
      name: 'OCB',
      about: 'Vékony, mint a nyugdíjam.',
      art: 'packet',
      packet: { colour: '#23211f', side: '#0f0e0d', name: 'OCB', ink: '#f3e3b0' },
      sheet: '#fbfaf4',
      glue: '#ecd09a',
      rolled: '#fffefa',
      shade: '#c9c3b8',
      seam: '#b3a894',
      print: OCB_PRINT,
    },
    {
      id: 'rizla',
      name: 'Rizla',
      about: 'Ezzel nem lehet mellényúlni. Neked majd sikerül.',
      art: 'packet',
      packet: { colour: '#1f5fb8', side: '#16397a', name: 'RIZLA+', ink: '#fff8ea' },
      sheet: '#f4ecd6',
      glue: '#e6c687',
      rolled: '#f8f0db',
      shade: '#cdb999',
      seam: '#b9a384',
      print: {
        colour: '#9db9dc',
        sheet: ['+   RIZLA   +   RIZLA   +', 'RIZLA   +   RIZLA', '+   RIZLA   +   RIZLA   +', 'RIZLA   +   RIZLA'],
        rolled: ['RIZLA  +  RIZLA  +  RIZLA  +', '  +  RIZLA  +  RIZLA  +  RIZLA', 'RIZLA  +  RIZLA  +  RIZLA  +'],
      },
    },
    {
      id: 'liquorice',
      name: '1994-es Rizla',
      about: 'Édesgyökeres. Amikor vettem, még fehér volt.',
      remarkable: 'liquoricePaper',
      art: 'packet',
      packet: { colour: '#a77a35', side: '#6d4a1c', name: 'RIZLA+', small: 'ÉDESGYÖKÉR · 1994', ink: '#4a2a12' },
      sheet: '#dcb768',
      glue: '#b98c46',
      rolled: '#e0bd70',
      shade: '#a97f3c',
      seam: '#8d6429',
      print: {
        colour: '#a9803f',
        sheet: ['RIZLA+    1994', '1994    RIZLA+', 'RIZLA+    1994', '1994    RIZLA+'],
        rolled: ['RIZLA+   1994   RIZLA+   1994', '1994   RIZLA+   1994   RIZLA+', 'RIZLA+   1994   RIZLA+   1994'],
      },
      worn: 'stained',
    },
  ],
  filters: [
    {
      id: 'mascotte',
      name: 'Mascotte slim',
      about: 'Filter. Az orvosom kérte.',
      art: 'slim',
      body: '#fffdf4',
      detail: '#e0a53a',
      label: 'MASCOTTE',
    },
    {
      id: 'cardboard',
      name: 'Karton',
      about: 'Névjegykártya volt. Az illető már nem veszi fel.',
      remarkable: 'cardboardTip',
      art: 'cardboard',
      body: '#d3a878',
      detail: '#80542c',
    },
  ],
  tobaccos: [
    {
      id: 'golden-virginia',
      name: 'Golden Virginia',
      about: 'Bőrtasakban. Többet ér, mint a kocsim.',
      remarkable: 'leatherPouch',
      art: 'pouch',
      pack: { colour: '#8a4f28', flap: '#6b3a1c', ink: '#f0c96a', label: 'GOLDEN VIRGINIA', leather: true },
      strands: ['#b9761f', '#cf9034', '#a5651a'],
      dark: '#6a3b0d',
      length: 1,
    },
    {
      id: 'camel',
      name: 'Camel',
      about: 'Ez a teve többet látott, mint te.',
      art: 'pouch',
      pack: { colour: '#e9bd4c', flap: '#d19c2c', ink: '#2b3f86', label: 'CAMEL', emblem: 'camel' },
      strands: ['#7a4419', '#6a3913'],
      dark: '#4f2a0e',
      length: 1,
    },
    {
      id: 'american-spirit',
      name: 'American Spirit',
      about: 'Állítólag adalékmentes. Attól még köhögsz.',
      art: 'pouch',
      pack: { colour: '#2f9aa8', flap: '#237986', ink: '#ffe08a', label: 'AMERICAN SPIRIT', emblem: 'sun' },
      strands: ['#a8542a', '#8f4220', '#c27a45'],
      dark: '#5c2611',
      length: 1.15,
    },
  ],
  lighter: { name: 'gravírozott Zippo', art: 'zippo', colour: '#b9c0c6', writing: '1987' },
}

const POCKET = { colour: '#7f8cbd', side: '#5a6595', name: null, ink: '#d7ddf5' }

export const BORROWER_BAG: Bag = {
  papers: [
    {
      id: 'crumpled-ocb',
      name: 'Gyűrött OCB',
      about: 'A Veteráné volt. Még nem keresi.',
      remarkable: 'crumpledPaper',
      art: 'crumpled',
      packet: POCKET,
      sheet: '#ece7da',
      glue: '#cfb583',
      rolled: '#efeade',
      shade: '#b9b0a0',
      seam: '#a39884',
      print: OCB_PRINT,
      worn: 'creased',
    },
    {
      id: 'receipt',
      name: 'Blokk',
      about: 'Zsemle, sör. Egyik sincs már meg.',
      remarkable: 'receipt',
      art: 'receipt',
      packet: POCKET,
      sheet: '#f6f7f5',
      glue: '#dcd3b8',
      rolled: '#fafbf9',
      shade: '#c9ccd0',
      seam: '#a8abb0',
      print: {
        colour: '#4a4f5c',
        sheet: ['SAROKI KISBOLT', '2 DB ZSEMLE         98 FT', '1 SÖR              690 FT', 'ÖSSZESEN           788 FT', 'KÖSZÖNJÜK A VÁSÁRLÁST'],
        rolled: ['2 DB ZSEMLE  98 FT  1 SÖR 690 FT', 'ÖSSZESEN 788 FT  KÖSZÖNJÜK', 'SAROKI KISBOLT  2 DB ZSEMLE', '1 SÖR 690 FT  ÖSSZESEN 788 FT'],
      },
    },
  ],
  filters: [
    {
      id: 'bus-ticket',
      name: 'BKV-jegy',
      about: 'Egyszer már lyukasztották. Többre nem jó.',
      remarkable: 'busTicket',
      art: 'ticket',
      body: '#f4f0ff',
      detail: '#6a2c91',
    },
    {
      id: 'fluffy',
      name: 'Szöszös filter',
      about: 'A zsebemben volt. A szösz ajándék.',
      remarkable: 'fluffyFilter',
      art: 'fluffy',
      body: '#ded6c4',
      detail: '#6b7393',
    },
  ],
  tobaccos: [
    {
      id: 'camel-dregs',
      name: 'Camel alja',
      about: 'Valaki otthagyta az asztalon. Vártam öt percet.',
      remarkable: 'camelDregs',
      art: 'dregs',
      pack: { colour: '#e9bd4c', flap: '#d19c2c', ink: '#2b3f86', label: 'CAMEL', emblem: 'camel' },
      strands: ['#6f4018', '#8b5a2a', '#54300f'],
      dark: '#3f230d',
      length: 0.62,
    },
    {
      id: 'old-butts',
      name: 'Csikkek alja',
      about: 'Csikkekből mentettem. Mindegyik másé volt.',
      remarkable: 'oldButts',
      art: 'tin',
      pack: { colour: '#9aa3a8', flap: '#7b858b', ink: '#33383b', label: 'CUKORKA' },
      strands: ['#4a3a30', '#6b5744', '#8d8983', '#2f2622'],
      dark: '#241a15',
      length: 0.8,
    },
  ],
  lighter: { name: 'rózsaszín BIC. Gabié', art: 'bic', colour: '#ff7eb6', writing: 'GABI' },
}

/** The same items with other words. `words` goes by the `id` of the item. */
const reworded = <T extends Item>(items: T[], words: Record<string, Partial<T>>) => items.map((item) => ({ ...item, ...words[item.id] }))

/*
 * What Karezs and Kisrácz have until their real Bags are known: what the old Characters have, without
 * the words that only fit those. A real Bag is written out like the two above and simply takes the place
 * of one of these.
 */

const KAREZS_POCKET = { colour: '#69ad93', side: '#2f7a6d', name: null, ink: '#f7f0d2' }

export const KAREZS_BAG: Bag = {
  papers: reworded(BORROWER_BAG.papers, {
    'crumpled-ocb': { about: 'Valakié volt. Még nem keresi.', packet: KAREZS_POCKET },
    receipt: { packet: KAREZS_POCKET },
  }),
  filters: BORROWER_BAG.filters,
  tobaccos: BORROWER_BAG.tobaccos,
  lighter: { name: 'rózsaszín BIC', art: 'bic', colour: '#ff7eb6', writing: '' },
}

export const KISRACZ_BAG: Bag = {
  papers: reworded(VETERAN_BAG.papers, {
    ocb: { about: 'Vékony. Mellette ne sóhajts.' },
    liquorice: { about: 'Édesgyökeres. A színe már csak ráadás.' },
  }),
  filters: reworded(VETERAN_BAG.filters, {
    mascotte: { about: 'Filter. Fehér. Ennyit tudok róla.' },
  }),
  tobaccos: reworded(VETERAN_BAG.tobaccos, {
    'golden-virginia': { about: 'Bőrtasakban. Ettől még csak dohány.' },
  }),
  lighter: { name: 'Zippo', art: 'zippo', colour: '#b9c0c6', writing: '' },
}

export const remarkableItems = ({ paper, filter, tobacco }: Supplies): RemarkableItem[] =>
  [paper, filter, tobacco].flatMap((item) => item?.remarkable ?? [])
