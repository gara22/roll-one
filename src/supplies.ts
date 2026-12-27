/** The items worth a comment of their own in a Verdict. The comments are in `verdict/comments.ts`. */
export type RemarkableItem =
  // Karezs: the sheet from the prescription pad. Kisrácz: the bicycle light.
  | 'prescription'
  | 'bicycleLight'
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
  art: 'packet' | 'crumpled' | 'receipt' | 'pad'
  /** What it is pulled out of. Without a name that is a pocket, or the binding of a pad.
   * With a `front`, that picture takes the place of the name. */
  packet: { colour: string; side: string; name: string | null; small?: string; ink: string; front?: 'primus' }
  /** Colours of the flat sheet and its glue, and of the rolled paper with its shading and its seam. */
  sheet: string
  glue: string
  rolled: string
  shade: string
  seam: string
  print: Print
  worn?: 'creased' | 'stained'
  /** Colour of a doctor's handwriting, on a form with `Rp.` and a few lines in the colour of the print. */
  scribble?: string
}

export interface Filter extends Item {
  art: 'slim' | 'cardboard' | 'ticket' | 'fluffy' | 'light'
  body: string
  /** Colour of the stripe, the fold, the fluff or the lens. */
  detail: string
  /** What slim ones come in. */
  box?: { colour: string; band: string; ink: string; label: string }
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
  /** A counterfeit: crooked, with the gold coming off. */
  fake?: boolean
  /** Has a picture of a cat on it. */
  cat?: boolean
  /** How full it is, from 0 to 1, where that can be seen. */
  gas?: number
}

/**
 * Everything a Character has with them, in the order it is offered. The first of each is chosen until
 * the player picks something else. A slot has room for 10. The lighters always come along.
 */
export interface Bag {
  papers: Paper[]
  filters: Filter[]
  tobaccos: Tobacco[]
  lighters: Lighter[]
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

const MASCOTTE_BOX = { colour: '#2e6d58', band: '#e0a53a', ink: '#fffdf4', label: 'MASCOTTE' }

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
      box: MASCOTTE_BOX,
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
  lighters: [{ name: 'gravírozott Zippo', art: 'zippo', colour: '#b9c0c6', writing: '1987' }],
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
  lighters: [{ name: 'rózsaszín BIC. Gabié', art: 'bic', colour: '#ff7eb6', writing: 'GABI' }],
}

export const KAREZS_BAG: Bag = {
  papers: [
    {
      id: 'ocb',
      name: 'OCB',
      about: 'Még kettő van benne. Az egyik a tiéd.',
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
      id: 'prescription',
      name: 'Recepttömb',
      about: 'Ha elfogy az OCB, ez is csak papír.',
      remarkable: 'prescription',
      art: 'pad',
      // The binding along its far edge.
      packet: { colour: '#3f8f86', side: '#b9cfc8', name: null, ink: '#f4fbf6' },
      sheet: '#e6f3ec',
      glue: '#d6c795',
      rolled: '#ebf6f0',
      shade: '#b3c9bf',
      seam: '#93aba1',
      print: { colour: '#5f9a8c', sheet: [], rolled: [] },
      scribble: '#27459c',
    },
  ],
  filters: [
    {
      id: 'mascotte',
      name: 'Mascotte slim',
      about: 'Félig üres a doboz. De a másik fele tele van.',
      art: 'slim',
      body: '#fffdf4',
      detail: '#e0a53a',
      box: MASCOTTE_BOX,
    },
    {
      id: 'ocb-slim',
      name: 'OCB slim',
      about: 'Ez a tartalék. Nemsokára ennek is kell egy.',
      art: 'slim',
      body: '#dcc096',
      detail: '#23211f',
      box: { colour: '#23211f', band: '#b98d4f', ink: '#f3e3b0', label: 'OCB' },
    },
  ],
  tobaccos: [
    {
      id: 'marlboro',
      name: 'Marlboro',
      about: 'Csak ez van. De ebből is alig.',
      art: 'pouch',
      pack: { colour: '#f8f3ea', flap: '#cf2a2a', ink: '#23201f', label: 'MARLBORO' },
      strands: ['#a4622a', '#8a4d1e', '#bd7c3c'],
      dark: '#55300f',
      length: 1,
    },
  ],
  lighters: [
    { name: 'Zipppo', art: 'zippo', colour: '#dcb64e', writing: 'ZIPPPO', fake: true },
    { name: 'cicás', art: 'bic', colour: '#5cc0d6', writing: '', cat: true },
  ],
}

export const KISRACZ_BAG: Bag = {
  papers: [
    {
      id: 'primus',
      name: 'Primus',
      about: 'Primus. Egyfajta van, ne keresgélj.',
      art: 'packet',
      packet: { colour: '#f3ecdf', side: '#cdbf9f', name: 'PRIMUS', small: 'CIGARETTAPAPÍR', ink: '#8c1f26', front: 'primus' },
      sheet: '#f8f3e6',
      glue: '#e3c993',
      rolled: '#fbf7ec',
      shade: '#cbc0aa',
      seam: '#b5a78c',
      print: {
        colour: '#c79a90',
        sheet: ['PRIMUS     PRIMUS', 'PRIMUS', 'PRIMUS     PRIMUS', 'PRIMUS'],
        rolled: ['PRIMUS     PRIMUS     PRIMUS', '     PRIMUS     PRIMUS', 'PRIMUS     PRIMUS     PRIMUS'],
      },
    },
  ],
  filters: [
    {
      id: 'mascotte',
      name: 'Mascotte slim',
      about: 'Filter. Fehér. Ennyit tudok róla.',
      art: 'slim',
      body: '#fffdf4',
      detail: '#e0a53a',
      box: MASCOTTE_BOX,
    },
    {
      id: 'bicycle-light',
      name: 'Bicikli lámpa',
      about: 'Hogy hátulról is látsszon, milyen rossz ötlet.',
      remarkable: 'bicycleLight',
      art: 'light',
      body: '#3a3436',
      detail: '#e3202a',
    },
  ],
  tobaccos: [
    {
      id: 'blue-camel',
      name: 'Kék Camel',
      about: 'Kék. A teve ettől se vidámabb.',
      art: 'pouch',
      pack: { colour: '#2f74bd', flap: '#1f5390', ink: '#f6e2a4', label: 'CAMEL', emblem: 'camel' },
      strands: ['#7a4419', '#6a3913'],
      dark: '#4f2a0e',
      length: 1,
    },
    {
      id: 'golden-virginia',
      name: 'Golden Virginia',
      about: 'Golden. Aranyat ne keress benne.',
      art: 'pouch',
      pack: { colour: '#22633f', flap: '#17482d', ink: '#f0c96a', label: 'GOLDEN VIRGINIA' },
      strands: ['#b9761f', '#cf9034', '#a5651a'],
      dark: '#6a3b0d',
      length: 1,
    },
  ],
  lighters: [{ name: 'ez volt a legolcsóbb', art: 'bic', colour: 'rgba(255, 158, 84, 0.62)', writing: '', gas: 0.12 }],
}

export const remarkableItems = ({ paper, filter, tobacco }: Supplies): RemarkableItem[] =>
  [paper, filter, tobacco].flatMap((item) => item?.remarkable ?? [])
